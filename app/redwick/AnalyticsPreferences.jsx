'use client';

import { useEffect, useState } from 'react';
import { analyticsPreference, setAnalyticsPreference } from '@/lib/redwick/analytics.mjs';
import s from './analytics.module.css';

export default function AnalyticsPreferences() {
  const [open,setOpen] = useState(false);
  const [error,setError] = useState(false);
  useEffect(() => { setOpen(analyticsPreference() === null); },[]);

  function save(value) {
    const previous = analyticsPreference();
    const result = setAnalyticsPreference(value);
    if (!result) {
      setError(true);
      return;
    }
    setError(false);
    setOpen(false);
    if (previous === 'granted' && value === 'denied' && result.persisted) window.location.reload();
  }

  return <>
    <button className={s.preferences} type="button" onClick={()=>setOpen(true)}>Analytics preferences</button>
    {open && <aside className={s.notice} aria-label="Analytics preferences">
      <div>
        <strong>Your analytics choice</strong>
        <p>Optional analytics help us measure visits and waitlist signups. You can join with essential storage only. <a href="/redwick/cookies">Cookie notice</a>.</p>
        {error && <p role="alert">Your browser could not save the preference. Choose Essential only to continue.</p>}
      </div>
      <div className={s.actions}>
        <button type="button" onClick={()=>save('denied')}>Essential only</button>
        <button type="button" onClick={()=>save('granted')}>Allow analytics</button>
      </div>
    </aside>}
  </>;
}
