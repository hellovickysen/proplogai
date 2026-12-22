import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {checkout,message} from './automation.mjs';
import {sendEmail} from '../mail-transport.mjs';

export async function send(row,kind,env,request=fetch) {
  let attachments;
  if (kind==='launch') {
    const content = await readFile(join(process.cwd(),'public/redwick/gold-candles-email.png'));
    attachments = [{filename:'gold-candles-email.png',content_type:'image/png',
      content_id:'goldpulse-hero',content:content.toString('base64')}];
  }
  const result = await sendEmail({...message(row,kind,'cid:goldpulse-hero'),to:row.email,attachments,
    idempotencyKey:'newsletter-welcome/redwick/'+kind+'/'+row.discount_code},env,request);
  if (!result.ok) throw new Error('mail_'+result.code);
  return result.id;
}

async function update(db,row,values) {
  const {data,error} = await db.from('redwick_waitlist').update(values)
    .eq('email',row.email).eq('lease_id',row.lease_id).is('unsubscribed_at',null)
    .select('email').maybeSingle();
  if (error) throw new Error('save_failed');
  return Boolean(data);
}

export async function deliver(db,job,env,request=fetch) {
  const {kind,cutoff} = job;
  const {data,error} = await db.rpc('claim_redwick_mail',{kind,cutoff});
  if (error) throw new Error('claim_failed');
  const row = data?.[0];
  if (!row) return 'empty';
  try {
    if (kind==='launch') {
      row.offer_inr ??= job.amount;
      if (!await update(db,row,{offer_inr:row.offer_inr})) return 'skipped';
      row.checkout_url = await checkout(row,env,request);
    }
    // Recheck the opt-out and lease after any payment API round trip.
    if (!await update(db,row,{last_error:null,...(kind==='launch'?{checkout_url:row.checkout_url}:{})})) return 'skipped';
    const id = await send(row,kind,env,request);
    const saved = await update(db,row,{[kind+'_id']:id,[kind+'_at']:new Date().toISOString(),
      lease_id:null,last_error:null,next_attempt:new Date().toISOString()});
    return saved?'accepted':'skipped';
  } catch (err) {
    const reason = /^(mail|payment|save|invalid)_[a-z0-9_]+$/.test(err.message) ? err.message : 'network_error';
    if (reason==='mail_suppressed') {
      await update(db,row,{lease_id:null,last_error:reason,unsubscribed_at:new Date().toISOString()});
      return 'skipped';
    }
    if (reason==='mail_budget' && row.attempts===1) {
      await update(db,row,{lease_id:null,last_error:reason,attempts:0,first_attempt:null,job:null,
        next_attempt:new Date(Date.now()+3600000).toISOString()});
      return 'deferred';
    }
    await update(db,row,{lease_id:null,last_error:reason,
      next_attempt:new Date(Date.now()+60000*5*2**(row.attempts-1)).toISOString()});
    return 'failed';
  }
}

// A fixed test identity keeps the pilot separate from subscribers and checkout.
const probeCode = 'RW-WELCOME-PROBE-V1';
export const probeKey = createHash('sha256').update('newsletter-welcome/redwick/welcome/'+probeCode).digest('hex');

export async function welcomeProbe(db, mode, env, request=fetch) {
  const email = env.EMAIL_TEST_RECIPIENT?.trim().toLowerCase();
  if (!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email || '') ||
      env.VERCEL_ENV!=='production' || env.EMAIL_LEDGER_ENABLED!=='true') return {test:'unconfigured'};
  const {data,error} = await db.from('email_attempts').select('provider_id,result').eq('key_hash',probeKey).maybeSingle();
  if (error) return {test:'ledger_error'};
  if (data?.provider_id) {
    const result = await request('https://api.resend.com/emails/'+encodeURIComponent(data.provider_id), {
      headers:{Authorization:'Bearer '+env.RESEND_API_KEY},cache:'no-store',signal:AbortSignal.timeout(6000)
    });
    if (!result.ok) return {test:'accepted',status:result.status};
    const mail = await result.json();
    return {test:'accepted',event:mail.last_event};
  }
  if (data || mode!=='test') return {test:data?.result || 'no_test'};
  await send({email,discount_code:probeCode,unsubscribe_token:'00000000-0000-0000-0000-000000000000'},'welcome',env,request);
  return {test:'accepted'};
}
