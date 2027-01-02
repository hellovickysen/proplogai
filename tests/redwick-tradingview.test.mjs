import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DAY,HOUR,transition} from '../lib/redwick/access.mjs';
import {classify} from '../lib/redwick/payments.mjs';
import {subscriptions} from '../app/redwick/subscriptions.mjs';
import {accessPeriod,profileUrl,syncAccess} from '../lib/redwick/tradingview.mjs';
import {tradingViewClient,runTradingViewJob} from '../lib/redwick/tradingview-server.mjs';

const now=Math.floor(Date.now()/1000)*1000;
const env={VERCEL_ENV:'production',REDWICK_ACCESS_ENABLED:'true',REDWICK_TV_ACCESS_ENABLED:'true',REDWICK_TV_API_KEY:'test-only'};
const order={stage:'ready',username:'Demo_30',email:'demo@example.test',plan:'trial',id:'pay_test12345',
  verifiedSource:true,verified:now-HOUR,paidAt:now-2*HOUR,mail:[],history:[]};
const grant={action:'grant',start:now,otherAccess:false,username:order.username,paymentId:order.id};
const active={...order,stage:'active',started:now,ends:now+10*DAY};
const mock=(end=null)=>{
  let state=end===null?null:{end};
  const log=[];
  return {log,read:async()=>state,set:async(name,until)=>{log.push(['set',name,until]);state={end:until};},
    remove:async name=>{log.push(['remove',name]);state=null;}};
};
test('Trial dates use activation and preserve extensions. Profile links reject unsafe input',()=>{
  assert.equal(accessPeriod(order,now).end,now+10*DAY);
  assert.equal(accessPeriod({...active,ends:now+14*DAY},now).end,now+14*DAY);
  assert.equal(accessPeriod(order,null),null);
  assert.equal(profileUrl('test/@x'),null);
  assert.equal(profileUrl('Demo_30'),'https://www.tradingview.com/u/Demo_30/');
});
test('Calendar fallbacks correctly clamp IST leap years and month boundaries',()=>{
  const local=date=>Date.parse(date+'T00:10:00+05:30');
  for(const [plan,start,end] of [['monthly','2028-01-31','2028-02-29'],['monthly','2027-12-31','2028-01-31'],['yearly','2028-02-29','2029-02-28']]){
    assert.deepEqual(accessPeriod({plan,paidAt:local(start),nextCharge:now}),{source:'estimate',end:local(end)});
  }
});
test('Subscription end is from the captured billing period, never the charge date',()=>{
  const event={event:'subscription.charged',created_at:now/1000,payload:{
    payment:{entity:{id:order.id,status:'captured',captured:true,currency:'INR',amount:subscriptions.monthly.amount,email:order.email}},
    subscription:{entity:{id:'sub_Demo33',plan_id:subscriptions.monthly.planId,quantity:1,total_count:subscriptions.monthly.cycles,
      paid_count:1,current_end:(now+30*DAY)/1000,charge_at:(now+29*DAY)/1000,
      notes:{product:'RedWick Gold Pulse',billing:'monthly',tradingview_username:order.username}}}}};
  const {order:record}=classify(event,env,now);
  assert.deepEqual(accessPeriod(record),{end:now+30*DAY,source:'billing'});
  assert.throws(()=>transition({...order,plan:'monthly',periodEnd:now},{...grant,action:'activate',confirmed:true},'test',now));
});
test('Automation stays disconnected without every server flag and key',async()=>{
  for(const change of [{REDWICK_ACCESS_ENABLED:'false'},{REDWICK_TV_ACCESS_ENABLED:undefined},{REDWICK_TV_API_KEY:''},{VERCEL_ENV:'preview'}]){
    assert.deepEqual(await runTradingViewJob(order,grant,{...env,...change},()=>assert.fail()),{status:'disabled'});
  }
});
test('Confirmed access queues one guide and repeating the same intent leaves the grant unchanged',async()=>{
  const client=mock();
  for(let i=0;i<2;i++){
    const result=await syncAccess(client,order,grant,now);
    assert.equal(result.status,'granted');
    assert.equal(result.doc.ends,active.ends);
    assert.deepEqual(result.doc.mail.map(m=>m.kind),['active','check','ending']);
  }
  assert.deepEqual(client.log,[['set',order.username,active.ends]]);
  assert.equal(order.stage,'ready');
});
test('Missing evidence, unexpected access and failed readback never queue a guide',async()=>{
  const client=mock();
  for(const changes of [{verifiedSource:false},{stage:'held'},{stage:'verify'},{reason:'refund'},{plan:'monthly'},{username:'wrong'}]){
    assert.equal((await syncAccess(client,{...order,...changes},grant,now)).status,'review');
  }
  for(const job of [{otherAccess:true},{otherAccess:undefined},{paymentId:'other'},{start:now-DAY}]){
    assert.equal((await syncAccess(client,order,{...grant,...job},now)).status,'review');
  }
  assert.deepEqual(client.log,[]);
  for(const api of [mock(now+30*DAY),{read:async()=>({end:null})},{read:async()=>null,set:async()=>{}}]){
    assert.equal((await syncAccess(api,order,grant,now)).status,'review');
  }
});
test('Extension and refund protect replacement access and support retries',async()=>{
  const paid={...active,plan:'monthly',ends:null,subscription:'sub_123456',periodEnd:now+3*DAY};
  const renewal={...grant,action:'renew',captured:true,subscription:'sub_123456',periodEnd:now+34*DAY};
  const refund={...grant,action:'revoke',refundConfirmed:true};
  const client=mock(paid.periodEnd);
  for(const job of [{...renewal,captured:false},{...renewal,subscription:'other'},{...refund,refundConfirmed:false}]){
    assert.equal((await syncAccess(client,paid,job,now)).status,'review');
  }
  for(let i=0;i<2;i++)assert.equal((await syncAccess(client,paid,renewal,now)).status,'extended');
  assert.equal((await syncAccess(client,paid,refund,now)).status,'review');
  const latest={...paid,periodEnd:renewal.periodEnd};
  assert.equal((await syncAccess(client,latest,{...refund,otherAccess:true},now)).status,'review');
  for(let i=0;i<2;i++)assert.equal((await syncAccess(client,latest,refund,now)).status,'removed');
  assert.deepEqual(client.log,[['set',order.username,renewal.periodEnd],['remove',order.username]]);
});
test('Adapter uses only official script endpoint, finite UTC expiry, and verified matching readback',async()=>{
  const calls=[];
  const responses=[Response.json({code:'access_not_found'},{status:404}),new Response(null,{status:201}),
    Response.json({username:'demo_30',expires_at:new Date(active.ends).toISOString()}),new Response(null,{status:204})];
  const client=tradingViewClient(env,async(url,options)=>{calls.push({url,...options});return responses.shift();});
  assert.equal((await syncAccess(client,order,grant,now)).status,'granted');
  await client.remove(order.username);
  assert.deepEqual(calls.map(c=>c.method),['GET','POST','GET','DELETE']);
  for(const c of calls){
    assert.equal(c.url,'https://www.tradingview.com/api/public/v1/pine/scripts/0KEEUi0k/access/Demo_30/');
    assert.equal(c.headers['X-Api-Key'],'test-only');assert.equal(c.redirect,'error');
  }
  assert.deepEqual(JSON.parse(calls[1].body),{expires_at:new Date(active.ends).toISOString()});
  await assert.rejects(client.read('../other'),/invalid_username/);
  await assert.rejects(client.set(order.username,null),/invalid_end/);
});
test('Failures stay distinct from absent grants and do not expose response bodies or credentials',async()=>{
  for(const [status,code] of [[404,'user_not_found'],[403,'plan_required'],[401,'expired_key'],[429,'rate_limit'],[429,'daily_limit_reached'],[503,'private text']]){
    const client=tradingViewClient(env,async()=>Response.json({code,detail:'private text'},{status,headers:{'Retry-After':'34'}}));
    await assert.rejects(client.read(order.username),e=>e.message===(status===503?'provider_error':code)&&(code!=='rate_limit'||e.retryAfter===34));
  }
  await assert.rejects(tradingViewClient(env,async()=>{throw Error('test-only');}).read(order.username),/^Error: transport_unknown$/);
  await assert.rejects(tradingViewClient(env,async()=>Response.json({username:'other',expires_at:null})).read(order.username),/unexpected_response/);
});
test('A subscription grant uses the billing end and never converts a calendar estimate into live access',async()=>{
  const client=mock();
  const paid={...order,plan:'yearly',subscription:'sub_example1'};
  assert.equal((await syncAccess(client,paid,grant,now)).status,'review');
  const result=await syncAccess(client,{...paid,periodEnd:now+365*DAY},grant,now);
  assert.equal(result.status,'granted');
  assert.equal(result.doc.ends,null);
  assert.deepEqual(client.log,[['set',order.username,now+365*DAY]]);
  assert.equal(result.doc.mail.some(m=>m.kind==='ending'),false);
});
test('Removal requires an exact period and confirmed absence on a second read',async()=>{
  const job={...grant,action:'revoke',refundConfirmed:true};
  const client=mock(active.ends);
  for(const changes of [{stage:'held'},{stage:'converted'},{ends:null},{ends:active.ends+DAY}]){
    assert.equal((await syncAccess(client,{...active,...changes},job,now)).status,'review');
  }
  assert.equal(client.log.length,0);
  const unchanged={...client,remove:async()=>{}};
  assert.equal((await syncAccess(unchanged,active,job,now)).status,'review');
});
