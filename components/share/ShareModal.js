"use client";

import { fmtMoney } from '@/lib/stats';
import useCardPreview from './useCardPreview';
import { useState, useRef, useEffect, useCallback } from 'react';
import ShareCard from '@/components/share/ShareCard';
import { getQuote } from '@/lib/quotes';

export default function ShareModal({ type, data, onClose }) {
  const [ratio, setRatio] = useState('9:16');
  const [downloading, setDownloading] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const [quote] = useState(() => getQuote(data.pnl));
  const cardRef = useRef(null);
  const { canvas, previewUrl, rendering, retry } = useCardPreview(cardRef, ratio);

  useEffect(() => { setCanShare(!!navigator.share && !!navigator.canShare); }, []);

  useEffect(() => {
    function onKey(e) { if (e.key === 'Escape') onClose(); }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const getFilename = useCallback(() => {
    const dateStr = (data.date || data.trade_date || 'trade').replace(/\//g, '-');
    return 'proplogai-' + type + '-' + dateStr + '-' + ratio.replace(':', 'x') + '.png';
  }, [ratio, type, data]);

  const exported = useCallback(() => {
    if (type === 'daily' || type === 'total') window.dispatchEvent(new CustomEvent('workspace-task-complete', { detail: 'share' }));
  }, [type]);

  const download = useCallback(async () => {
    if (!canvas) return;
    setDownloading(true);
    try {
      const link = document.createElement('a');
      link.download = getFilename();
      link.href = canvas.toDataURL('image/png');
      link.click();
      exported();
    } catch (e) {
      console.error('Download failed:', e);
    }
    setDownloading(false);
  }, [getFilename, canvas, exported]);

  const share = useCallback(async () => {
    if (!canvas) return;
    setSharing(true);
    try {
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
      const file = new File([blob], getFilename(), { type: 'image/png' });

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: 'My PropLogAI P&L',
          text: type === 'daily'
            ? 'Today\'s P&L: ' + fmtMoney(data.pnl)
            : (data.pair || 'Trade') + ' P&L: ' + fmtMoney(data.pnl),
        });
        exported();
      } else {
        const link = document.createElement('a');
        link.download = getFilename();
        link.href = canvas.toDataURL('image/png');
        link.click();
        exported();
      }
    } catch (e) {
      if (e.name !== 'AbortError') console.error('Share failed:', e);
    }
    setSharing(false);
  }, [getFilename, type, data, canvas, exported]);

  const isStory = ratio === '9:16';
  const isSquare = ratio === '1:1';
  const previewW = isSquare ? 400 : isStory ? 306 : 544;
  const previewH = isSquare ? 400 : isStory ? 544 : 306;

  return (
    <div role="dialog" aria-modal="true" aria-label="Share your results" className="fixed inset-0 z-50 flex items-center justify-center bg-[#060b14]/95 backdrop-blur-sm" onClick={onClose}>
      <div className="relative flex rounded-2xl border border-slate-700 bg-[#101a29] max-h-[95vh] w-full max-w-3xl flex-col items-center gap-5 overflow-y-auto p-4 sm:p-6" onClick={(e) => e.stopPropagation()}>
        <button aria-label="Close preview" onClick={onClose} className="absolute right-2 top-2 grid h-10 w-10 place-items-center rounded-full border border-white/20 bg-black/60 text-white/70 hover:text-white">&#10005;</button>

        <div className="text-center">
          <h2 className="font-display text-lg font-bold">Share your results</h2>
          <p className="mt-1 text-xs text-white/40">Download or share to social media</p>
        </div>

        <div className="flex gap-1 rounded-lg border border-white/10 bg-white/[0.03] p-0.5">
          {[
            { r: '9:16', l: 'Story (9:16)' },
            { r: '1:1', l: 'Square (1:1)' },
            { r: '16:9', l: 'Landscape (16:9)' },
          ].map((opt) => (
            <button
              key={opt.r}
              aria-pressed={ratio === opt.r}
              onClick={() => setRatio(opt.r)}
              className={'rounded-md px-3 py-2 text-xs font-semibold transition-colors ' + (ratio === opt.r ? 'bg-white/10 text-white' : 'text-white/40 hover:text-white/60')}
            >
              {opt.l}
            </button>
          ))}
        </div>

        <div style={{ position: 'absolute', left: '-9999px', top: '-9999px' }}>
          <ShareCard ref={cardRef} type={type} ratio={ratio} data={data} quote={quote} avatarUrl={data.avatarUrl} fullName={data.fullName} />
        </div>

        <div className="w-fit max-w-full overflow-hidden rounded-xl border border-white/10 shadow-2xl">
          {previewUrl ? (
            <img
              src={previewUrl}
              alt="P&L Card Preview"
              className="max-w-full"
              style={{
                width: previewW,
                height: previewH,
                display: 'block',
              }}
            />
          ) : (
            <div
              className="flex max-w-full items-center justify-center bg-white/[0.03]"
              style={{ width: previewW, height: previewH }}
            >
              <span className="text-sm text-white/40">{rendering ? 'Rendering…' : <button type="button" onClick={retry}>Retry preview</button>}</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-3">
          {canShare && (
            <button
              onClick={share}
              disabled={sharing || !canvas}
              className="rounded-xl px-6 py-3 text-sm font-semibold text-[#08080f] disabled:opacity-60 transition-transform hover:-translate-y-0.5"
              style={{ background: 'linear-gradient(120deg,#a78bfa,#22d3ee)' }}
            >
              {sharing ? 'Preparing...' : '📤 Share'}
            </button>
          )}

          <button
            onClick={download}
            disabled={downloading || !canvas}
            className={'rounded-xl px-6 py-3 text-sm font-semibold disabled:opacity-60 transition-transform hover:-translate-y-0.5 ' +
              (canShare
                ? 'border border-white/15 bg-white/5 text-white/80 hover:bg-white/10'
                : 'text-[#08080f]'
              )
            }
            style={canShare ? {} : { background: 'linear-gradient(120deg,#a78bfa,#22d3ee)' }}
          >
            {downloading ? 'Generating...' : '⬇ Download PNG'}
          </button>
        </div>

        <p className="text-[10px] text-white/40">HD export &middot; Share on Twitter, Instagram Stories, or TikTok</p>
      </div>
    </div>
  );
}
