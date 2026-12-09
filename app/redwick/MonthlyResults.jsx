'use client';

import { useState } from 'react';
import s from './redwick.module.css';

const format = new Intl.NumberFormat('en-US', {minimumFractionDigits:2,maximumFractionDigits:2,signDisplay:'always'});

export default function MonthlyResults({months}) {
  const [active, select] = useState(1);
  const max = Math.max(...months.map(m=>Math.abs(m.pips)));
  const labels = months.map(({date},i)=>{
    const month = new Date(date+'-01T00:00:00Z').toLocaleDateString('en-US',{month:'short', timeZone:'UTC'});
    return month + (i===0 || i===months.length-1 ? '*' : '');
  });
  const current = months[active];
  return <div className={s.monthly}>
    <div className={s.readout}>
      <span>Monthly net pips</span>
      <output aria-live="polite">{labels[active]} {current.date.slice(0,4)} <b data-loss={current.pips<0}>{format.format(current.pips)}</b></output>
    </div>
    <div className={s.columns} role="group" aria-label="Choose a month to see net pips">
      {months.map(({date,pips},i)=>
        <button key={date} aria-pressed={i===active} aria-label={labels[i]+' '+date.slice(0,4)+', '+format.format(pips)+' pips'}
          onClick={()=>select(i)} onFocus={()=>select(i)} onMouseEnter={()=>select(i)}>
          <span><i data-loss={pips<0} style={{height:Math.max(2,Math.abs(pips)/max*93)+'%'}}/></span>
          {labels[i]}
        </button>)}
    </div>
  </div>;
}
