import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createHash,randomUUID} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {DAY,HOUR,createOrder,transition,manualOrder} from '../lib/redwick/access.mjs';
import {adminMail,alertRelevant,alertKinds} from '../lib/redwick/admin-mail.mjs';
import {dispatchAdmin,runAdminAlerts} from '../lib/redwick/admin-worker.mjs';
import {accessProbe} from '../lib/redwick/access-probe.mjs';

const t=Date.now()-10000;
const env={VERCEL_ENV:'production',ADMIN_EMAIL:'owner@example.test',EMAIL_TEST_RECIPIENT:'owner@example.test',
  EMAIL_LEDGER_ENABLED:'true',REDWICK_ACCESS_ENABLED:'true',REDWICK_SERVICE_MAIL_ENABLED:'true',
  RESEND_API_KEY:'test',RESEND_FROM:'test@example.test'};
const buyer={email:'buyer@example.test',username:'TestChart',id:'pay_Example01',plan:'trial',amount:9900,paidAt:t,subscription:null};
const order=createOrder(buyer,t);
const act=(o,action,at=t,extra={})=>transition(o,{action,username:buyer.username,confirmed:true,...extra},'Test',at);
const granted=act(act(order,'verify'),'activate');
const iso=x=>new Date(x).toISOString();
const job=(kind,when=t)=>({id:randomUUID(),kind,state:'queued',payment_id:buyer.id,occurrence:0,attempts:0,due_at:iso(when),next_attempt:iso(when)});

test('All five admin messages have a single admin-only link and no customer information in subjects',()=>{
  assert.equal(alertKinds.length,5);
  for(const kind of alertKinds){
    const item=job(kind);
    const message=adminMail({...granted,issue:'missing',username:'<img onerror=bad>'},item);
    assert.equal(message.html.match(/ href=/g).length,1);
    assert.ok(message.text.includes('/admin/redwick?alert='+item.id));
    assert.doesNotMatch(message.html,/<img onerror|access#|mailto:/);
    assert.doesNotMatch(message.subject,/buyer|@|pay_|TestChart/);
    assert.match(message.text,/buyer@example.test/);
  }
  assert.match(adminMail(order,job('purchase')).text,/Grant access/);
  const review=adminMail({...order,stage:'review',email:null,username:null},job('purchase'));
  assert.match(review.subject,/verification/);
  assert.doesNotMatch(review.text,/Grant access|undefined|null/);
});
test('Pending notifications stop on activation, expiry, conversion or hold and late reminders do not stack',()=>{
  for(const offset of [12,24]){
    const item=job('pending'+offset,t+offset*HOUR);
    assert.equal(alertRelevant(order,item,t+offset*HOUR-1),false);
    for(const stage of ['ready','review','verify','username'])assert.equal(alertRelevant({...order,stage},item,t+offset*HOUR),true);
    for(const stage of ['converted','held','active','expired'])assert.equal(alertRelevant({...order,stage},item,t+offset*HOUR),false);
  }
  assert.equal(alertRelevant(order,job('pending12',t+12*HOUR),t+DAY),false);
  const end={...job('expiry',granted.ends),occurrence:granted.ends};
  assert.ok(alertRelevant(granted,end,granted.ends));
  assert.equal(alertRelevant({...granted,ends:granted.ends+DAY},end,granted.ends),false);
  assert.equal(alertRelevant({...granted,plan:'monthly'},end,granted.ends),false);
  assert.equal(alertRelevant(granted,job('support'),t),false);
  assert.equal(alertRelevant(act(granted,'help'),job('support'),t),true);
});
function mock(item,doc){
  let record=structuredClone(item);
  return {record:()=>record,from(table){
    if(table==='redwick_orders')return {select:()=>({eq:()=>({maybeSingle:async()=>({data:{doc}})})})};
    assert.equal(table,'redwick_admin_alerts');
    return {update(changes){
      const conditions=[];
      return {eq(k,v){conditions.push([k,v]);return this;},select(){return this;},async maybeSingle(){
        if(!conditions.every(([k,v])=>record[k]===v))return {data:null};
        record={...record,...changes};return {data:record};
      }};
    }};
  }};
}
test('Only admin is notified, with single-claim concurrency and consistent idempotency during retry',async()=>{
  const item=job('purchase'),db=mock(item,order);
  const sent=[];
  const send=async msg=>{sent.push(msg);return sent.length===1?{code:'provider_429',retryable:true}:{ok:true,id:'ok'};};
  await Promise.all([1,2].map(()=>dispatchAdmin(db,item,env,send,t)));
  assert.equal(sent.length,1);
  assert.equal(await dispatchAdmin(db,db.record(),env,send,t+1000),'busy');
  assert.equal(await dispatchAdmin(db,db.record(),env,send,t+60000),'accepted');
  assert.equal(sent[0].idempotencyKey,sent[1].idempotencyKey);
  assert.equal(sent[0].to,env.ADMIN_EMAIL);
  assert.equal(db.record().provider_id,'ok');
  assert.deepEqual(await runAdminAlerts(null,{...env,ADMIN_EMAIL:''}),{paused:true});
  assert.deepEqual(await runAdminAlerts(null,{...env,VERCEL_ENV:'preview'}),{paused:true});
});
test('No stale grant alerts, automatic replays after timeouts, or delivery to suppressed inboxes',async()=>{
  const item=job('pending24',t-DAY);
  let sends=0;
  assert.equal(await dispatchAdmin(mock(item,granted),item,env,async()=>{sends++},t),'skipped');
  const lease={...item,state:'sending'};
  assert.equal(await dispatchAdmin(mock(lease,order),lease,env,async()=>{sends++},t),'uncertain');
  assert.equal(sends,0);
  for(const [code,state] of [['transport_error','uncertain'],['suppressed','suppressed'],['missing_id','uncertain']]){
    assert.equal(await dispatchAdmin(mock(item,order),item,env,async()=>({code}),t),state);
  }
});
test('Admin samples require matching test and admin inboxes and use fictional details',async()=>{
  const db={from:()=>({select:()=>({eq:()=>({maybeSingle:async()=>({data:null})})})})};
  const hash=createHash('sha256').update(env.ADMIN_EMAIL).digest('hex');
  const messages=[];
  const send=async m=>{messages.push(m);return {ok:true};};
  for(const kind of alertKinds){
    const mismatch=await accessProbe(db,'sample',kind,hash,{...env,ADMIN_EMAIL:'else@example.test'},send);
    assert.equal(mismatch.test,'wrong_inbox');
    assert.equal((await accessProbe(db,'sample',kind,hash,env,send)).test,'accepted');
  }
  assert.equal(messages.length,5);
  assert.equal(new Set(messages.map(m=>m.idempotencyKey)).size,5);
  for(const m of messages){
    assert.equal(m.to,env.ADMIN_EMAIL);
    assert.match(m.subject,/^\[TEST\] \[RedWick\]/);
    assert.match(m.html,/TEST ONLY/);
    assert.doesNotMatch(m.html,/\?alert=|access#/);
  }
});
test('Production schema schedules events once, rolls deadlines forward, and isolates customer state',async ctx=>{
  let PGlite;
  try{({PGlite}=createRequire(import.meta.url)('@electric-sql/pglite'));}catch{return ctx.skip('Install @electric-sql/pglite');}
  const db=new PGlite();
  try{
    await db.exec('create role anon; create role authenticated; create role service_role bypassrls;');
    const migrate=async file=>db.exec(await readFile('supabase/migrations/20270102_redwick_'+file+'.sql','utf8'));
    await migrate('access');
    const record=async o=>db.query('select redwick_record_payment($1,$2::jsonb)',[o.id,JSON.stringify(o)]);
    await record({...order,id:'pay_Previous'});
    await migrate('admin_alerts');await migrate('admin_alerts');
    for(const role of ['anon','authenticated']){
      await db.exec('set role '+role);
      await assert.rejects(db.query('select * from redwick_admin_alerts'));
    }
    await db.exec('set role service_role');
    const list=async id=>(await db.query('select * from redwick_admin_alerts where payment_id=$1 order by due_at',[id])).rows;
    const alerts=async()=> (await list(buyer.id)).filter(row=>row.state==='queued');
    assert.equal((await list('pay_Previous')).length,0);
    await record(manualOrder({...buyer,id:'pay_Manual1',confirmed:true},t));
    assert.equal((await list('pay_Manual1')).length,0);
    await record(order);await record(order);
    const jobs=await alerts();
    assert.deepEqual(jobs.map(j=>j.kind),['purchase','pending12','pending24']);
    assert.equal(+jobs[1].due_at,t+12*HOUR);assert.equal(+jobs[2].due_at,t+DAY);
    await db.query("update redwick_admin_alerts set state='accepted',attempts=1,next_attempt=null where id=$1",[jobs[0].id]);
    await assert.rejects(db.query("update redwick_admin_alerts set kind='expiry'"));
    let version=1;
    const save=async o=>assert.ok((await db.query('select redwick_save_order($1,$2,$3::jsonb,null) ok',[buyer.id,version++,JSON.stringify(o)])).rows[0].ok);
    await save(act(order,'verify'));await save(granted);
    assert.deepEqual((await alerts()).map(j=>j.kind),['expiry']);
    assert.equal(+(await alerts())[0].due_at,granted.ends);
    const extended=act(granted,'extend',t,{at:granted.ends+DAY});
    await save(extended);
    assert.equal((await alerts()).length,1);
    assert.equal(+(await alerts())[0].due_at,extended.ends);
    const help=act(extended,'help',t+HOUR);
    await save(help);await save(help);
    assert.equal((await alerts()).filter(j=>j.kind==='support').length,1);
    await save(act(help,'working',t+2*HOUR));
    assert.deepEqual((await alerts()).map(j=>j.kind),['expiry']);
    await save(act(help,'working',t+3*HOUR));
    await save(act(extended,'help',t+4*HOUR));
    assert.equal((await alerts()).length,2);
    await db.query('select redwick_record_payment($1,null)',[buyer.id]);
    assert.equal((await alerts()).length,0);
    const early={...order,id:'pay_Review1',stage:'review',verifiedSource:false,reviewable:true,mail:[],email:null};
    await record(early);await record({...order,id:early.id,verifiedSource:true});
    assert.equal((await list(early.id)).length,3);
    await record({...order,id:'pay_Monthly1',plan:'monthly',amount:299900,subscription:'sub_Example'});
    assert.equal((await list(early.id)).filter(j=>j.state==='queued').length,0);
  }finally{await db.close();}
});
