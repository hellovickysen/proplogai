"use client";

import { useState, useEffect } from 'react';

export default function LiveClock({ className = 'hidden lg:flex' }) {
  const [time, setTime] = useState('');

  useEffect(() => {
    function tick() {
      setTime(new Date().toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
      }));
    }
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  if (!time) return null;

  return (
    <div
      title="Local time"
      className={'items-center gap-1.5 rounded-lg border border-transparent px-1 min-[480px]:min-h-9 min-[480px]:border-white/10 min-[480px]:bg-white/[0.03] min-[480px]:px-2 sm:px-2.5 sm:py-1.5 ' + className}
    >
      <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-white/35">
        <circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" />
      </svg>
      <span className="whitespace-nowrap font-mono text-[11px] tabular-nums text-white/70 sm:text-xs sm:text-white/55">{time}</span>
    </div>
  );
}
