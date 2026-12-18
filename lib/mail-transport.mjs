// Server only. Never expose provider responses or recipient addresses in errors.
import {createHash,randomUUID} from 'node:crypto';
import {createClient} from '@supabase/supabase-js';

const hash = value => createHash('sha256').update(value).digest('hex');
export async function reserveMail(db,key,to) {
  const category = key.split('/')[0];
  const key_hash = hash(key);
  const {data,error}=await db.rpc('reserve_app_mail',{k:key_hash,recipient_hash:hash(to.trim().toLowerCase()),
    category_in:['receipt','failed','cancel','refund','weekly','journal-tip','confirm','newsletter-welcome','account-welcome','coach','tool','trial','transcript','resolved','affiliate-approved'].includes(category)?category:'other'});
  if (error || data!=='ok') return {error:data==='suppressed'?'suppressed':data==='budget'?'budget':'ledger_error'};
  return {async record(result,provider_id=null) {
    try {
      const saved=await db.from('email_attempts').update({result,provider_id}).eq('key_hash',key_hash).is('provider_id',null);
      if (saved.error) throw new Error();
    } catch { console.error('[mail] status reconciliation required'); }
  }};
}
export function isEmailConfigured(env = process.env) {
  return Boolean(env.RESEND_API_KEY && (env.RESEND_FROM || env.RESEND_FROM_EMAIL));
}

export async function sendEmail({ to, subject, html, text, idempotencyKey, headers, attachments }, env = process.env, post = fetch) {
  const fail = (code, retryable = false) => {
    console.error('[mail]', code);
    return { ok: false, code, retryable, error: 'Email could not be submitted. Please try again later.' };
  };
  if (!isEmailConfigured(env)) return fail('unconfigured');
  if (!to || !subject || !html) return fail('invalid_message');
  if (env.VERCEL_ENV !== 'production' && !(env.EMAIL_TEST_RECIPIENT &&
      env.EMAIL_TEST_RECIPIENT.toLowerCase() === to.toLowerCase())) return fail('recipient_blocked');
  let reservation;
  try {
    if (env.VERCEL_ENV==='production' && env.EMAIL_LEDGER_ENABLED==='true') {
      const db=createClient(env.NEXT_PUBLIC_SUPABASE_URL,env.SUPABASE_SERVICE_ROLE_KEY,
        {auth:{autoRefreshToken:false,persistSession:false}});
      idempotencyKey ||= 'other/'+randomUUID();
      reservation=await reserveMail(db,idempotencyKey,to);
      if (reservation.error) return fail(reservation.error,reservation.error==='ledger_error');
    }
    const result = await post('https://api.resend.com/emails', {
      method: 'POST',
      signal: AbortSignal.timeout(8000),
      headers: {
        Authorization: 'Bearer ' + env.RESEND_API_KEY,
        'Content-Type': 'application/json',
        ...(idempotencyKey && { 'Idempotency-Key': idempotencyKey }),
      },
      body: JSON.stringify({ from: env.RESEND_FROM || env.RESEND_FROM_EMAIL,
        ...(env.VERCEL_ENV === 'production' && { reply_to: 'support@proplogai.com' }),
        to: [to], subject, html, text, headers, ...(attachments && { attachments }) }),
    });
    if (!result.ok) {
      await reservation?.record('provider_'+result.status);
      return fail('provider_' + result.status,[408, 429].includes(result.status) || result.status >= 500);
    }
    const { id } = await result.json();
    if (typeof id==='string' && id) await reservation?.record('accepted',id);
    return typeof id === 'string' && id ? { ok: true, id } : fail('missing_id', true);
  } catch {
    await reservation?.record?.('unknown');
    return fail('transport_error', true);
  }
}
