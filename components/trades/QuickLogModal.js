"use client";

import { useLayoutEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createTrade } from '@/app/dashboard/trades/actions';
import { useToast } from '@/components/ui/Toast';
import DatePickerDropdown from '@/components/ui/DatePickerDropdown';

const PAIRS = ['XAU/USD', 'EUR/USD', 'GBP/USD', 'USD/JPY', 'GBP/JPY', 'AUD/USD', 'USD/CAD', 'NZD/USD'];

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

export default function QuickLogModal({ onClose, showFullForm = true }) {
  const router = useRouter();
  const toast = useToast();
  const dialog = useRef(null);
  const pnlInput = useRef(null);
  useLayoutEffect(() => {
    const node = dialog.current;
    node.showModal();
    if (document.activeElement !== pnlInput.current) pnlInput.current?.focus({ preventScroll: true });
    return () => node.close();
  }, []);
  const [pair, setPair] = useState('XAU/USD');
  const [direction, setDirection] = useState('long');
  const [tradeDate, setTradeDate] = useState(todayStr());
  const [pnl, setPnl] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [invalidPnl, setInvalidPnl] = useState(false);

  function dismiss() {
    dialog.current?.close();
    onClose();
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (saving) return;
    if (!pnl.trim() || !Number.isFinite(Number(pnl))) {
      setInvalidPnl(true);
      setError('Enter a numeric P&L, such as −55 or 90.');
      pnlInput.current.focus();
      return;
    }
    setSaving(true);
    setError(null);

    const payload = {
      pair,
      direction,
      trade_date: tradeDate,
      pnl,
      // Defaults for fields the full form normally requires
      entry_price: '',
      exit_price: '',
      lot_size: '',
      stop_loss: '',
      take_profit: '',
      timeframe: 'M5',
      session: '',
      setup: '',
      setup_ids: [],
      setup_followed: '',
      setup_follow_map: {},
      no_setup_reason: '',
      account_id: '',
    };

    try {
      const result = await createTrade(payload);
      if (result?.error) { setError(result.error); return; }
      toast?.success('Trade logged');
      dismiss();
      router.refresh();
    } catch {
      setError('Unable to confirm the save. Check your trade list before retrying.');
    } finally {
      setSaving(false);
    }
  }

  const field = 'w-full rounded-lg border border-white/10 bg-black/30 px-3.5 py-2.5 text-sm outline-none focus:border-cyan-400/60';
  const labelCls = 'mb-1.5 block font-mono text-[10px] uppercase tracking-wider text-white/55';

  return (
    <dialog ref={dialog} aria-labelledby="ws-quick-title" className="ws-quick-dialog"
      onCancel={e => { e.preventDefault(); if (!saving) dismiss(); }}
      onClick={e => {
        if (saving || e.target !== dialog.current) return;
        const box = dialog.current.getBoundingClientRect();
        if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) dismiss();
      }}>
      <div>
        {/* Header */}
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="ws-quick-mark" aria-hidden="true">↯</span>
            <h2 id="ws-quick-title" className="font-display text-xl font-bold text-white">Quick Log</h2>
          </div>
          <div className="flex items-center gap-3">
            {showFullForm && <Link
              href="/dashboard/trades/new"
              onClick={dismiss}
              className="text-[11px] text-white/40 hover:text-white/60 transition-colors"
            >
              Full form &rarr;
            </Link>}
            <button
              aria-label="Close Quick Log" disabled={saving}
              onClick={dismiss}
              className="grid h-7 w-7 place-items-center rounded-lg border border-white/10 bg-white/5 text-xs text-white/40 hover:text-white"
            >
              &#10005;
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Pair — text input with datalist autocomplete */}
          <div>
            <label htmlFor="ws-pair" className={labelCls}>Pair</label>
            <input
              className={field}
              id="ws-pair" required list="quick-log-pairs"
              value={pair}
              onChange={(e) => setPair(e.target.value)}
              placeholder="e.g. XAU/USD"
            />
            <datalist id="quick-log-pairs">
              {PAIRS.map((p) => (
                <option key={p} value={p} />
              ))}
            </datalist>
          </div>

          {/* Direction + Date row */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <span id="ws-direction" className={labelCls}>Direction</span>
              <div role="group" aria-labelledby="ws-direction" className="grid grid-cols-2 gap-1.5">
                {['long', 'short'].map((d) => (
                  <button
                    key={d} aria-pressed={direction === d}
                    type="button"
                    onClick={() => setDirection(d)}
                    className={
                      'rounded-lg border py-2.5 text-xs font-semibold capitalize transition-colors ' +
                      (direction === d
                        ? d === 'long'
                          ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-300'
                          : 'border-red-400/50 bg-red-500/15 text-red-300'
                        : 'border-white/10 bg-black/30 text-white/50')
                    }
                  >
                    {d === 'long' ? '▲ Long' : '▼ Short'}
                  </button>
                ))}
              </div>
            </div>
            <DatePickerDropdown label="Date" value={tradeDate} onChange={setTradeDate} />
          </div>

          {/* P&L */}
          <div>
            <label htmlFor="ws-pnl" className={labelCls}>P&amp;L ($) *</label>
            <input
              ref={pnlInput} id="ws-pnl" aria-required="true"
              aria-invalid={invalidPnl || undefined}
              aria-describedby={error ? 'ws-log-error' : undefined}
              className={field + ' text-base font-semibold'}
              value={pnl}
              onChange={e => { setPnl(e.target.value.replace(/−/g, '-')); setInvalidPnl(false); setError(null); }}
              inputMode="decimal"
              placeholder="e.g. 145 or -90"
              autoFocus
            />
          </div>

          {/* Error */}
          {error && (
            <p role="alert" id="ws-log-error" className="rounded-lg bg-red-500/10 border border-red-400/20 px-3 py-2 text-xs text-red-400">{error}</p>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-xl py-3 text-sm font-semibold text-[#08080f] transition-transform hover:scale-[1.01] active:scale-[0.99] disabled:opacity-60"
            style={{ background: 'linear-gradient(120deg,#a78bfa,#22d3ee)' }}
          >
            {saving ? 'Saving...' : 'Log trade'}
          </button>
        </form>
      </div>
    </dialog>
  );
}
