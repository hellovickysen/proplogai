'use client';

import { useEffect,useRef,useState } from 'react';
import { usePathname } from 'next/navigation';
import { recordJournalVisit } from '@/app/dashboard/settings/journal-tips';

export default function JournalVisit({owner,inApp,newSignup}) {
  const path=usePathname();
  const last=useRef(0);
  const [back,setBack]=useState(false);
  useEffect(()=>{
    if(!inApp){
      setBack(false);
      try{localStorage.removeItem('journal-last-visit/'+owner);}catch{}
    }
    const ping=()=>{
      if (document.visibilityState!=='visible' || Date.now()-last.current<600000) return;
      last.current=Date.now();
      if(newSignup && inApp){
        // Device-only gap detection is independent of email enrollment.
        try {
          const key='journal-last-visit/'+owner;
          const prior=Number(localStorage.getItem(key));
          if(prior>0 && last.current-prior>=3*86400000)setBack(true);
          localStorage.setItem(key,String(last.current));
        } catch {}
      }
      recordJournalVisit().then(returned=>{if (inApp && !newSignup && returned) setBack(true);})
        .catch(()=>{last.current=0;});
    };
    ping();
    document.addEventListener('visibilitychange',ping);
    window.addEventListener('focus',ping);
    window.addEventListener('pointerdown',ping);
    window.addEventListener('keydown',ping);
    return ()=>{
      document.removeEventListener('visibilitychange',ping);
      window.removeEventListener('focus',ping);
      window.removeEventListener('pointerdown',ping);
      window.removeEventListener('keydown',ping);
    };
  },[path,inApp,newSignup,owner]);
  if (!inApp || !back || path!=='/dashboard') return null;
  return <aside className="mx-5 mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-cyan-300/20 bg-cyan-300/5 p-4 text-sm">
    <span>Welcome back. There’s no backlog to clear. Start with one decision you remember.</span>
    <button type="button" className="ml-auto px-2 py-1 text-cyan-200" onClick={()=>setBack(false)}>Dismiss</button>
  </aside>;
}
