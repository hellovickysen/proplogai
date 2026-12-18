'use server';

import { randomUUID } from 'node:crypto';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { addressHash } from '@/lib/email-jobs.mjs';
import { journalActivity, disableTips } from '@/lib/journal-activity';
import { tipAccount } from '@/lib/journal-tip-worker.mjs';
import { validReminderSelection } from '@/lib/journal-reminders.mjs';

export async function recordJournalVisit() {
  if (process.env.JOURNAL_TIPS_ENABLED!=='true') return false;
  const {data:{user}}=await createClient().auth.getUser();
  return journalActivity(user?.id,null,false);
}

export async function journalTipSettings(change) {
  if (process.env.JOURNAL_TIPS_ENABLED!=='true') return null;
  const client=createClient();
  const {data:{user}}=await client.auth.getUser();
  const db=createAdminClient();
  if (!db || !user?.email_confirmed_at || !user.email) return null;
  const table=()=>db.from('journal_tip_preferences');
  const uid=user.id;
  const failure={error:'Could not save journal tips. Please try again.'};
  if (change?.action==='disable') {
    const saved=await table().update(disableTips()).eq('user_id',uid);
    return saved.error?failure:{enabled:false};
  }
  const account=await tipAccount(client,user);
  const hash=addressHash(user.email);
  const reminders=process.env.JOURNAL_REMINDERS_ENABLED==='true';
  if (change?.action==='enable'||change?.action==='request-reminders') {
    if (reminders ? change.action!=='request-reminders'||!validReminderSelection(change.kinds) : change.action!=='enable') return failure;
    if (!account || change.account!==account.id) return {error:'Select one trading account and reload Settings.'};
    const zone=change.zone;
    if (typeof zone!=='string'|| !/^(UTC|[A-Za-z_]+\/[A-Za-z_+0-9/-]+)$/.test(zone)) return failure;
    try { new Intl.DateTimeFormat('en-US',{timeZone:zone}); } catch { return failure; }
    const now=new Date().toISOString();
    const saved=await table().upsert({user_id:uid,enabled:true,account_id:account.id,zone,
      reminder_kinds:reminders?change.kinds:[],
      frequent:reminders?change.kinds.includes('resume'):change.frequent===true,revision:randomUUID(),address_hash:hash,changed_at:now,
      last_seen:now,last_action:null,manual_ids:[],pause_until:null,check_after:now});
    if (saved.error) return failure;
  } else if (change?.action==='pause') {
    const saved=await table().update({pause_until:new Date(Date.now()+30*86400000).toISOString()})
      .eq('user_id',uid).eq('enabled',true);
    if (saved.error) return failure;
  }
  const {data:p,error}=await table().select('enabled,zone,frequent,account_id,address_hash,pause_until,reminder_kinds')
    .eq('user_id',uid).maybeSingle();
  if (error) return {error:'Journal tip preferences are unavailable.'};
  const {data:state}=await db.rpc('journal_onboarding_state',{uid});
  return {owner:uid,inApp:state?.inApp,enabled:!!p?.enabled,zone:p?.zone,account:account?.id,name:account?.name,frequent:p?.frequent,
    reminders,kinds:p?.reminder_kinds||[],
    changed:!!p?.enabled && (p.address_hash!==hash || p.account_id!==account?.id || reminders!==validReminderSelection(p.reminder_kinds)),
    paused:Date.parse(p?.pause_until)>Date.now()};
}
