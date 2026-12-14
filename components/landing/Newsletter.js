'use client';
import { useId, useState } from 'react';
import { solveNewsletterCheck } from '@/lib/newsletter-proof.mjs';

export default function Newsletter({ standalone = false }) {
  const id = useId();
  const [status, setStatus] = useState('idle');
  const busy = status === 'submitting';
  async function subscribe(event) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    setStatus('submitting');
    try {
      const fields=new FormData(form);
      const submit=payload=>fetch('/api/marketing/subscribe', { method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({email:fields.get('email'),website:fields.get('website'),...payload}) });
      const check=await submit({step:'check'});
      if (check.status===422) return setStatus('invalid');
      if (!check.ok) throw new Error();
      const {token}=await check.json();
      const result=await submit({token,count:await solveNewsletterCheck(token)});
      if (result.status===429) return setStatus('busy');
      if (!result.ok) throw new Error();
      form.reset();
      setStatus('requested');
    } catch { setStatus('error'); }
  }
  return <form onSubmit={subscribe} method="post" action="/api/marketing/subscribe"
    aria-label="Weekly Trading Insights" className="mt-5 flex flex-col gap-2.5">
    {status === 'requested' ? (
      <button type="button" onClick={() => setStatus('idle')} className="order-last self-start text-sm text-cyan-200 underline underline-offset-4">
        Use another email
      </button>
    ) : <>
      <label className="text-sm text-white/80" htmlFor={id}>Email address</label>
      <input type="text" hidden tabIndex={-1} autoComplete="off" name="website" aria-hidden="true" />
      <div className={standalone ? 'flex flex-col gap-2 sm:flex-row' : 'flex flex-col gap-2'}>
        <input id={id} required name="email" type="email" autoComplete="email" maxLength={254}
          aria-describedby={id + '-terms'} readOnly={busy} placeholder="you@example.com"
          onChange={() => { if (status === 'error') setStatus('idle'); }}
          className="min-w-0 flex-1 rounded-lg border border-white/25 bg-black/40 px-3 py-3 text-base text-white placeholder:text-slate-400 focus-visible:outline-cyan-300" />
        <button type="submit" disabled={busy} className="rounded-lg bg-[#91efda] px-5 py-3 text-sm font-semibold text-slate-950 hover:bg-[#b0f7e7] focus-visible:outline-white disabled:opacity-70">
          {busy ? 'Submitting…' : 'Subscribe free'}
        </button>
      </div>
      <p id={id + '-terms'} className="text-xs text-slate-300">One email a week. Confirm by email. Unsubscribe anytime. <a className="underline" href="/privacy">Privacy</a></p>
    </>}
    <p role="status" className="text-sm leading-relaxed text-cyan-200 empty:hidden">
      {status === 'requested' && 'If eligible, check your inbox for a confirmation link. It expires in 24 hours. Already subscribed? You’re all set.'}
      {status === 'busy' && 'We’ve reached the signup limit. Please try again later.'}
      {status === 'invalid' && 'Please use a valid, permanent email address.'}
      {status === 'error' && 'We couldn’t request a confirmation email. Please try again in a moment.'}
    </p>
  </form>;
}
