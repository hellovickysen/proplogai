import {sendEmail,isEmailConfigured} from '../mail-transport.mjs';
import {nextRun,relevant,transition,DAY,HOUR} from './access.mjs';
import {serviceMail} from './service-mail.mjs';

export const accessEnabled=env=>env.VERCEL_ENV==='production'&&env.REDWICK_ACCESS_ENABLED==='true';
export const mailEnabled=env=>accessEnabled(env)&&env.REDWICK_SERVICE_MAIL_ENABLED==='true'&&
  env.EMAIL_LEDGER_ENABLED==='true'&&isEmailConfigured(env);
export async function readOrder(db,column,id){
  const {error,data}=await db.from('redwick_orders').select('doc,version,portal').eq(column,id).maybeSingle();
  if(error)throw Error('Order lookup failed');
  return data;
}
async function save(db,row,doc){
  const {error,data}=await db.rpc('redwick_save_order',{pid:doc.id,prior:row.version,entry:doc,due:nextRun(doc)});
  if(error)throw Error('Order update failed');
  return data===true;
}
export async function applyOrder(db,row,input,actor){
  if(!row||row.version!==input.version)throw Error('Order changed');
  const doc=transition(row.doc,input,actor);
  if(!await save(db,row,doc))throw Error('Order changed');
  const updated=await readOrder(db,'payment_id',doc.id);
  return {doc:updated.doc,version:updated.version};
}
export function portalView({doc:o,version},now=Date.now()){
  return {stage:o.stage,username:o.username,plan:o.plan,started:o.started,ends:o.ends,setup:o.setup,version,
    pastDue:Boolean(o.ends&&now>=o.ends)};
}
export async function portalAction(db,row,input,now=Date.now()){
  if(!row||now>Math.max(row.doc.started||0,row.doc.created,row.doc.guideAt||0)+30*DAY)throw Error('Link unavailable');
  if(input.action==='read')return portalView(row,now);
  if(!['correct','working','help'].includes(input.action))throw Error('Not available');
  const changes=row.doc.history.filter(h=>h.actor==='Buyer');
  if(changes.length>=8||input.action==='correct'&&changes.filter(h=>h.action==='correct').length>=2)
    throw Error('Contact support');
  return portalView(await applyOrder(db,row,input,'Buyer'),now);
}

export async function dispatch(db,row,env,send,now){
  const o=structuredClone(row.doc);
  const stale=o.mail.find(m=>m.state==='sending'&&m.leaseUntil<=now);
  if(stale){
    stale.state='uncertain';stale.reason='Check provider before contacting buyer';
    await save(db,row,o);
    return 'review';
  }
  const m=o.mail.find(m=>m.state==='queued'&&(m.retryAt||m.due)<=now);
  if(!m||o.mail.some(m=>m.state==='sending'))return 'busy';
  const skip=async reason=>{m.state='skipped';m.reason=reason;await save(db,row,o);return 'skipped';};
  if(!relevant(o,m,now))return skip('No longer applicable');
  if(m.firstAttempt&&now-m.firstAttempt>=23*HOUR){
    m.state='uncertain';m.reason='Review retry window';await save(db,row,o);return 'review';
  }
  const predecessor={remind:'missing',check:'active'}[m.kind];
  if(predecessor){
    const previous=o.mail.find(p=>p.kind===predecessor);
    if(previous?.state!=='accepted')return skip('Check prior delivery');
    if(previous.submitted+DAY>now){
      m.due=previous.submitted+DAY;await save(db,row,o);return 'deferred';
    }
  }
  m.state='sending';m.leaseUntil=now+120000;m.tries++;m.firstAttempt??=now;
  if(!await save(db,row,o))return 'busy';
  const latest=await readOrder(db,'payment_id',o.id);
  if(!latest||latest.version!==row.version+1||!relevant(latest.doc,m,now))return 'changed';
  let result;
  try{
    result=await send({...serviceMail(latest.doc,m.kind,latest.portal),to:o.email,
      idempotencyKey:'receipt/redwick/'+o.id+'/'+m.seq},env);
  }catch{result={code:'transport_error'};}
  if(result?.ok&&result.id){
    m.state='accepted';m.provider=result.id;m.submitted=now;delete m.reason;
  }else{
    m.reason=result?.code||'missing_id';
    if(['missing_id','transport_error','provider_408'].includes(m.reason))m.state='uncertain';
    else if(m.reason==='suppressed')m.state='suppressed';
    else if((result?.retryable||m.reason==='budget')&&m.tries<5&&now-m.firstAttempt<20*HOUR){
      m.state='queued';m.retryAt=now+Math.min(2*HOUR,300000*4**(m.tries-1));
    }else m.state='failed';
  }
  return await save(db,latest,o)?m.state:'changed';
}
export async function runOrders(db,env,send=sendEmail){
  if(!mailEnabled(env))return {paused:true};
  const {data,error}=await db.from('redwick_orders').select('doc,version,portal')
    .lte('next_due',new Date().toISOString()).order('next_due').limit(2);
  if(error)throw Error('Access queue unavailable');
  const counts={};
  for(const row of data){
    const state=await dispatch(db,row,env,send,Date.now());
    counts[state]=(counts[state]||0)+1;
  }
  return counts;
}
