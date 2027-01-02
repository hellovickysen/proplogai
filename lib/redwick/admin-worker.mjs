import {sendEmail} from '../mail-transport.mjs';
import {HOUR,validAddress} from './access.mjs';
import {mailEnabled} from './service.mjs';
import {adminMail,alertRelevant} from './admin-mail.mjs';

export function adminAddress(env){
  const to=env.ADMIN_EMAIL?.trim().toLowerCase();
  return validAddress(to)?to:null;
}

const iso=ms=>new Date(ms).toISOString();

async function update(db,job,values){
  const {data,error}=await db.from('redwick_admin_alerts').update(values)
    .eq('id',job.id).eq('state',job.state).eq('attempts',job.attempts)
    .select('*').maybeSingle();
  if(error)throw Error('Admin alert state unavailable');
  return data;
}

export async function dispatchAdmin(db,job,env,send,now){
  const to=adminAddress(env);
  if(!mailEnabled(env)||!to)return 'paused';
  if(!(Date.parse(job.next_attempt)<=now))return 'busy';
  if(job.state==='sending'){
    // No automatic replay after an abandoned send. Check the provider log.
    const saved=await update(db,job,{state:'uncertain',next_attempt:null,reason:'Lease expired'});
    return saved?'uncertain':'busy';
  }
  if(job.state!=='queued')return 'busy';
  const claim=await update(db,job,{state:'sending',attempts:job.attempts+1,
    first_attempt:job.first_attempt||iso(now),next_attempt:iso(now+120000)});
  if(!claim)return 'busy';
  const finish=async(state,reason=null,extra={})=>{
    const saved=await update(db,claim,{state,next_attempt:null,reason,...extra});
    return saved?state:'changed';
  };
  if(now-Date.parse(claim.first_attempt)>=23*HOUR)return finish('uncertain','Retry window elapsed');
  // A grant, refund or support resolution may have happened after the initial query.
  const {data,error}=await db.from('redwick_orders').select('doc').eq('payment_id',claim.payment_id).maybeSingle();
  const retry=code=>claim.attempts>=5?finish('failed',code):finish('queued',code,{
    next_attempt:iso(now+Math.min(2*HOUR,60000*4**(claim.attempts-1)))
  });
  if(error)return retry('Order read failed');
  if(!alertRelevant(data?.doc,claim,now))return finish('skipped','Order changed or reminder superseded');
  let result;
  try{
    result=await send({...adminMail(data.doc,claim),to,idempotencyKey:'receipt/redwick/admin/'+claim.id},env);
  }catch{return finish('uncertain','Delivery unknown');}
  if(result?.ok&&result.id)return finish('accepted',null,{provider_id:result.id});
  const code=result?.code||'missing_id';
  if(code==='suppressed')return finish('suppressed',code);
  if(['transport_error','missing_id','provider_408'].includes(code))return finish('uncertain',code);
  if(result?.retryable||code==='budget')return retry(code);
  return finish('failed',code);
}

export async function runAdminAlerts(db,env,send=sendEmail){
  if(!mailEnabled(env)||!adminAddress(env))return {paused:true};
  const {data,error}=await db.from('redwick_admin_alerts').select('*')
    .in('state',['queued','sending']).lte('next_attempt',iso(Date.now()))
    .order('next_attempt').limit(2);
  if(error)throw Error('Admin alert queue unavailable');
  const counts={};
  for(const job of data){
    const state=await dispatchAdmin(db,job,env,send,Date.now());
    counts[state]=(counts[state]||0)+1;
  }
  return counts;
}
