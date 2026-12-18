'use client';

import { useState } from 'react';
import { currentAttribution, trackWaitlist } from './WaitlistTracking';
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
        body: JSON.stringify({email, attribution:currentAttribution()}),
      });
      if (response.status === 403) return setStatus('preview');
      if (response.status === 429) return setStatus('limited');
      if (response.status === 410) return setStatus('closed');
      if (!response.ok || !(await response.json()).saved) throw new Error();
      form.reset();
      setStatus('saved');
      // The API deliberately gives duplicate registrations the same response.
      // Unique new registrations are counted from the database.
      trackWaitlist('redwick_waitlist_submit_success');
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
    <small id="waitlist-status" role="status" data-state={['preview','limited','closed','error'].includes(status)?'error':status}>
      {status==='saved' ? 'You’re on the waitlist. We’ll email your personal discount at launch.' :
        status==='preview' ? 'You’re viewing a preview. Waitlist registrations will open when the page goes live.' :
        status==='limited' ? 'Too many signup attempts. Please try again later.' :
        status==='closed' ? 'The waitlist has closed.' :
        status==='error' ? 'We couldn’t save your registration. Please try again in a moment.' :
        'Join the waitlist for your exclusive early launch discount.'}
    </small>
    <small id="waitlist-privacy">By joining, you request GoldPulse launch emails and discount details. Unsubscribe anytime. <a href="/redwick/privacy">Privacy notice</a>.</small>
  </form>;
}
