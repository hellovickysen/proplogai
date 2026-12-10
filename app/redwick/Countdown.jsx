'use client';

import { useEffect, useState } from 'react';
import s from './redwick.module.css';

// The launch month is tentative. Count down to its start, not a promised sale date.
const january = Date.parse('2027-01-01T00:00:00+05:30');
const february = Date.parse('2027-02-01T00:00:00+05:30');

export default function Countdown() {
  const [now, setNow] = useState(null);
  useEffect(() => {
    let timer;
    function tick() {
      const time = Date.now();
      setNow(time);
      if (time < february) timer = setTimeout(tick, time < january ? 1000 - time % 1000 : 60000);
    }
    tick();
    return () => clearTimeout(timer);
  }, []);

  const remaining = Math.ceil((january - now) / 1000);
  const values = [Math.floor(remaining/86400), Math.floor(remaining/3600)%24, Math.floor(remaining/60)%60, remaining%60];
  return <aside className={s.launch} aria-label="Launch timing">
    <strong>{now >= february ? 'Launch date to be confirmed' : 'Tentative launch · January 2027'}</strong>
    {now < january && <div className={s.clock} role="timer" aria-live="off">
      <span>January starts in</span>
      {['Days','Hrs','Min','Sec'].map((unit,i)=>
        <div key={unit}><b>{now === null ? '––' : String(values[i]).padStart(2,'0')}</b>{unit}</div>)}
    </div>}
  </aside>;
}
