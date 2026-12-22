'use client';

import { useEffect, useRef, useState } from 'react';
import { currentAttribution, trackWaitlist } from './WaitlistTracking';
import s from './redwick.module.css';

export default function Waitlist() {
  const [status, setStatus] = useState('idle');
  const [submittedEmail, setSubmittedEmail] = useState('');
  const confirmationRef = useRef(null);

  useEffect(() => {
    if (status === 'saved') confirmationRef.current?.focus({preventScroll:true});
  }, [status]);

  async function join(event) {
    event.preventDefault();
    if (status === 'saving') return;
    const form = event.currentTarget;
    const email = new FormData(form).get('email');
    setStatus('saving');
    try {
      const response = await fetch('/api/redwick/waitlist', {
        method: 'POST', headers: {'Content-Type':'application/json'},
        body: JSON.stringify({email, attribution:currentAttribution(), emailConsent:'updates_v1'}),
      });
      if (response.status === 403) return setStatus('preview');
      if (response.status === 429) return setStatus('limited');
      if (response.status === 410) return setStatus('closed');
      if (!response.ok || !(await response.json()).saved) throw new Error();
      form.reset();
      setSubmittedEmail(String(email).trim());
      setStatus('saved');
      // The API deliberately gives duplicate registrations the same response.
      // Unique new registrations are counted from the database.
      trackWaitlist('redwick_waitlist_submit_success');
    } catch {
      setStatus('error');
    }
  }

  if (status === 'saved') return <section id="waitlist" className={s.signupSuccess} aria-labelledby="waitlist-success-title">
    <div role="status">
      <span className={s.successCheck} aria-hidden="true">✓</span>
      <h2 id="waitlist-success-title" ref={confirmationRef} tabIndex={-1}>You’re on the list!</h2>
      <p className={s.successIntro}>Your GoldPulse waitlist submission is confirmed.</p>
    </div>
    <div className={s.inboxNotice}>
      <strong>Check your inbox</strong>
      <p>Look for the RedWick welcome email from PropLogAI at <b>{submittedEmail}</b>. If you’ve just joined, give it a few minutes and check Spam or Promotions if needed.</p>
    </div>
    <p className={s.duplicateNotice}><strong>Already joined?</strong> Your original registration and email preferences are preserved. Look for your first welcome email.</p>
    <div className={s.successActions}>
      <a className={s.access} href="#community">Follow RedWick for updates</a>
    </div>
  </section>;

  return <form className={s.signup} onSubmit={join}>
    <div>
      <input id="waitlist" aria-label="Email address" name="email" type="email" autoComplete="email"
        required maxLength={254} placeholder="Enter your email address" aria-describedby="waitlist-status waitlist-privacy"
        readOnly={status==='saving'} onChange={()=>setStatus('idle')}/>
      <button className={s.access} type="submit" disabled={status==='saving'} aria-busy={status==='saving'}>
        {status==='saving' ? <><span className={s.signupSpinner} aria-hidden="true"/>Joining…</> : 'Join the waitlist'}
      </button>
    </div>
    <small id="waitlist-status" role="status" data-state={['preview','limited','closed','error'].includes(status)?'error':status}>
      {status==='preview' ? 'You’re viewing a preview. Waitlist registrations will open when the page goes live.' :
        status==='limited' ? 'Too many signup attempts. Please try again later.' :
        status==='closed' ? 'The waitlist has closed.' :
        status==='error' ? 'We couldn’t save your registration. Please try again in a moment.' :
        'Join the waitlist for your exclusive early launch discount.'}
    </small>
    <small id="waitlist-privacy">By joining, you request emails about GoldPulse launches, discounts and updates, and RedWick trading content and updates. Unsubscribe anytime. <a href="/redwick/privacy">Privacy notice</a>.</small>
  </form>;
}
