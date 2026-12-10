'use client';
import {useState,useEffect} from 'react';
import {trialReminder} from '@/app/dashboard/settings/trial-reminder';

export default function TrialReminder() {
  const [pref,setPref]=useState(null);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  useEffect(()=>{trialReminder().then(setPref).catch(()=>setError('Trial reminder unavailable.'));},[]);
  if (!pref) return error ? <p role="status">{error}</p> : null;
  async function toggle() {
    setBusy(true);setError('');
    try { setPref(await trialReminder(!pref.enabled)); }
    catch { setError('Could not change the reminder. Refresh to check its status.'); }
    finally {setBusy(false);}
  }
  return <div className="mt-4 border-t border-white/10 pt-4 text-sm">
    <h3 className="font-semibold">Free trial reminder</h3>
    <p className="my-2 text-white/65">{pref.paused ? 'Your email changed. Cancel and request a new reminder.' :
      'Your no-card trial ends on '+new Date(pref.end).toLocaleDateString()+'. Get one reminder three days before it ends. No automatic charge.'}</p>
    <button type="button" disabled={busy} className="rounded-lg border border-white/20 px-3 py-2 disabled:opacity-50" onClick={toggle}>
      {busy?'Saving…':pref.enabled?'Cancel reminder':'Remind me by email'}</button>
    <p role="status">{error}</p>
  </div>;
}
