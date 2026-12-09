'use client';
import { useState } from 'react';

export default function Newsletter() {
  const [status, setStatus] = useState('');
  async function subscribe(event) {
    event.preventDefault();
    const form = event.currentTarget;
    setStatus('Submitting…');
    try {
      const result = await fetch('/api/marketing/subscribe', { method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: new FormData(form).get('email') }) });
      if (!result.ok) throw new Error();
      form.reset();
      setStatus('If eligible, check your inbox to confirm within 24 hours.');
    } catch { setStatus('Unable to subscribe. Check your address or try again later.'); }
  }
  return <form onSubmit={subscribe} className="footer-fields mt-4 flex flex-col gap-3">
    <label className="text-sm text-white/75" htmlFor="insights-email">Weekly Trading Insights</label>
    <input id="insights-email" required name="email" type="email" autoComplete="email" maxLength={254}
      placeholder="you@domain.com" className="min-w-0 rounded-lg border border-white/20 bg-black/40 px-3 py-2.5 text-sm text-white" />
    <button disabled={status === 'Submitting…'} className="rounded-lg bg-gradient-to-r from-violet-400 to-cyan-400 py-2.5 text-sm font-semibold text-slate-950">Subscribe</button>
    <p className="text-xs text-white/60">One email a week about journaling and discipline. Unsubscribe anytime. <a className="underline" href="/privacy">Privacy</a></p>
    <p role="status" className="text-sm text-cyan-200">{status}</p>
  </form>;
}
