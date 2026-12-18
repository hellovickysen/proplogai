'use client';

import { useEffect,useState } from 'react';
import { journalTipSettings } from '@/app/dashboard/settings/journal-tips';
import {saveReminderChoice} from '@/app/dashboard/settings/reminder-choice';

const options=[
  ['start','First entry · If I haven’t started after two days'],
  ['note','First note · If my first entry is missing a note after a day'],
  ['coach','Five-entry review · When I have enough recent entries for a short review'],
  ['help','First week · If I still have no entries after a week away'],
  ['resume','Unfinished note · After three days away'],
  ['return','Reflection after a break · After seven days with three-day reminders, otherwise nine']
];

export default function JournalTips() {
  const [pref,setPref]=useState(null);
  const [frequent,setFrequent]=useState(false);
  const [kinds,setKinds]=useState([]);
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
      const result=await journalTipSettings({action,account:pref.account,frequent,zone,kinds});
      if (!result || result.error) return setStatus(result?.error || 'Unable to save.');
      setKinds([]);
      setPref(action==='disable'?{...pref,enabled:false,paused:false,changed:false,kinds:[]}:result);
      setStatus(action==='disable'?'Email reminders are off.':'Preferences saved.');
    } catch {setStatus('Please try again.');}
    finally {setBusy(false);}
  }
  async function toggleInApp() {
    setBusy(true);
    try{
      const result=await saveReminderChoice({owner:pref.owner,choice:pref.inApp?'app-off':'app-on'});
      if(!result.ok)return setStatus(result.error);
      setPref({...pref,inApp:!pref.inApp});
      setStatus(pref.inApp?'In-app reminders are off.':'In-app reminders are on.');
    }catch{setStatus('Unable to save the in-app preference. Please retry.');}
    finally{setBusy(false);}
  }
  const button='rounded-lg border border-white/20 px-3 py-2 disabled:opacity-50';
  return <fieldset id="journal-tips" disabled={busy} className="mt-5 border-t border-white/10 pt-4 text-sm">
    <legend className="font-semibold">{pref.reminders?'Personal journal reminders':'Personal journal tips'}</legend>
    {typeof pref.inApp==='boolean' && <div className="my-3 flex items-center justify-between gap-4 rounded-xl bg-white/5 p-3">
      <div><p className="font-medium">In-app reminders</p><p className="mt-1 text-xs text-white/70">Show journal prompts on the dashboard. This won’t change email delivery.</p></div>
      <button type="button" role="switch" aria-label="In-app reminders" aria-checked={pref.inApp}
        onClick={toggleInApp} className={button+(pref.inApp?' bg-cyan-200 text-slate-950':'')}>{pref.inApp?'On':'Off'}</button>
    </div>}
    <h3 className="mt-4 font-medium">Email reminders</h3>
    <p className="my-2 text-white/65">{pref.changed?'Paused after a preference, account or address change. Turn off and re-enable for your current account.':
      pref.paused?'Paused for 30 days. Turn off to stop permanently.':!pref.account?'Choose a single trading account to enable tips.':
      <>Occasional reminders for {pref.name} based on dashboard visits and saved entries. Up to two a week, in the morning ({zone}). We use your last visit and up to five recent manually logged trade IDs. Private notes and results stay in your account.</>}</p>
    {pref.reminders && pref.account && !pref.changed && <div className="mb-4 space-y-2">
      <p>{pref.enabled?'Your selected email exercises':'Choose which exercises to receive by email. Your newsletter subscription stays separate.'}</p>
      {options.filter(([id])=>!pref.enabled||pref.kinds?.includes(id)).map(([id,label])=>pref.enabled?
        <p key={id} className="text-white/75">✓ {label}</p>:
        <label key={id} className="flex cursor-pointer items-start gap-2">
          <input className="mt-1 shrink-0 accent-cyan-300" type="checkbox" checked={kinds.includes(id)}
            onChange={e=>setKinds(e.target.checked?[...kinds,id]:kinds.filter(k=>k!==id))}/>{label}
        </label>)}
      <p className="text-xs text-white/65">Exercises are included in the email. Reminders stop after 14 days away. Turn off and re-enable to change your selection.</p>
    </div>}
    {!pref.reminders && !pref.enabled && pref.account && <label className="mb-3 flex items-center gap-2"><input type="checkbox" checked={frequent}
      onChange={e=>setFrequent(e.target.checked)}/>I journal several times a week. Remind me after three days away.</label>}
    <div className="flex flex-wrap gap-2">
      <button className={button} type="button" disabled={!pref.enabled&&(!pref.account||(pref.reminders&&!kinds.length))} onClick={()=>save(pref.enabled?'disable':pref.reminders?'request-reminders':'enable')}>
        {pref.reminders?(pref.enabled?'Turn off reminders':'Email me the selected exercises'):(pref.enabled?'Turn off journal tips':'Email me personal journal tips')}</button>
      {pref.enabled&&!pref.paused&&!pref.changed&&<button type="button" className={button} onClick={()=>save('pause')}>Pause for 30 days</button>}
    </div><div role="status" className="mt-1">{status}</div>
  </fieldset>;
}
