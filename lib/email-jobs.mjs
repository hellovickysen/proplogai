import { mail } from './branded-mail.mjs';
import { createHash } from 'node:crypto';
import { sendEmail } from './mail-transport.mjs';
import { readAnalyticsAccountScope } from './analytics-account-scope.mjs';
import { eligibleTrial,trialDue,threeDays } from './trial-reminder.mjs';
import { buildTrialEndingEmail } from './subscription-emails.js';
import { refundMessage } from './refund-notice.mjs';
import { accountWelcome } from './account-welcome.mjs';

export const addressHash = email => createHash('sha256').update(email.trim().toLowerCase()).digest('hex');

export async function billingEmail(db, user, kind, eventId, message) {
  if (!user?.email || !eventId) throw new Error('Incomplete billing email event');
  if (!user.email_confirmed_at) return {ok:false,code:'unverified'};
  const logical_key = kind + '/' + eventId;
  if (process.env.EMAIL_QUEUE_ENABLED !== 'true') {
    return sendEmail({ ...message, to: user.email, idempotencyKey: logical_key });
  }
  const { error } = await db.from('email_outbox').upsert({
    logical_key, user_id: user.id, address_hash: addressHash(user.email), kind, payload: message,
  }, { onConflict: 'logical_key', ignoreDuplicates: true });
  if (error) throw new Error('Billing email enqueue failed');
  return { ok: true, queued: true };
}

export function inWeeklyWindow(monday, zone, now = new Date()) {
  const date = new Intl.DateTimeFormat('sv-SE', { timeZone: zone, dateStyle: 'short' }).format(now);
  const hour = Number(new Intl.DateTimeFormat('en-GB', { timeZone: zone, hour: '2-digit', hourCycle: 'h23' }).format(now));
  return date === monday && hour >= 8 && hour < 20;
}

export function weeklyMessage(total, reviewed, token) {
  if (!total || reviewed < 0 || reviewed > total) return null;
  const summary = reviewed + ' of ' + total + (total === 1 ? ' trade had' : ' trades had') + ' a journal note last week.';
  const focus = reviewed < total ? 'Pick one trade without a note and record what influenced your decision.'
    : 'Look back at your notes and choose one habit to repeat this week.';
  const link = 'https://proplogai.com/dashboard/trades';
  const unsubscribe = 'https://proplogai.com/api/email/unsubscribe/' + encodeURIComponent(token);
  return {
    ...mail({subject:'Your PropLogAI weekly review',category:'Weekly review',title:'Your week in the journal',
      preview:'See your journal coverage and choose one focus for this week.',
      blocks:[summary,{rows:[['Trades',total],['With notes',reviewed],['Without notes',total-reviewed]]},
        {title:'Next focus',copy:focus}],action:['Review trades',link],
      optout:['Unsubscribe from weekly reviews',unsubscribe]}),
    headers: { 'List-Unsubscribe': '<' + unsubscribe + '>', 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
  };
}

async function weekly(db, user, job, now) {
  const { monday, revision, counts } = job.payload;
  const { data: pref, error } = await db.from('weekly_email_preferences').select('*')
    .eq('user_id', user.id).eq('enabled', true).eq('unsubscribe_id', revision).maybeSingle();
  if (error) throw new Error('Preference read failed');
  if (!pref || !inWeeklyWindow(monday, pref.zone, now)) return null;
  const scope = await readAnalyticsAccountScope(db, user);
  if (scope.error) throw new Error('Account unavailable');
  if (!scope.activeAccountId || scope.activeAccountId !== pref.account_id) return null;
  let stats = counts;
  if (!stats) {
    const start = new Date(Date.parse(monday) - 7 * 86400000).toISOString().slice(0, 10);
    const query = fields => db.from('trades').select(fields, { count: 'exact', head: true })
      .eq('user_id', user.id).eq('account_id', pref.account_id).gte('trade_date', start).lt('trade_date', monday);
    const [all, notes] = await Promise.all([query('id'), query('id,journal_entries!inner(id)')
      .not('journal_entries.note', 'is', null).neq('journal_entries.note', '')]);
    if (all.error || notes.error || all.count == null || notes.count == null) throw new Error('Review unavailable');
    stats = [all.count, notes.count];
    const saved = await db.from('email_outbox').update({ payload: { ...job.payload, counts: stats } })
      .eq('logical_key', job.logical_key).eq('lease', job.lease).select('logical_key').single();
    if (saved.error) throw new Error('Review snapshot failed');
  }
  const check = await db.from('weekly_email_preferences').select('enabled')
    .eq('user_id', user.id).eq('unsubscribe_id', revision).maybeSingle();
  if (check.error) throw new Error('Preference unavailable');
  return check.data?.enabled ? weeklyMessage(...stats, revision) : null;
}

export function outcome(attempts, result, now = Date.now()) {
  if (result.ok) return { state: 'accepted', provider_id: result.id, error_code: null };
  const delay = [1, 5, 30, 120][attempts - 1];
  if (result.retryable && delay) return { state: 'queued', error_code: result.code,
    due_at: new Date(now + delay * 60000 + Math.floor(Math.random() * 10000)).toISOString() };
  return { state: 'failed', error_code: result.code };
}

export async function deliverJob(db, job, send = sendEmail, now = new Date()) {
  let update = { state: 'skipped', error_code: 'ineligible' };
  try {
    const start=job.kind==='trial' ? job.payload.end-threeDays : Date.parse(job.created_at);
    if (now.getTime() - start >= 23 * 3600000 || job.attempts > 5) {
      update = { state: 'failed', error_code: 'reconcile' };
    } else {
      const { data, error } = await db.auth.admin.getUserById(job.user_id);
      if (error) throw new Error('Recipient lookup failed');
      const user = data?.user;
      if (user?.email_confirmed_at && user.email && addressHash(user.email) === job.address_hash) {
        let message;
        if (job.kind==='account-welcome') {
          if (job.logical_key === 'account-welcome/' + user.id && !user.deleted_at && !user.is_anonymous &&
              !(Date.parse(user.banned_until) > now.getTime())) message=accountWelcome(user);
        } else if (job.kind==='weekly') message=await weekly(db,user,job,now);
        else if (job.kind==='trial') {
          const end=await eligibleTrial(db,user,now.getTime());
          if (trialDue(end,job,now.getTime())) message=buildTrialEndingEmail({trialEndsAt:new Date(end).toISOString()});
        } else if (job.kind==='refund') message=refundMessage(job.payload);
        else if (['receipt','failed','cancel'].includes(job.kind)) message=job.payload;
        if (message) update = outcome(job.attempts, await send({ ...message, to: user.email, idempotencyKey: job.logical_key }));
      }
    }
  } catch {
    update = outcome(job.attempts, { code: 'job_error', retryable: true });
  }
  const { error } = await db.from('email_outbox').update({ ...update, lease: null })
    .eq('logical_key', job.logical_key).eq('lease', job.lease).select('logical_key').single();
  if (error) throw new Error('Could not finalize job');
  return update.state;
}
