'use client';

import {useState} from 'react';
import Link from 'next/link';
import {saveReminderChoice} from '@/app/dashboard/settings/reminder-choice';

export default function ReminderChoice({owner,account,name}) {
  const [pending,setPending]=useState(false);
  const [result,setResult]=useState('');
  const [error,setError]=useState('');
  async function choose(choice) {
    if(pending)return;
    setPending(true);setError('');
    try {
      const zone=Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC';
      const saved=await saveReminderChoice({choice,owner,account,zone});
      if(!saved?.ok)setError(saved?.error||'Couldn’t save. Please try again.');
      else setResult(choice);
    } catch {setError('Couldn’t confirm your choice. Check your reminder settings.');}
    finally {setPending(false);}
  }
  if(result)return <p role="status" className="my-4 text-sm text-cyan-100">
    {result==='later'?'Email reminders left off.':'All six email reminders enabled.'}{' '}
    <Link href="/dashboard/settings?tab=profile#journal-tips" className="underline">Manage reminders</Link>
  </p>;
  return <aside aria-label="Optional email reminders" className="my-5 rounded-2xl border border-cyan-200/20 bg-cyan-200/[0.04] p-5 text-sm leading-6 sm:p-6">
    <div className="flex flex-wrap items-center gap-2 font-mono text-xs uppercase tracking-wider text-cyan-200">
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6"/></svg>
      Optional email reminders
    </div>
    <h2 className="mt-2 font-display text-xl font-semibold text-white">Build a consistent trading journal</h2>
    <p className="mt-2 max-w-2xl break-words text-slate-200">Get six types of short exercises for <strong>{name}</strong> based on your visits and saved entries. Up to two emails a week, in your local morning. Unsubscribe anytime.</p>
    <details className="mt-2 max-w-2xl text-slate-300">
      <summary className="cursor-pointer text-cyan-200">What are the six reminders?</summary>
      <ol className="my-2 list-decimal space-y-1 pl-5">
        <li>Getting started if you haven’t logged a trade after two days</li>
        <li>A missing note on your first entry</li>
        <li>A review exercise after five recent entries</li>
        <li>A first-week reflection if you haven’t started</li>
        <li>An unfinished note after three days away</li>
        <li>A reflection after seven days away</li>
      </ol>
      <p>We use your last visit and up to five recent manual entry IDs. Notes and results stay private. Reminders stop after 14 days away.</p>
    </details>
    <div className="mt-4 flex flex-wrap gap-3">
      <button type="button" disabled={pending} onClick={()=>choose('all-six-v1')} className="rounded-xl bg-cyan-200 px-4 py-2.5 font-semibold text-slate-950 hover:bg-cyan-100 disabled:opacity-60">Enable all 6 email reminders</button>
      <button type="button" disabled={pending} onClick={()=>choose('later')} className="rounded-xl border border-white/20 px-4 py-2.5 text-white hover:border-white/50 disabled:opacity-60">Maybe later</button>
    </div>
    <p className="mt-3 text-xs leading-5 text-slate-300">Your in-app reminders and newsletter choice stay separate. <Link className="underline" href="/dashboard/settings?tab=profile#journal-tips">Choose individual reminders</Link></p>
    <div role="status" className="mt-1 text-cyan-100">{pending?'Saving…':error}</div>
  </aside>;
}
