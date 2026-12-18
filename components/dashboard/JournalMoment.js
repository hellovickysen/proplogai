'use client';

import { useState,useEffect } from 'react';
import Link from 'next/link';

export default function JournalMoment({moment,owner,showSettings=true}) {
  const [hidden,setHidden]=useState(true);
  const key='journal-moment/'+owner+'/'+moment.kind;
  useEffect(()=>{
    try {setHidden(localStorage.getItem(key)==='seen');} catch {setHidden(false);}
  },[key]);
  if (hidden) return null;
  function dismiss() {
    setHidden(true);
    try {localStorage.setItem(key,'seen');} catch {}
  }
  return <aside className="my-4 rounded-2xl border border-violet-300/20 bg-violet-300/5 p-5 text-sm leading-6">
    <button type="button" className="float-right px-2 text-white/70 hover:text-white" onClick={dismiss}>Dismiss</button>
    <h2 className="mb-2 font-semibold text-violet-200">{{
      first:'One past trade is enough',month:'A note from your first week',note:'A message for your future self',
      missing:'What prompted your entry?',review:'Review five recent decisions',help:'Start with a single detail'
    }[moment.kind]}</h2>
    {moment.kind==='help'&&<><p>Choose a closed trade and finish one sentence. “I entered when I saw…”</p>
      <Link className="text-cyan-200 underline" href="/dashboard/trades/new">Start my first entry</Link></>}
    {moment.kind==='missing'&&<><p>Write down the cue you noticed just before you made the decision.</p>
      <Link className="text-cyan-200 underline" href={'/dashboard/trades/'+moment.id}>Add a note</Link></>}
    {moment.kind==='review'&&<><p>Which choice did you repeat? Pick one detail to record next time.</p>
      <Link className="text-cyan-200 underline" href="/dashboard/trades">Review my entries</Link></>}
    {moment.kind==='first'&&<><p>Choose one trade you’ve already closed. What were you waiting for before you entered?</p>
      <Link className="text-cyan-200 underline" href="/dashboard/trades/new">Log a past trade</Link></>}
    {moment.kind==='note'&&<><p>Your first note is saved. What would you want to remember a week from now? Try finishing “Next time, I’ll check…”</p>
      <Link className="text-cyan-200 underline" href={'/dashboard/trades/'+moment.id}>View my entry</Link></>}
    {moment.kind==='month'&&<details><summary className="cursor-pointer text-cyan-200">Compare two of my private entries</summary>
      <div className="my-3 grid gap-3 sm:grid-cols-2">{[moment.first,moment.latest].map((n,i)=>
        <div key={n.id} className="min-w-0 rounded-lg bg-black/20 p-3">
          <Link className="text-cyan-200 underline" href={'/dashboard/trades/'+n.id}>{i?'Recent note':'First week'}</Link>
          <p className="mt-2 whitespace-pre-wrap break-words">{n.note}</p></div>)}</div>
      <p>What do you notice sooner now than you did in your first week?</p></details>}
    {showSettings&&<Link className="mt-2 block text-white/70 underline" href="/dashboard/settings?tab=profile#journal-tips">Manage journal reminders</Link>}
  </aside>;
}
