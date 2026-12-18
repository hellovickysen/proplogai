'use client';

import { useState } from 'react';
import s from './redwick.module.css';

export default function Waitlist() {
  const [status, setStatus] = useState('idle');

  async function join(event) {
    event.preventDefault();
    if (status === 'saving') return;
    const form = event.currentTarget;
    const email = new FormData(form).get('email');
    setStatus('saving');
    try {
      const response = await fetch('/api/redwick/waitlist', {
        method: 'POST', headers: {'Content-Type':'application/json'},
        body: JSON.stringify({email}),
      });
      if (!response.ok || !(await response.json()).saved) throw new Error();
      form.reset();
      setStatus('saved');
    } catch {
      setStatus('error');
    }
  }

  return <form className={s.signup} onSubmit={join}>
    <div>
      <input id="waitlist" aria-label="Email address" name="email" type="email" autoComplete="email"
        required maxLength={254} placeholder="Enter your email address" aria-describedby="waitlist-status waitlist-privacy"
        readOnly={status==='saving'} onChange={()=>setStatus('idle')}/>
      <button className={s.access} type="submit" disabled={status==='saving'}>
        {status==='saving'?'Joining…':'Join the waitlist'}
      </button>
    </div>
    <small id="waitlist-status" role="status" data-state={status}>
      {status==='saved' ? 'You’re on the waitlist. We’ll email your personal discount at launch.' :
        status==='error' ? 'We couldn’t save your email. Check the address and try again.' :
        'Join the waitlist for your exclusive early launch discount.'}
    </small>
    <small id="waitlist-privacy">By joining, you request GoldPulse launch emails and discount details. Unsubscribe anytime. <a href="/redwick/privacy">Privacy notice</a>.</small>
  </form>;
}
