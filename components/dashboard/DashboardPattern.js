'use client';

import { useEffect, useState } from 'react';

const introKey = 'proplog_dashboard_candles_seen';

// Decorative candle coordinates in SVG space: open, high, low, close.
const candles = [
  [140, 123, 153, 130],
  [130, 106, 139, 114],
  [113, 105, 132, 123],
  [122, 99, 133, 105],
  [105, 84, 117, 91],
  [92, 84, 116, 104],
  [104, 95, 126, 115],
  [114, 85, 122, 93],
  [93, 73, 104, 80],
  [81, 65, 94, 72],
  [71, 61, 93, 86],
  [87, 58, 99, 64],
  [64, 46, 73, 53],
  [53, 42, 69, 61],
  [60, 34, 68, 40],
  [40, 21, 53, 30],
  [29, 15, 49, 38],
  [39, 12, 47, 22],
];

export default function DashboardPattern() {
  const [playIntro, setPlayIntro] = useState(false);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    try {
      if (sessionStorage.getItem(introKey)) return;
      sessionStorage.setItem(introKey, '1');
      setPlayIntro(true);
    } catch {
      // The artwork stays visible if session storage is unavailable.
    }
  }, []);

  return (
    <div className="ws-dashboard-pattern" data-intro={playIntro || undefined} aria-hidden="true">
      <svg viewBox="0 0 560 176" preserveAspectRatio="none" fill="none">
        {candles.map(([open, high, low, close], index) => {
          const x = 24 + index * 30;
          const top = Math.min(open, close);
          const bottom = Math.max(open, close);
          return (
            <g key={x} className="ws-dashboard-candle" color={close < open ? "#7fe8d2" : "#cda0d3"} style={{ "--candle-index": index }}>
              <path d={`M${x} ${high}V${top}M${x} ${bottom}V${low}`} stroke="currentColor" strokeOpacity=".72" strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
              <rect x={x - 6.5} y={top} width="13" height={bottom - top} rx="1.4" fill="currentColor" fillOpacity=".47" stroke="currentColor" strokeOpacity=".75" strokeWidth=".7" vectorEffect="non-scaling-stroke" />
            </g>
          );
        })}
      </svg>
    </div>
  );
}
