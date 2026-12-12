'use client';

import { useEffect,useState } from 'react';
import { journalTipSettings } from '@/app/dashboard/settings/journal-tips';

export default function JournalTips() {
  const [pref,setPref]=useState(null);
  const [frequent,setFrequent]=useState(false);
  const [busy,setBusy]=useState(false);
  const [status,setStatus]=useState('');
  useEffect(()=>{
    const load=()=>journalTipSettings().then(setPref).catch(()=>setStatus('Unable to load journal tips.'));
    load();
    window.addEventListener('journal-tips-refresh',load);
    return ()=>window.removeEventListener('journal-tips-refresh',load);
  },[]);
  if (!pref || pref.error) return <span role="status">{pref?.error || status}</span>;
  const zone=pref.enabled?pref.zone:Intl.DateTimeFormat().resolvedOptions().timeZone;
  async function save(action) {
    setBusy(true);
    try {
      const result=await journalTipSettings({action,account:pref.account,frequent,zone});
      if (!result || result.error) return setStatus(result?.error || 'Unable to save.');
      setPref(action==='disable'?{...pref,enabled:false,paused:false,changed:false}:result);
      setStatus(action==='disable'?'Journal tips are off.':'Preferences saved.');
    } catch {setStatus('Please try again.');}
    finally {setBusy(false);}
  }
  const button='rounded-lg border border-white/20 px-3 py-2 disabled:opacity-50';
  return <fieldset id="journal-tips" disabled={busy} className="mt-5 border-t border-white/10 pt-4 text-sm">
    <legend className="font-semibold">Personal journal tips</legend>
    <p className="my-2 text-white/65">{pref.changed?'Paused after an account or address change. Turn off and re-enable for your current account.':
      pref.paused?'Paused for 30 days. Turn off to stop permanently.':!pref.account?'Choose a single trading account to enable tips.':
      <>Occasional reminders for {pref.name} based on dashboard visits and saved entries. Up to two a week, in the morning ({zone}). We use your last visit and up to five recent manually logged trade IDs. Private notes and results stay in your account.</>}</p>
    {!pref.enabled && pref.account && <label className="mb-3 flex items-center gap-2"><input type="checkbox" checked={frequent}
      onChange={e=>setFrequent(e.target.checked)}/>I journal several times a week. Remind me after three days away.</label>}
    <div className="flex flex-wrap gap-2">
      <button className={button} type="button" disabled={!pref.enabled&&!pref.account} onClick={()=>save(pref.enabled?'disable':'enable')}>
        {pref.enabled?'Turn off journal tips':'Email me personal journal tips'}</button>
      {pref.enabled&&!pref.paused&&!pref.changed&&<button type="button" className={button} onClick={()=>save('pause')}>Pause for 30 days</button>}
    </div><div role="status" className="mt-1">{status}</div>
  </fieldset>;
}
