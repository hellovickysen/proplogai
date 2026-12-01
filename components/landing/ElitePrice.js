'use client';

import { useState } from 'react';

export default function ElitePrice({ monthly, yearlyMonthly }) {
  const [annual, setAnnual] = useState(false);
  const yearlyTotal = (yearlyMonthly * 12).toFixed(2);
  return (
    <>
      <div className="billing-choice" role="group" aria-label="Elite billing period">
        <button type="button" aria-pressed={!annual} onClick={() => setAnnual(false)}>Monthly</button>
        <button type="button" aria-pressed={annual} onClick={() => setAnnual(true)}>Annual</button>
      </div>
      <div aria-live="polite" aria-atomic="true">
        <div className="mt-3 flex items-baseline gap-1.5">
          <strong className="elite-price font-display text-3xl font-bold">${(annual ? yearlyMonthly : monthly).toFixed(2)}</strong>
          <span className="text-sm text-white/60">/month</span>
        </div>
        <p className="mt-1 text-xs text-white/60">
          {annual ? 'Billed $' + yearlyTotal + ' annually.' : 'Or $' + yearlyMonthly.toFixed(2) + '/mo billed yearly ($' + yearlyTotal + '/yr).'}
        </p>
      </div>
    </>
  );
}
