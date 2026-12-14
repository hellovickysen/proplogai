'use client';
import {createContext,useEffect,useState} from 'react';
import {consumeRegistrationIntent} from '@/lib/registration-insights.mjs';
import {requestInsights,insightsStatus} from '@/public/weekly-insights-v1.mjs';
import {createClient} from '@/lib/supabase/client';

export const InsightsEnabled=createContext(false);
export function SignupOptions({enabled,children}) {
  return <InsightsEnabled.Provider value={enabled}>{children}</InsightsEnabled.Provider>;
}

export function RegistrationInsights() {
  const [status,setStatus]=useState('');
  useEffect(()=>{
    const url=new URL(window.location.href);
    if(url.pathname!=='/dashboard'||!url.searchParams.has('insights'))return;
    const id=url.searchParams.get('insights');
    const method=consumeRegistrationIntent(id);
    url.searchParams.delete('insights');
    window.history.replaceState(window.history.state,'',url);
    if (!method) {setStatus('manual');return;}
    setStatus('pending');
    async function request() {
      const {data:{user}}=await createClient().auth.getUser();
      if(!user?.email||!user.email_confirmed_at||user.app_metadata?.provider!==method)return 'manual';
      return requestInsights(user.email);
    }
    request().then(setStatus).catch(()=>setStatus('error'));
  },[]);
  if(!status)return null;
  return <aside role="status" className="mx-auto my-3 max-w-3xl rounded-xl border border-cyan-200/25 p-4 text-sm">
    <strong>Weekly Trading Insights</strong>{' '}
    {status==='pending'?'Requesting your confirmation email…':insightsStatus[status]}
    {status!=='pending' && status!=='requested' && <a href="/newsletter" className="ml-1 underline">Subscribe separately</a>}
    <button type="button" className="ml-3 text-xs underline" onClick={()=>setStatus('')}>Dismiss</button>
  </aside>;
}
