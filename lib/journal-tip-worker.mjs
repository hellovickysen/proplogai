import { addressHash } from './email-jobs.mjs';
import { sendEmail, isEmailConfigured } from './mail-transport.mjs';
import { readAnalyticsAccountScope } from './analytics-account-scope.mjs';
import { nextTip, tipMessage } from './journal-tips.mjs';
import { journalReminder,validReminderSelection } from './journal-reminders.mjs';

export function remindersReady(env) {
  return env.VERCEL_ENV==='production' && env.JOURNAL_TIPS_ENABLED==='true' &&
    env.JOURNAL_REMINDERS_ENABLED==='true' && env.JOURNAL_TIPS_SEND_ENABLED==='false' &&
    env.JOURNAL_TIPS_AUDIENCE==='opted-in' && env.EMAIL_LEDGER_ENABLED==='true' && isEmailConfigured(env);
}

export function tipsReady(env) {
  return env.VERCEL_ENV==='production' && env.JOURNAL_TIPS_ENABLED==='true' &&
    env.JOURNAL_REMINDERS_ENABLED!=='true' && env.JOURNAL_TIPS_SEND_ENABLED==='true' && env.EMAIL_LEDGER_ENABLED==='true' &&
    (env.JOURNAL_TIPS_AUDIENCE==='opted-in' ||
      (env.JOURNAL_TIPS_AUDIENCE==='pilot' && /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(env.EMAIL_TEST_RECIPIENT?.trim() || ''))) &&
    !!env.MARKETING_POSTAL_ADDRESS?.trim() && isEmailConfigured(env);
}

// A Basic user can use the one primary account. Never guess across multiple accounts.
export async function tipAccount(db,user) {
  const scope=await readAnalyticsAccountScope(db,user);
  if (scope.error) return null;
  if (scope.activeAccountId) return {id:scope.activeAccountId,name:scope.accountName};
  const {data,error}=await db.from('accounts').select('id,name,is_primary')
    .eq('user_id',user.id).eq('is_archived',false).limit(2);
  if (error || data?.length!==1 || !data[0].is_primary) return null;
  return {id:data[0].id,name:data[0].name};
}

export async function checkTip(db,uid,accessFor,env=process.env,send=sendEmail,now=Date.now()) {
  const requested=remindersReady(env);
  if (!requested && !tipsReady(env)) return 'disabled';
  const snapshot=await db.rpc('journal_tip_snapshot',{uid});
  if (snapshot.error) throw new Error('Tip lookup failed');
  const s=snapshot.data;
  const kind=nextTip(s,now);
  if (!kind) return 'skipped';
  const preference=()=>db.from('journal_tip_preferences').select('address_hash,pause_until,reminder_kinds')
    .eq('user_id',uid).eq('account_id',s.account).eq('enabled',true).eq('revision',s.revision)
    .eq('last_seen',s.seen).maybeSingle();
  const allows=row=>row && !(Date.parse(row.pause_until)>now) && (requested
    ? validReminderSelection(row.reminder_kinds)&&row.reminder_kinds.includes(kind)
    : Array.isArray(row.reminder_kinds)&&row.reminder_kinds.length===0);
  const prior=await preference();
  if(prior.error||!allows(prior.data))return 'skipped';
  const lookup=await db.auth.admin.getUserById(uid);
  const user=lookup.data?.user;
  if (lookup.error || user?.id!==uid || !user.email_confirmed_at || !user.email || user.email===env.ADMIN_EMAIL) return 'skipped';
  if (env.JOURNAL_TIPS_AUDIENCE==='pilot' &&
      user.email.trim().toLowerCase()!==env.EMAIL_TEST_RECIPIENT.trim().toLowerCase()) return 'skipped';
  const account=await tipAccount(db,user);
  if (account?.id!==s.account) return 'skipped';
  if (kind==='coach' && !requested) {
    const access=await accessFor(db,user);
    if (!access.canUse('coach_report') || !((await access.remaining('coach_report',db,uid)).remaining>0)) return 'skipped';
  }
  const profile=await db.from('user_preferences').select('full_name,is_admin').eq('user_id',uid).maybeSingle();
  if (profile.error || profile.data?.is_admin) return 'skipped';
  const message=requested?journalReminder(kind,s.revision,profile.data?.full_name)
    :tipMessage(kind,s.revision,profile.data?.full_name,env.MARKETING_POSTAL_ADDRESS);
  const claim=await db.rpc('reserve_journal_tip',{uid,expected:s,tip:kind});
  if (claim.error) throw new Error('Unable to reserve tip');
  if (!claim.data) return 'skipped';
  const period=claim.data;
  const current=await preference();
  let state='skipped';
  if (current.error) state='review';
  else if (allows(current.data) && current.data.address_hash===addressHash(user.email)) {
    const result=await send({...message,to:user.email,idempotencyKey:'journal-tip/'+period},env);
    state=result.ok?'accepted':'review';
  }
  const saved=await db.from('journal_tip_log').update({state}).eq('user_id',uid).eq('kind',kind).eq('period',period);
  if (saved.error) throw new Error('Unable to finalize tip');
  return state;
}

export async function processTips(db,accessFor) {
  if (!tipsReady(process.env) && !remindersReady(process.env)) return [];
  const {data,error}=await db.rpc('claim_journal_tip_checks');
  if (error) return ['review'];
  const states=[];
  for (const uid of data) {
    if (states.length) await new Promise(resolve=>setTimeout(resolve,650));
    try { states.push(await checkTip(db,uid,accessFor)); }
    catch { states.push('review'); }
  }
  return states;
}
