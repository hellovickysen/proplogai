"use client";

import { fmtMoney, pnlResult, pnlTones } from '@/lib/stats';
import { useState, useRef, useEffect, useCallback } from 'react';

const VIEW_H = 280;
const T = 0.2; /* Catmull-Rom tension */

function fmtY(v) {
  if (v === 0) return '$0';
  const s = v < 0 ? '-' : '';
  const a = Math.abs(v);
  if (a >= 1000) return s + '$' + (a / 1000).toFixed(1) + 'K';
  return s + '$' + a.toFixed(0);
}

function fmtDate(ds) {
  const d = new Date(ds + 'T00:00:00');
  return ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][d.getDay()] + ', ' +
    ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][d.getMonth()] +
    ' ' + d.getDate();
}

function niceStep(r, tgt) {
  const raw = r / tgt, mag = Math.pow(10, Math.floor(Math.log10(raw))), res = raw / mag;
  return (res <= 1.5 ? 1 : res <= 3 ? 2 : res <= 7 ? 5 : 10) * mag;
}

function getTicks(min, max) {
  const r = max - min || 1, step = niceStep(r, 5);
  const s = Math.floor(min / step) * step, e = Math.ceil(max / step) * step;
  const t = [];
  for (let v = s; v <= e + step * 0.01; v += step) t.push(Math.round(v * 100) / 100);
  return t;
}

function buildCurve(points) {
  const n = points.length, segments = [];
  if (n < 2) return { path: '', segments };
  if (n === 2) {
    segments.push({ p0: points[0], cp1: points[0], cp2: points[1], p3: points[1] });
    return { path: `M${points[0][0].toFixed(1)},${points[0][1].toFixed(1)}L${points[1][0].toFixed(1)},${points[1][1].toFixed(1)}`, segments };
  }
  let d = `M${points[0][0].toFixed(1)},${points[0][1].toFixed(1)}`;
  for (let i = 0; i < n - 1; i++) {
    const a = points[Math.max(0, i - 1)], b = points[i], c = points[i + 1], e = points[Math.min(n - 1, i + 2)];
    const cp1 = [b[0] + (c[0] - a[0]) * T, b[1] + (c[1] - a[1]) * T];
    const cp2 = [c[0] - (e[0] - b[0]) * T, c[1] - (e[1] - b[1]) * T];
    segments.push({ p0: b, cp1, cp2, p3: c });
    d += ` C${cp1[0].toFixed(1)},${cp1[1].toFixed(1)} ${cp2[0].toFixed(1)},${cp2[1].toFixed(1)} ${c[0].toFixed(1)},${c[1].toFixed(1)}`;
  }
  return { path: d, segments };
}

export default function EquityChart({ data }) {
  const [mode, setMode] = useState('cumulative');
  const [viewW, setViewW] = useState(600);
  const containerRef = useRef(null);
  const svgRef = useRef(null);
  const hRef = useRef(null);
  const latestDotRef = useRef(null);
  const raf = useRef(0);
  const cacheRef = useRef({ pts: [], segs: [] });

  /* ── Measure container width for responsive viewBox ── */
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect?.width;
      if (w && w > 0) setViewW(Math.round(w));
    });
    ro.observe(el);
    /* Set initial width */
    setViewW(Math.round(el.getBoundingClientRect().width));
    return () => ro.disconnect();
  }, []);

  const ok = data && data.length >= 2;

  /* ── Layout constants derived from measured width ── */
  const W = viewW;
  const H = VIEW_H;
  const PAD = { top: 16, right: W < 500 ? 12 : 24, bottom: 32, left: W < 500 ? 42 : 52 };
  const CW = W - PAD.left - PAD.right;
  const CH = H - PAD.top - PAD.bottom;

  const vals = ok ? data.map(d => mode === 'cumulative' ? d.cumulative : d.daily) : [];
  const mn = ok ? Math.min(0, ...vals) : 0;
  const mx = ok ? Math.max(0, ...vals) : 0;
  const ticks = ok ? getTicks(mn, mx) : [];
  const tMin = ticks[0] || 0, tMax = ticks[ticks.length - 1] || 1, tR = tMax - tMin || 1;

  const sx = useCallback((i) => PAD.left + (i / ((data ? data.length : 2) - 1)) * CW, [PAD.left, CW, data]);
  const sy = useCallback((v) => PAD.top + CH * (1 - (v - tMin) / tR), [CH, tMin, tR]);
  const zeroY = ok ? sy(0) : H / 2;

  /* Cache for hover */
  if (ok) {
    cacheRef.current = {
      pts: data.map((d, i) => ({ x: sx(i), y: sy(vals[i]), v: vals[i], date: d.date, label: d.label })),
      segs: buildCurve(data.map((_, i) => [sx(i), sy(vals[i])])).segments,
    };
  }

  /* ── Native hover ── */
  useEffect(() => {
    const svg = svgRef.current, hg = hRef.current;
    if (!svg || !hg || !ok) return;
    const q = s => hg.querySelector(s);
    const el = { vl: q('.vl'), hl: q('.hl'), d1: q('.d1'), d2: q('.d2'), d3: q('.d3'), dp: q('.dp'), bg: q('.bg'), td: q('.td'), tv: q('.tv'), tl: q('.tl') };
    const latDot = latestDotRef.current;

    function upd(clientX) {
      const c = cacheRef.current;
      const n = c.pts.length;
      if (!n) return;
      const ctm = svg.getScreenCTM();
      if (!ctm) return;
      const mouseX = (clientX - ctm.e) / ctm.a;
      const clampedX = Math.max(PAD.left, Math.min(PAD.left + CW, mouseX));
      const idx = Math.max(0, Math.min(n - 1, Math.round(((clampedX - PAD.left) / CW) * (n - 1))));
      const p = c.pts[idx];
      if (!p) return;
      const col = pnlResult(p.v).color;

      el.vl.setAttribute('x1', p.x); el.vl.setAttribute('x2', p.x);
      el.hl.setAttribute('y1', p.y); el.hl.setAttribute('y2', p.y);
      [el.d1, el.d2, el.d3].forEach(e => { e.setAttribute('cx', p.x); e.setAttribute('cy', p.y); });
      el.d1.setAttribute('fill', col + '20');
      el.d2.setAttribute('stroke', col);
      /* Pulse ring on hover dot */
      el.dp.setAttribute('cx', p.x); el.dp.setAttribute('cy', p.y);
      el.dp.setAttribute('stroke', col);
      /* Hide the static latest dot while hovering */
      if (latDot) latDot.style.display = 'none';

      /* Tooltip — responsive width */
      const isMobile = W < 500;
      const tw = isMobile ? 130 : 164, th = isMobile ? 48 : 58;
      const tx = p.x + tw + 16 > W ? p.x - tw - 10 : p.x + 10;
      const ty = Math.max(PAD.top, Math.min(p.y - th / 2, H - PAD.bottom - th));
      el.bg.setAttribute('x', tx); el.bg.setAttribute('y', ty);
      el.bg.setAttribute('width', tw); el.bg.setAttribute('height', th);
      el.td.setAttribute('x', tx + tw / 2); el.td.setAttribute('y', ty + (isMobile ? 15 : 17));
      el.td.textContent = fmtDate(p.date);
      el.tv.setAttribute('x', tx + tw / 2); el.tv.setAttribute('y', ty + (isMobile ? 35 : 39));
      el.tv.setAttribute('fill', col); el.tv.textContent = fmtMoney(p.v);
      el.tl.setAttribute('x', tx + tw / 2); el.tl.setAttribute('y', ty + (isMobile ? 46 : 53));

      hg.style.display = '';
    }

    function onM(e) { if (!raf.current) { const cx = e.clientX; raf.current = requestAnimationFrame(() => { raf.current = 0; upd(cx); }); } }
    function onT(e) { if (!raf.current && e.touches[0]) { const cx = e.touches[0].clientX; raf.current = requestAnimationFrame(() => { raf.current = 0; upd(cx); }); } }
    function off() { if (raf.current) { cancelAnimationFrame(raf.current); raf.current = 0; } hg.style.display = 'none'; if (latDot) latDot.style.display = ''; }

    svg.addEventListener('mousemove', onM, { passive: true });
    svg.addEventListener('touchmove', onT, { passive: true });
    svg.addEventListener('mouseleave', off);
    svg.addEventListener('touchend', off);
    return () => { svg.removeEventListener('mousemove', onM); svg.removeEventListener('touchmove', onT); svg.removeEventListener('mouseleave', off); svg.removeEventListener('touchend', off); if (raf.current) cancelAnimationFrame(raf.current); };
  });

  if (!ok) return <section aria-label="P&L Performance">
    <h2 className="font-display text-base font-semibold">P&amp;L Performance</h2>
    <div className="flex h-[200px] items-center justify-center text-center text-sm text-white/55">Log at least two trades to see your equity curve.</div>
  </section>;

  const labelCount = Math.min(data.length, 7, Math.max(2, Math.floor(CW / 70) + 1));
  const labelIndices = Array.from({ length: labelCount }, (_, i) =>
    Math.round(i * (data.length - 1) / (labelCount - 1))
  );
  const pts = data.map((_, i) => [sx(i), sy(vals[i])]);
  const { path: curvePath } = buildCurve(pts);
  const areaPath = curvePath + ` L${pts[pts.length-1][0].toFixed(1)},${zeroY.toFixed(1)} L${pts[0][0].toFixed(1)},${zeroY.toFixed(1)} Z`;
  const ml = mode === 'cumulative' ? 'CUMULATIVE P&L' : 'DAILY P&L';

  /* Font sizes — readable on mobile */
  const fAxis = W < 500 ? 11 : 10;
  const fTipDate = W < 500 ? 11 : 10.5;
  const fTipVal = W < 500 ? 16 : 15;
  const fTipLabel = W < 500 ? 8 : 7.5;

  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="min-w-0 truncate font-display text-base font-semibold">P&amp;L Performance</div>
        <div className="flex shrink-0 gap-0.5 rounded-lg border border-white/10 bg-black/30 p-0.5">
          {[{k:'cumulative',l:'Cumulative'},{k:'daily',l:'Daily'}].map(m=>(
            <button key={m.k} type="button" aria-pressed={mode === m.k} onClick={()=>setMode(m.k)}
              className={'rounded-md px-2 py-1 text-[11px] font-semibold transition-all duration-200 sm:px-3 sm:py-1.5 sm:text-xs '+(mode===m.k?'bg-white/[0.1] text-white shadow-sm':'text-white/40 hover:text-white/60')}>
              {m.l}
            </button>
          ))}
        </div>
      </div>
      <div ref={containerRef} className="-mx-3 sm:mx-0 -mb-3 sm:-mb-3">
        {viewW > 0 && (
          <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} className="block w-full select-none" style={{shapeRendering:'geometricPrecision', height: H}}>
            <defs>
              <linearGradient id="ac" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={pnlTones.gain.color} stopOpacity=".18"/><stop offset=".6" stopColor={pnlTones.gain.color} stopOpacity=".05"/><stop offset="1" stopColor={pnlTones.gain.color} stopOpacity=".01"/></linearGradient>
              <linearGradient id="ar" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor={pnlTones.loss.color} stopOpacity=".18"/><stop offset=".6" stopColor={pnlTones.loss.color} stopOpacity=".05"/><stop offset="1" stopColor={pnlTones.loss.color} stopOpacity=".01"/></linearGradient>
              <clipPath id="ca"><rect x="0" y={PAD.top} width={W} height={Math.max(0,zeroY-PAD.top)}/></clipPath>
              <clipPath id="equity-zero"><rect x="0" y={zeroY - 0.75} width={W} height="1.5"/></clipPath>
              <clipPath id="cb"><rect x="0" y={zeroY} width={W} height={Math.max(0,PAD.top+CH-zeroY)}/></clipPath>
            </defs>

            {ticks.map((v,i)=>{const y=sy(v);return(
              <g key={i}>
                <line x1={PAD.left} y1={y} x2={W-PAD.right} y2={y} stroke={v===0?'rgba(255,255,255,.1)':'rgba(255,255,255,.04)'} strokeWidth={v===0?1:.5} strokeDasharray={v===0?'4 3':'none'}/>
                <text x={PAD.left-6} y={y+4} textAnchor="end" fill={pnlResult(v).color} fillOpacity=".8" fontSize={fAxis} fontFamily="JetBrains Mono,monospace">{fmtY(v)}</text>
              </g>
            );})}

            {labelIndices.map(i => (
              <text key={data[i].date} x={sx(i)} y={H - 6} textAnchor={i === data.length - 1 ? 'end' : 'middle'}
                fill={pnlTones.flat.color} fontSize={fAxis} fontFamily="JetBrains Mono,monospace">{data[i].label}</text>
            ))}

            <path d={areaPath} fill="url(#ac)" clipPath="url(#ca)"/>
            <path d={areaPath} fill="url(#ar)" clipPath="url(#cb)"/>
            <g clipPath="url(#ca)"><path d={curvePath} fill="none" stroke={pnlTones.gain.color} strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round"/></g>
            <g clipPath="url(#cb)"><path d={curvePath} fill="none" stroke={pnlTones.loss.color} strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round"/></g>

            <path d={curvePath} fill="none" stroke={pnlTones.flat.color} strokeWidth="1.5" clipPath="url(#equity-zero)"/>
            {/* Latest data point (hidden during hover) */}
            {(() => {
              const lastPt = pts[pts.length - 1];
              const lastVal = vals[vals.length - 1];
              const col = pnlResult(lastVal).color;
              return (
                <g ref={latestDotRef}>
                  {/* Outline keeps the point visible on both fills. */}
                  <circle className="ws-equity-pulse" cx={lastPt[0]} cy={lastPt[1]} r="7" fill="none" stroke={col} strokeWidth="1" opacity="0.45" />
                  {/* Solid dot */}
                  <circle cx={lastPt[0]} cy={lastPt[1]} r="3.5" fill={col} />
                  <circle cx={lastPt[0]} cy={lastPt[1]} r="1.5" fill="#fff" />
                </g>
              );
            })()}

            <g ref={hRef} style={{display:'none'}}>
              <line className="vl" x1="0" y1={PAD.top} x2="0" y2={H-PAD.bottom} stroke="rgba(255,255,255,.12)" strokeWidth="1" strokeDasharray="4 3"/>
              <line className="hl" x1={PAD.left} y1="0" x2={W-PAD.right} y2="0" stroke="rgba(255,255,255,.08)" strokeWidth="1" strokeDasharray="4 3"/>
              <circle className="dp" cx="0" cy="0" r="7" fill="none" stroke={pnlTones.gain.color} strokeWidth="1" opacity="0.5" />
              <circle className="d1" cx="0" cy="0" r="7" fill={pnlTones.flat.color + '20'}/>
              <circle className="d2" cx="0" cy="0" r="4" fill="#0b0b14" stroke={pnlTones.gain.color} strokeWidth="1.5"/>
              <circle className="d3" cx="0" cy="0" r="1.5" fill="#fff"/>
              <rect className="bg" x="0" y="0" width="164" height="58" rx="8" fill="rgba(14,14,24,.92)" stroke="rgba(255,255,255,.08)" strokeWidth="1"/>
              <text className="td" x="0" y="0" textAnchor="middle" fill="rgba(255,255,255,.55)" fontSize={fTipDate} fontWeight="600" fontFamily="Poppins,sans-serif"/>
              <text className="tv" x="0" y="0" textAnchor="middle" fill={pnlTones.gain.color} fontSize={fTipVal} fontWeight="700" fontFamily="Poppins,sans-serif"/>
              <text className="tl" x="0" y="0" textAnchor="middle" fill="rgba(255,255,255,.25)" fontSize={fTipLabel} fontWeight="600" fontFamily="JetBrains Mono,monospace" letterSpacing="1">{ml}</text>
            </g>
          </svg>
        )}
      </div>
    </div>
  );
}
