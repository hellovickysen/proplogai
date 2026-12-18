import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { createHmac } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

// Run the real server actions with isolated database and transport adapters.
let db, messages, outcome;
const owner={id:'customer',email:'customer@example.test',email_confirmed_at:'verified'};
const agent={id:'agent',email:'agent@example.test'};
const fixture={
  createClient:()=>db, createAdminClient:()=>db, revalidatePath:()=>{}, notifyAdmin:()=>{},
  ADMIN_EMAIL:agent.email, TYPES:{}, PLAN_PRICE_USD:10, MAX_COMMISSION_RATE:0.3,
  NextResponse:{json:(v,opts)=>Response.json(v,opts)},
  isEmailConfigured:()=>true,sendEmail:async m=>{messages.push(m);return outcome}
};
globalThis.__serviceFixture=fixture;
const stub='data:text/javascript,'+encodeURIComponent('export const {'+Object.keys(fixture).join(',')+'}=globalThis.__serviceFixture');
const local=path=>pathToFileURL(resolve(path)).href;
registerHooks({resolve(name,ctx,next){
  if(['next/server','next/cache','@supabase/supabase-js','@/lib/supabase/server','@/lib/supabase/admin',
    '@/lib/notifications','@/lib/affiliate','./mail-transport.mjs'].includes(name))return {url:stub,shortCircuit:true};
  if(name.startsWith('@/'))return {url:local(name.slice(2)+(name.endsWith('.mjs')?'':'.js')),shortCircuit:true};
  return next(name,ctx);
}});
const support=await import('../app/dashboard/support/actions.js');
const admin=await import('../app/admin/tickets/actions.js');
const hook=await import('../app/api/razorpay/webhook/route.js');
const {deliverJob,addressHash}=await import('../lib/email-jobs.mjs');
process.env.RAZORPAY_WEBHOOK_SECRET='test-only';
process.env.EMAIL_QUEUE_ENABLED='true';

function setup({staff=false,verified=true,replyError=false}={}){
  const account={...owner,email_confirmed_at:verified?'yes':null};
  const ticket={id:'ticket-1',user_id:account.id,user_email:'stale@example.test',subject:'<img onerror=x>',description:'<script>bad</script>',category:'general_support'};
  const events=new Set(),queue=new Map(), log=[];
  messages=[];outcome={ok:true,id:'accepted'};
  db={auth:{getUser:async()=>({data:{user:staff?agent:account}}),admin:{getUserById:async id=>({data:{user:id===account.id?account:null}})}},
    from(table){
      let op='',filters={};
      const result=()=>{
        if(table==='ticket_replies')return replyError?{error:true}:{data:[{sender_role:'admin',message:'<unsafe>'}]};
        if(table==='support_tickets'&&op==='delete')log.push('deleted');
        if(table==='support_tickets'&&!staff)assert.equal(filters.user_id,account.id);
        if(table==='email_outbox')return {data:queue.get(filters.logical_key)||null};
        return {data:table==='support_tickets'?ticket:table==='subscriptions'?{user_id:account.id,billing_cycle:'monthly'}:null};
      };
      return {
        select(){return this},eq(k,v){filters[k]=v;return this},order(){return this},update(){op='update';return this},
        delete(){op='delete';return this},single:result,maybeSingle:result,then(ok){ok(result())},
        insert(row){if(table==='razorpay_webhook_events'){if(events.has(row.event_id))return {error:{code:'23505'}};events.add(row.event_id)}return {}},
        upsert(row,opts){assert.equal(opts.ignoreDuplicates,true);const key=row.logical_key||row.refund_id;if(!queue.has(key))queue.set(key,row);return {}}
      };
    }};
  return {log,queue};
}
for(const [who,actions] of [['customer',support],['staff',admin]]){
  const staff=who==='staff';
  test(who+' transcript goes only to verified owner, escapes text and closes after acceptance',async()=>{
    const {log}=setup({staff});
    assert.ok((await actions.closeTicket('ticket-1',true)).ok);
    assert.equal(messages.length,1);assert.equal(messages[0].to,owner.email);
    assert.doesNotMatch(messages[0].html,/<unsafe>|<img onerror|<script>/);
    assert.match(messages[0].html,/&lt;unsafe&gt;/);
    assert.deepEqual(log,['deleted']);
  });
  test(who+' transcript failures preserve the ticket and the default sends nothing',async()=>{
    for(const options of [{verified:false},{replyError:true},{}]){
      const {log}=setup({staff,...options});outcome={ok:false};
      assert.ok((await actions.closeTicket('ticket-1',true)).error);assert.deepEqual(log,[]);
      if(options.replyError||options.verified===false)assert.equal(messages.length,0);
    }
    setup({staff});assert.ok((await actions.closeTicket('ticket-1')).ok);assert.equal(messages.length,0);
  });
}
async function event(type,extra={},signature) {
  const body=JSON.stringify({event:type,created_at:1700000000,payload:{subscription:{entity:{id:'sub_1'}},payment:{entity:{id:'pay_1',amount:1234,currency:'INR'}},...extra}});
  const sig=signature??createHmac('sha256',process.env.RAZORPAY_WEBHOOK_SECRET).update(body).digest('hex');
  return hook.POST(new Request('https://example.test/webhook',{method:'POST',body,headers:{'x-razorpay-signature':sig}}));
}
test('signed duplicate charge queues one currency-aware receipt and rejects bad signatures',async()=>{
  const {queue}=setup();
  assert.equal((await event('subscription.charged',{},'bad')).status,400);
  assert.equal((await event('subscription.charged',{},'0'.repeat(64))).status,400);
  assert.equal(queue.size,0);
  assert.equal((await event('subscription.charged')).status,200);
  assert.equal((await event('subscription.charged')).status,200);
  assert.equal(queue.size,1);assert.match(queue.get('receipt/pay_1').payload.html.replace(/\s/g,''),/INR12.34/);
  assert.equal(messages.length,0);
});
test('payment failure requires an identified subscription and verified owner',async()=>{
  for(const verified of [false,true]){
    const {queue}=setup({verified});
    await event('payment.failed',{subscription:null});
    assert.equal(queue.size,0);
    setup({verified});
    await event('payment.failed');
    assert.equal(messages.length,0);
    assert.equal((await db.from('email_outbox').eq('logical_key','failed/pay_1').maybeSingle()).data?.user_id,verified?owner.id:undefined);
  }
});

test('only signed processed refunds get a review, one per partial refund',async()=>{
 const {queue}=setup();
 const payload={refund:{entity:{id:'rfnd_A',status:'processed',payment_id:'pay_1',amount:350,currency:'INR'}}};
 await event('refund.created',payload);
 await event('refund.processed',payload,'0'.repeat(64));
 assert.equal(queue.size,0);
 for(const id of ['rfnd_A','rfnd_A','rfnd_B']){
   payload.refund.entity.id=id;
   assert.equal((await event('refund.processed',payload)).status,200);
 }
 assert.deepEqual([...queue.keys()],['rfnd_A','rfnd_B']);
 assert.equal(queue.get('rfnd_A').amount,350);assert.equal(messages.length,0);
});
test('refund notices use the original digest, skip changed addresses and format minor units',async()=>{
 setup();
 const job={kind:'refund',user_id:owner.id,logical_key:'refund/rfnd_A',address_hash:addressHash(owner.email),created_at:new Date().toISOString(),attempts:1,payload:{amount:350,currency:'INR'}};
 const worker={auth:db.auth,from:()=>({update(){return this},eq(){return this},select(){return this},single(){return {}}})};
 assert.equal(await deliverJob(worker,job,fixture.sendEmail),'accepted');
 assert.match(messages[0].text,/INR\s*3\.50/);
 assert.equal(messages[0].to,owner.email);
 assert.equal(await deliverJob(worker,{...job,address_hash:'changed'},fixture.sendEmail),'skipped');
 assert.equal(messages.length,1);
});
