'use client';
import {useState,useEffect} from 'react';
import {topics} from '@/lib/marketing.mjs';
import {marketingSettings} from '@/app/dashboard/settings/marketing';

export default function MarketingPreferences() {
  const [pref,setPref] = useState(null);
  const [status,setStatus] = useState('');
  useEffect(()=>{ marketingSettings().then(setPref).catch(()=>setStatus('Email preferences unavailable.')); },[]);
  if (!pref) return <p role="status">{status}</p>;
  if (pref.blocked) return <p className="mt-4 text-sm">Marketing emails are suppressed for this address.</p>;
  async function save(selection,allMarketing=false) {
    setStatus('Saving…');
    const result = await marketingSettings(selection,allMarketing).catch(()=>null);
    if (result) setPref(result);
    if (allMarketing) window.dispatchEvent(new Event('journal-tips-refresh'));
    setStatus(result ? 'Preferences saved.' : 'Could not save. Please retry.');
  }
  return <fieldset disabled={status==='Saving…'} className="mt-5 border-t border-white/10 pt-4 text-sm">
    <legend className="font-semibold">Newsletters and marketing</legend>
    <p className="mb-3 text-white/60">Choose the emails you want. Billing notices and personal journal reviews are separate.</p>
    {Object.entries(topics).map(([key,label])=><label key={key} className="flex items-center gap-3 py-1.5">
      <input type="checkbox" checked={pref.topics.includes(key)} onChange={e=>{
        setStatus(''); setPref({topics:e.target.checked ? [...pref.topics,key] : pref.topics.filter(t=>t!==key)});
      }}/>{label}</label>)}
    <div className="mt-4 flex flex-wrap gap-4">
      <button type="button" className="rounded-lg bg-cyan-200 px-3 py-2 font-semibold text-slate-950" onClick={()=>save(pref.topics)}>Save preferences</button>
      <button type="button" className="underline" onClick={()=>save([],true)}>Unsubscribe from all marketing</button>
    </div><p role="status" className="mt-2">{status}</p>
  </fieldset>;
}
