'use client';

import { useEffect, useState } from 'react';
import s from './redwick.module.css';

const february = Date.parse('2027-02-01T00:00:00+05:30');

export default function Countdown() {
  const [now, setNow] = useState(null);
  useEffect(() => {
    let timer;
    function tick() {
      const time = Date.now();
      setNow(time);
      if (time < february) timer = setTimeout(tick, 60000);
    }
    tick();
    return () => clearTimeout(timer);
  }, []);

  return <aside className={s.launch} aria-label="Launch timing">
    <strong>{now >= february ? 'Launch date to be confirmed' : 'Tentative launch · January 2027'}</strong>
  </aside>;
}
