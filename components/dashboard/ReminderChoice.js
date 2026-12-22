'use client';

import {useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import {saveReminderChoice} from '@/app/dashboard/settings/reminder-choice';
import styles from './ReminderChoice.module.css';

const exercises=[
  ['start','First entry','If your journal is still empty after two days'],
  ['note','First note','If your first trade is missing a note'],
  ['coach','Five-entry review','After five recent journal entries'],
  ['help','First week','If you’ve been away a week without an entry'],
  ['resume','Unfinished note','After three days away with a note to finish'],
  ['return','After a break','After seven days away']
];
const settings='/dashboard/settings?tab=profile#journal-tips';

export default function ReminderChoice({owner,account,name,followup=false,alreadyShown=false}) {
  // A refresh may update props while this tab is claiming the invitation.
  // Only a fresh mount after a prior impression should suppress it.
  const skipClaim=useRef(alreadyShown);
  const [selected,setSelected]=useState(()=>exercises.map(([id])=>id));
  const [pending,setPending]=useState(false);
  const [result,setResult]=useState('');
  const [error,setError]=useState('');
  const [nonce,setNonce]=useState(null);
  const request=useRef(null);
  const count=selected.length;
  const label=count===6?'Enable all 6 reminders':count===1?'Enable 1 reminder':count?'Enable '+count+' reminders':'Select a reminder';

  useEffect(()=>{
    if(!followup||skipClaim.current)return;
    let active=true;
    function claim(){
      if(document.visibilityState!=='visible')return;
      request.current??=saveReminderChoice({owner,account,choice:'show',zone:Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC'});
      request.current.then(r=>{if(active&&r?.ok)setNonce(r.nonce)}).catch(()=>{});
    }
    claim();
    document.addEventListener('visibilitychange',claim);
    return ()=>{active=false;document.removeEventListener('visibilitychange',claim)};
  },[owner,account,followup]);

  async function choose(choice) {
    if(pending || (choice==='enable'&&!count))return;
    setPending(true);setError('');
    try {
      const zone=Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC';
      const saved=await saveReminderChoice({choice,owner,account,zone,kinds:selected,nonce});
      if(!saved?.ok)setError(saved?.error||'Couldn’t save. Please try again.');
      else setResult(choice);
    } catch {setError('Couldn’t confirm your choice. Check your reminder settings.');}
    finally {setPending(false);}
  }

  if(followup&&!nonce)return null;
  if(result)return <p className={styles.saved} role="status">
    {result==='enable'?(count===1?'1 email reminder enabled.':count+' email reminders enabled.'):
      result==='later'?'Email reminders are off. We’ll ask once more after your first trade.':'Email reminders are off. We won’t ask again.'}
    {' '}<Link href={settings}>Manage reminders</Link>
  </p>;

  return <aside aria-label="Optional email reminders" className={styles.panel}>
    <div className={styles.meta}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="4"/><path d="m3 6 9 7 9-7"/></svg>
      Email reminders <span>·</span> <span className={styles.account}>{name}</span>
    </div>
    <h2>{followup?'Your first trade is saved. Want a reminder to review it?':'Build a habit of reviewing your trades'}</h2>
    <p>{followup?'Get a short exercise when it fits your journal. We’ll skip steps you’ve already completed.':
      'Choose when you’d like a short journal exercise by email. You can change your choices anytime.'}</p>
    <fieldset disabled={pending}>
      <legend>{count} of 6 selected</legend>
      <div className={styles.grid}>
        {exercises.map(([id,title,detail])=>
          <label key={id}>
            <input type="checkbox" checked={selected.includes(id)} onChange={e=>setSelected(e.target.checked?[...selected,id]:selected.filter(k=>k!==id))}/>
            <span><strong>{title}</strong>
              {followup && ['start','help'].includes(id) ? 'Already started · No email needed'
                : id==='return'&&!selected.includes('resume')?'After nine days away':detail}
            </span>
          </label>)}
      </div>
    </fieldset>
    <div className={styles.actions}>
      <button type="button" disabled={pending||!count} onClick={()=>choose('enable')}>{pending?'Saving…':label}</button>
      <button type="button" disabled={pending} onClick={()=>choose(followup?'dismiss':'later')}>{followup?'No thanks':'Maybe later'}</button>
    </div>
    <p className={styles.fine}>Up to two emails a week, in your local morning. Unsubscribe anytime. Your newsletter and in-app settings stay separate.</p>
    <details><summary>How reminders work</summary>
      We use your last visit and up to five recent manual entry IDs. Your notes and results stay private. Reminders stop after 14 days away.
    </details>
    {error&&<p role="alert">{error} <Link href={settings}>Manage reminders</Link></p>}
  </aside>;
}
