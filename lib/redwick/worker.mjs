import {checkout,message} from './automation.mjs';
import {sendEmail} from '../mail-transport.mjs';

export async function send(row,kind,env,request=fetch) {
  const result = await sendEmail({...message(row,kind),to:row.email,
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
