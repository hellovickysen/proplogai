'use client';

import { useRef, useState } from 'react';
import s from '../../redwick.module.css';

export default function RazorpayForm({plan}) {
  const pending = useRef(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [link, setLink] = useState('');

  async function start(event) {
    event.preventDefault();
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    const username = event.currentTarget.elements.username.value.trim();
    setStatus('Opening Razorpay…');
    try {
      const response = await fetch('/api/redwick/subscribe', {
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify({plan, username, token:crypto.randomUUID()}),
        signal:AbortSignal.timeout(25000),
      });
      if (!response.ok) {
        const {code} = await response.json().catch(() => null) || {};
        const ref = /^GP-[A-Z]+(-[0-9]{3})?$/.test(code) ? code : 'HTTP ' + response.status;
        setStatus(response.status === 429 ? 'Please wait five minutes before trying again.'
          : 'Checkout is unavailable. Contact support with reference ' + ref + '.');
        pending.current = false;
        setBusy(false);
        return;
      }
      const {url} = await response.json();
      setLink(url);
      setStatus('If Razorpay didn’t open, use the link below.');
      window.location.assign(url);
    } catch {
      setStatus('We couldn’t confirm that checkout opened. If you approved a payment, contact support before trying again.');
      pending.current = false;
      setBusy(false);
    }
  }

  return <form onSubmit={start}>
    <label htmlFor="username">TradingView username</label>
    <input id="username" name="username" required maxLength={64} pattern="[a-zA-Z0-9_\-]+"
      autoCapitalize="none" spellCheck={false} readOnly={Boolean(link)}/>
    {link ? <a className={s.access} href={link}>Continue to Razorpay</a>
      : <button className={s.access} disabled={busy}>Continue to Razorpay</button>}
    <p>You’ll see PropLogAI at checkout</p>
    {status && <p role="status">{status}</p>}
  </form>;
}
