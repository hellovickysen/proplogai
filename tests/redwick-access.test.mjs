import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile} from 'node:fs/promises';
import {manualOrder,canSendGuide,transition,task,nextRun,DAY,HOUR,businessDue} from '../lib/redwick/access.mjs';
import {classify,acceptGoldPulse} from '../lib/redwick/payments.mjs';
import {serviceMail,subjects} from '../lib/redwick/service-mail.mjs';
import {dispatch,runOrders,portalAction} from '../lib/redwick/service.mjs';
import {subscriptions} from '../app/redwick/subscriptions.mjs';

const t=Date.parse('2027-01-04T10:00:00+05:30'),username='ChartRiver';
const env={REDWICK_TRIAL_PAGE_ID:'pl_demo',REDWICK_ACCESS_ENABLED:'true',VERCEL_ENV:'production'};
const event=(plan='trial')=>{
  const sub=subscriptions[plan];
  const payment={id:'pay_demo12345',currency:'INR',captured:true,status:'captured',amount:sub?.amount||9900,
    email:'BUYER@example.test',payment_page_id:'pl_demo',notes:{tradingview_username:username}};
  const payload={payment:{entity:payment}};
  if(sub)payload.subscription={entity:{id:'sub_Demo123',plan_id:sub.planId,quantity:1,total_count:sub.cycles,paid_count:1,
    notes:{tradingview_username:username,product:'RedWick Gold Pulse',billing:plan}}};
  return {event:sub?'subscription.charged':'payment.captured',created_at:t/1000,payload};
};
const order=(ev=event())=>classify(ev,env,t).order;
const act=(o,action,now=t,extra={})=>transition(o,{action,confirmed:true,username,...extra},'Operator',now);
const active=(plan='trial')=>act(act(order(event(plan)),'verify'),'activate',t+HOUR);
const queued=o=>o.mail.filter(m=>m.state==='queued').map(m=>m.kind);
test('Only a captured matched checkout is eligible for mail',async()=>{
  for(const plan of ['trial','monthly','yearly']){
    assert.equal(order(event(plan)).plan,plan);
    assert.deepEqual(queued(order(event(plan))),[plan==='trial'?'paid':'subscription']);
    const ev=event(plan);ev.payload.payment.entity.captured=false;
    assert.equal(classify(ev,env,t),null);
  }
  const e=event('monthly');e.payload.subscription.entity.plan_id='plan_other';
  assert.equal(classify(e,env,t),null);
  const first=event('monthly');first.payload.payment.entity.captured='1';
  assert.equal(order(first).stage,'verify');
  const renewal=event('yearly');renewal.payload.subscription.entity.paid_count=2;
  assert.equal(classify(renewal,env,t),null);
  const mismatch=event('monthly');mismatch.payload.payment.entity.amount=9900;
  assert.equal(order(mismatch).reviewable,false);
  assert.throws(()=>act(order(mismatch),'verifyPayment',t,{email:'demo@example.test'}));
  assert.equal(classify({...event(),event:'subscription.authenticated'},env,t),null);
  assert.equal(classify({...event(),event:'order.paid'},env,t).id,order().id);
  assert.equal(await acceptGoldPulse(null,event(),{}),false);
  assert.equal(await acceptGoldPulse(null,event(),{...env,VERCEL_ENV:'preview'}),false);
  assert.deepEqual(await runOrders(null,env),{paused:true});
  assert.deepEqual(await runOrders(null,{...env,REDWICK_SERVICE_MAIL_ENABLED:'true'}),{paused:true});
});
test('Paid link needs an approved link ID, exact amount and matching order',()=>{
  const e=event();e.event='payment_link.paid';
  e.payload.payment.entity.order_id='order_match';
  e.payload.payment_link={entity:{id:'plink_test',currency:'INR',status:'paid',amount:9900,amount_paid:9900,order_id:'order_match'}};
  const settings={REDWICK_TRIAL_LINK_ID:'plink_test'};
  assert.equal(classify(e,settings,t).order.stage,'verify');
  assert.equal(classify(e,{},t).order.stage,'review');
  e.payload.payment_link.entity.order_id='order_different';
  assert.equal(classify(e,settings,t).order.stage,'review');
});
test('Unattributed ₹99 requires merchant review and untrusted notes are discarded',()=>{
  const o=classify(event(),{},t).order;
  assert.equal(o.email,null);assert.equal(o.username,null);assert.equal(nextRun(o),null);
  assert.throws(()=>act(o,'verifyPayment',t,{email:'x@example.test',confirmed:false}));
  const verified=act(o,'verifyPayment',t,{email:'x@example.test'});
  assert.deepEqual(queued(verified),['missing','remind']);
  assert.equal(verified.mail[1].due,t+DAY);
  assert.equal(task(verified,t+2*DAY),'Contact buyer');
  assert.throws(()=>act(verified,'correct',t,{username:'<bad>'}));
  assert.deepEqual(queued(act(verified,'correct')),['paid']);
  const e=event('yearly');e.payload.payment.entity.email=null;
  assert.equal(order(e).stage,'review');
});
test('Only an explicit, matching and verified grant starts ten days',()=>{
  const o=order();assert.throws(()=>act(o,'activate'));
  const ready=act(o,'verify');
  assert.throws(()=>act(ready,'activate',t,{username:'other'}));
  assert.throws(()=>act(ready,'activate',t,{at:t+1}));
  assert.throws(()=>act(ready,'activate',t,{confirmed:false}));
  assert.equal(task(ready,t+DAY),'Escalate');assert.equal(task(ready,t+2*DAY),'Overdue');
  assert.equal(businessDue(t+4*DAY),t+8*DAY);
  const changed=act(ready,'correct',t,{username:'NewName'});
  assert.equal(changed.stage,'verify');assert.deepEqual(queued(changed),['paid']);
  const a=active();assert.equal(a.ends,t+HOUR+10*DAY);
  assert.deepEqual(queued(a),['active','check','ending']);
  assert.match(serviceMail(a,'active','secret').text,/Amount paid/);
  assert.deepEqual(queued(active('monthly')),['active','check']);
  assert.equal(active('yearly').ends,null);
  const help=act(a,'help',t+2*HOUR,{issue:'chart'});
  assert.equal(task(help,t+2*HOUR),'Setup help');assert.deepEqual(queued(help),['active','ending','help']);
  assert.equal(act(help,'working',t+3*HOUR).issue,null);
  assert.deepEqual(queued(act(a,'working',t+2*HOUR)),['active','ending']);
});
test('Extension reschedules warning, conversion suppresses it, expiry needs confirmation',()=>{
  const a=active(),at=a.ends+4*DAY;
  const extended=act(a,'extend',a.ends-1,{at});
  assert.equal(extended.mail.at(-1).due,at-3*DAY);
  assert.equal(extended.mail.filter(m=>m.kind==='ending'&&m.state==='queued').length,1);
  assert.throws(()=>act(extended,'expire',at-1));
  assert.throws(()=>act(extended,'expire',at,{confirmed:false}));
  assert.equal(task(extended,at),'Verify expiry');
  assert.deepEqual(queued(act(extended,'expire',at)),['ended']);
  assert.equal(nextRun(act(a,'converted',a.ends-1)),null);
  assert.equal(nextRun(act(a,'hold',t+HOUR)),null);
});
test('One clear action in each service template, no sales or user data in subjects',()=>{
  for(const kind of Object.keys(subjects)){
    const msg=serviceMail({...active(),username:'<b>test</b>'},kind,'safe-token');
    assert.equal(msg.html.match(/<a /g).length,1);
    assert.doesNotMatch(msg.html,/<b>test<\/b>|Subscribe now|discount|Varun/i);
    assert.match(msg.text,/support@proplogai.com/);
    assert.doesNotMatch(msg.subject,/buyer|test|pay_|ChartRiver|safe-token/);
  }
});
function fake(doc){
  let row={doc,version:1,portal:'link'};
  return {current:()=>structuredClone(row),
    from:()=>({select:()=>({eq:()=>({maybeSingle:async()=>({data:structuredClone(row)})})})}),
    rpc:async(_,args)=>{
      if(args.prior!==row.version)return {data:false};
      row={...row,doc:structuredClone(args.entry),version:row.version+1};return {data:true};
    }};
}
test('Portal reads are private and cannot grant or end access',async()=>{
  const db=fake(active()),row=db.current();
  const result=await portalAction(db,row,{action:'read'},t+HOUR);
  assert.equal(result.email,undefined);assert.equal(result.id,undefined);assert.equal(result.portal,undefined);
  assert.deepEqual(row,db.current());
  for(const action of ['expire','activate','extend','verifyPayment','hold'])
    await assert.rejects(portalAction(db,row,{action,version:1},t+HOUR));
  await assert.rejects(portalAction(db,row,{action:'read'},t+32*DAY));
});
test('Concurrent workers send once. Transient rejection keeps a stable key',async()=>{
  const db=fake(order()),row=db.current(),keys=[];
  const send=async msg=>{keys.push(msg.idempotencyKey);return keys.length===1?{code:'provider_429',retryable:true}:{ok:true,id:'demo'};};
  await Promise.all([1,2].map(()=>dispatch(db,row,env,send,t)));
  assert.equal(keys.length,1);
  await dispatch(db,db.current(),env,send,t+HOUR);
  assert.equal(keys.length,2);assert.equal(keys[0],keys[1]);
  assert.equal(nextRun(db.current().doc),null);
  assert.equal(db.current().doc.mail[0].state,'accepted');
});
test('Suppression, ambiguous responses and abandoned sends require manual review',async()=>{
  for(const code of ['suppressed','transport_error','missing_id']){
    const db=fake(order());
    await dispatch(db,db.current(),env,async()=>({code,retryable:true}),t);
    assert.equal(task(db.current().doc,t),'Delivery issue');assert.equal(nextRun(db.current().doc),null);
  }
  const o=order();Object.assign(o.mail[0],{state:'sending',leaseUntil:t});
  const db=fake(o);
  assert.equal(await dispatch(db,db.current(),env,()=>assert.fail(),t),'review');
  assert.equal(db.current().doc.mail[0].state,'uncertain');
});
test('Apply migration twice, enforce permissions, deduplicate, lock stale writes and hold refunds and reverse conversions',async ctx=>{
  let PGlite;
  try{({PGlite}=createRequire(import.meta.url)('@electric-sql/pglite'));}catch{return ctx.skip('Install @electric-sql/pglite');}
  const db=new PGlite();
  try{
    await db.exec('create role anon; create role authenticated; create role service_role bypassrls;');
    const migration=await readFile('supabase/migrations/20270102_redwick_access.sql','utf8');
    await db.exec(migration);await db.exec(migration);
    for(const role of ['anon','authenticated']){
      await db.exec('set role '+role);
      await assert.rejects(db.query('select * from redwick_orders'));
      await assert.rejects(db.query("select redwick_record_payment('pay_sample',null)"));
    }
    await db.exec('set role service_role');
    const record=async(id,o)=>(await db.query('select redwick_record_payment($1,$2::jsonb) ok',[id,o?JSON.stringify({...o,id}):null])).rows[0].ok;
    const get=async id=>(await db.query('select * from redwick_orders where payment_id=$1',[id])).rows[0];
    const o=order();
    const review=classify(event(),{},t).order;
    assert.ok(await record('pay_latelink',review));assert.ok(await record('pay_latelink',o));
    assert.equal((await get('pay_latelink')).doc.stage,'verify');
    assert.equal(await record('pay_latelink',o),false);
    assert.ok(await record(o.id,o));assert.equal(await record(o.id,o),false);
    const save=async()=>(await db.query('select redwick_save_order($1,1,$2::jsonb,null) ok',[o.id,JSON.stringify(act(o,'verify'))])).rows[0].ok;
    assert.ok(await save());assert.equal(await save(),false);
    await record('pay_refundbefore',null);await record('pay_refundbefore',o);
    assert.equal((await get('pay_refundbefore')).doc.stage,'held');
    await record('pay_otherid',o);await record('pay_otherid',null);
    assert.equal((await get('pay_otherid')).next_due,null);
    const sub=order(event('monthly'));await record('pay_subid',sub);
    assert.equal((await get(o.id)).doc.stage,'converted');
    assert.equal((await get(o.id)).next_due,null);
    await record('pay_lateid',o);
    assert.equal((await get('pay_lateid')).doc.stage,'held');
    assert.equal(await record('pay_secondcharge',sub),false);
  }finally{await db.close();}
});

test('Existing verified buyer gets no second receipt and the guide cannot be duplicated',()=>{
  const input={id:'pay_manual123',plan:'trial',email:'buyer@example.test',username,paidAt:t-2*DAY,confirmed:true};
  assert.throws(()=>manualOrder({...input,confirmed:false},t));
  assert.throws(()=>manualOrder({...input,plan:'monthly'},t));
  assert.throws(()=>manualOrder({...input,paidAt:t+1},t));
  const o=manualOrder(input,t);
  assert.deepEqual(queued(o),[]);
  assert.equal(canSendGuide(o,t),false);
  const granted=act(o,'activate',t,{at:t-DAY});
  assert.equal(granted.ends,t+9*DAY);
  assert.equal(granted.mail.find(m=>m.kind==='ending').due,granted.ends-72*HOUR);
  assert.throws(()=>act(granted,'guide',t));
  const m=granted.mail.find(m=>m.kind==='active');
  Object.assign(m,{state:'accepted',submitted:t});
  assert.throws(()=>act(granted,'guide',t+60000));
  const resent=act(granted,'guide',t+HOUR);
  assert.equal(resent.mail.at(-1).kind,'guide');
  assert.equal(resent.ends,granted.ends);
  assert.throws(()=>act(resent,'guide',t+2*HOUR));
  assert.throws(()=>act(granted,'guide',granted.ends));
  assert.throws(()=>act(act(granted,'hold',t),'guide',t+DAY));
  assert.throws(()=>act(manualOrder({...input,paidAt:t-20*DAY},t),'activate',t,{at:t-11*DAY}));
  const latest=act(manualOrder({...input,paidAt:t-9*DAY},t),'activate',t,{at:t-8*DAY});
  assert.deepEqual(queued(latest),['active']);
});
test('Guide has the four steps, and paid subscriptions have independent confirmations',()=>{
  for(const kind of ['guide','active']){
    const message=serviceMail(active(),kind,'abc');
    assert.match(message.html,/<ol /);
    assert.match(message.text,/Invite-only scripts/);
    assert.match(message.text,/XAUUSD/);
    assert.match(message.text,/ChartRiver/);
  }
  for(const plan of ['monthly','yearly']){
    const paid=order(event(plan));
    const msg=serviceMail(paid,'subscription','abc');
    assert.match(msg.subject,new RegExp(plan));
    assert.match(msg.text,plan==='monthly'?/60 monthly/:/5 yearly/);
    assert.doesNotMatch(msg.text,/10-day trial/);
    const instant=active(plan);
    assert.deepEqual(queued(instant),['active','check']);
    assert.match(serviceMail(instant,'active','abc').subject,/Subscription confirmed/);
  }
});
test('Retired signup and campaign paths cannot trigger mail',async()=>{
  const cron=await readFile('app/api/cron/redwick/route.js','utf8');
  assert.doesNotMatch(cron,/welcomeProbe|campaign\(|deliver\(/);
  const route=await readFile('app/api/redwick/waitlist/route.js','utf8');
  assert.match(route,/status:410/);
  assert.doesNotMatch(route,/join_redwick/);
  const page=await readFile('app/admin/redwick/page.jsx','utf8');
  assert.match(page,/OrderConsole/);
  assert.doesNotMatch(page,/waitlist/i);
});

test('Release samples use only the configured test address, never a live link or real order',async()=>{
  const {accessProbe}=await import('../lib/redwick/access-probe.mjs');
  const {createHash}=await import('node:crypto');
  const to='demo@example.test',hash=createHash('sha256').update(to).digest('hex');
  const settings={...env,EMAIL_TEST_RECIPIENT:to,RESEND_API_KEY:'fake',RESEND_FROM:'a@example.test',EMAIL_LEDGER_ENABLED:'true'};
  let prior=null;
  const db={from:table=>{assert.equal(table,'email_attempts');return {select:()=>({eq:()=>({maybeSingle:async()=>({data:prior})})})};}};
  const samples=[];
  const run=(mode,kind,match=hash)=>accessProbe(db,mode,kind,match,settings,async m=>{samples.push(m);return {ok:true};},
    async()=>Response.json({last_event:'delivered',to:[to]}));
  assert.equal((await run('status','active')).test,'ready');
  assert.equal((await run('sample','active','other')).test,'wrong_inbox');
  assert.equal((await run('sample','launch')).test,'invalid');
  for(const kind of ['active','ending','ended','subscription'])assert.equal((await run('sample',kind)).test,'accepted');
  prior={provider_id:'demo'};
  assert.equal((await run('sample','active')).event,'delivered');
  assert.equal(samples.length,4);
  for(const m of samples){
    assert.equal(m.to,to);assert.match(m.subject,/^\[TEST\]/);
    assert.match(m.html,/TEST ONLY/);assert.doesNotMatch(m.html,/ href=/);
    assert.doesNotMatch(m.text,/access#sample/);
  }
});
