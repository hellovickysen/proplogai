import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import { campaign, checkout, message } from '../lib/redwick/automation.mjs';
import { deliver, send, welcomeProbe } from '../lib/redwick/worker.mjs';
import { csv } from '../lib/redwick/csv.mjs';

const env = {VERCEL_ENV:'production',REDWICK_EMAIL_ENABLED:'true',RESEND_API_KEY:'stub',RESEND_FROM:'demo@example.invalid',
  REDWICK_SALES_OPEN:'true',REDWICK_LAUNCH_ENABLED:'true',REDWICK_INDICATOR_READY:'true',REDWICK_LAUNCH_AT:'2027-01-05T12:00:00+05:30',
  REDWICK_EARLY_PRICE_INR:'17999',REDWICK_INDICATOR_URL:'https://rzp.io/demo',RAZORPAY_KEY_ID:'rzp_live_fake',RAZORPAY_KEY_SECRET:'stub'};
const row = {email:'buyer@example.invalid',discount_code:'RW-TEST',unsubscribe_token:'demo',offer_inr:17999,checkout_url:'https://rzp.io/example',attempts:1};
const link = {reference_id:row.discount_code,amount:1799900,currency:'INR',short_url:row.checkout_url,status:'created'};
test('launch requires production, sender, gates, price and explicit time',()=>{
  const now=Date.parse('2027-01-06T00:00:00Z');
  assert.equal(campaign({},now),null);
  assert.equal(campaign({...env,VERCEL_ENV:'preview'},now),null);
  assert.equal(campaign({...env,REDWICK_LAUNCH_ENABLED:'false'},now),null);
  assert.equal(campaign(env,now-86400000),null);
  assert.equal(campaign({...env,REDWICK_SALES_OPEN:'false'},now).kind,'welcome');
  for(const key of ['REDWICK_INDICATOR_READY','RESEND_FROM','REDWICK_EARLY_PRICE_INR','REDWICK_INDICATOR_URL','REDWICK_LAUNCH_AT']) {
    assert.throws(()=>campaign({...env,[key]:''},now));
  }
  assert.equal(campaign(env,now).kind,'launch');
});
test('welcome hides pricing, launch includes the unique code, opt-out and validated payment link',()=>{
  const welcome=message(row,'welcome'), launch=message(row,'launch');
  for(const email of [welcome,launch]){
    assert.match(email.subject,/RedWick GoldPulse V1/);
    assert.match(email.html,/redwick\/logo\.png/);
    for (const body of [email.html,email.text]) {
      assert.match(body,/Past results do not guarantee future results\./);
      assert.match(body,/Varun/);
      assert.match(body,/XAUUSD/);
      assert.match(body,/403 trades in 2026 · 178 wins · 209 losses · 16 breakeven/);
      assert.match(body,/13,942\.08/);
      assert.match(body,/0 losing months in 2026/);
      assert.match(body,/11 of 11 completed months profitable\. December is ongoing\./);
      assert.match(body,/Average holding time: 56 min 13 sec/);
      assert.match(body,/Max estimated floating drawdown: 395\.82 pips/);
      assert.match(body,/https:\/\/proplogai\.com\/redwick\/RedWick-Gold-Pulse-v1-2026-Performance\.pdf/);
      assert.doesNotMatch(body,/\b(?:New York|Asian|NY)\b/i);
      assert.doesNotMatch(body,/Asian|11,814|bundle|payout|course|saas|elite|vicky|mentoring|trial|Hybrid|19,999/i);
    }
  }
  assert.match(welcome.html,/redwick#community/);
  assert.match(welcome.text,/follow RedWick across social media and join our Telegram and Discord communities/);
  assert.doesNotMatch(welcome.html,/Use the distance to the stop|including Premium|Candles only/);
  assert.doesNotMatch(welcome.html,/href="https?:\/\/(?:www\.)?(?:youtube\.com|instagram\.com|t\.me|discord\.gg|discord\.com)\//i);
  assert.match(welcome.html,/Download 2026 performance report \(PDF\)/);
  assert.match(welcome.html,/align="center" class="email" width="640"/);
  assert.match(welcome.html,/gold-candles-email\.png/);
  assert.match(welcome.html,/table-layout:fixed/);
  assert.match(welcome.html,/2\.13/);
  assert.match(welcome.text,/2\.13 profit factor/);
  assert.match(welcome.html,/53\.85%/);
  assert.match(welcome.html,/44\.17%/);
  assert.match(welcome.html,/Max EOD drawdown: 345\.92 pips/);
  assert.match(welcome.text,/1 Jan – 18 Dec 2026/);
  assert.match(welcome.html,/403 trades in 2026/);
  assert.match(welcome.html,/Profit factor · 2026/);
  assert.doesNotMatch(welcome.html,/6,610\.64|6,576\.97|52\.17%|2\.16|Dec 2025/);
  assert.doesNotMatch(welcome.html,/background-image:url/);
  assert.doesNotMatch(welcome.html,/₹|RW-TEST|rzp.io/);
  assert.match(launch.html,/₹17,999/);
  assert.match(launch.text,/RW-TEST/);
  assert.match(launch.headers['List-Unsubscribe'],/token=demo/);
  assert.throws(()=>message({...row,checkout_url:'https://rzp.io.evil.example/link'},'launch'));
});
test('provider retry uses identical key and payload, distinct campaigns use separate keys',async()=>{
  const calls=[];
  const mock=async(url,init)=>{calls.push(init);return Response.json({id:'sent'})};
  for(const kind of ['welcome','welcome','launch'])assert.equal(await send(row,kind,env,mock),'sent');
  const payload=JSON.parse(calls[0].body);
  const approved=message(row,'welcome','cid:goldpulse-hero');
  assert.equal(payload.html,approved.html);
  assert.equal(payload.text,approved.text);
  assert.equal(payload.subject,approved.subject);
  assert.deepEqual(payload.headers,approved.headers);
  assert.match(payload.html,/src="cid:goldpulse-hero"/);
  assert.deepEqual(payload.to,[row.email]);
  assert.deepEqual(payload.attachments,[{filename:'gold-candles-email.png',
    content_type:'image/png',content_id:'goldpulse-hero',
    content:(await readFile(new URL('../public/redwick/gold-candles-email.png',import.meta.url))).toString('base64')}]);
  assert.equal(calls[0].body,calls[1].body);
  assert.equal(calls[0].headers['Idempotency-Key'],calls[1].headers['Idempotency-Key']);
  assert.notEqual(calls[1].headers['Idempotency-Key'],calls[2].headers['Idempotency-Key']);
});
test('one Razorpay link per subscriber, no extra notifications, recovery verifies amount',async()=>{
  const buyer = {...row,checkout_url:null};
  assert.equal(await checkout(buyer,env,async(url,options)=>{
    const body=JSON.parse(options.body);
    assert.equal(body.description,'RedWick GoldPulse V1 — early access');
    assert.deepEqual(body.notify,{email:false,sms:false});
    assert.equal(body.amount,1799900);
    return Response.json(link);
  }),link.short_url);
  const mock=amount=>async(url,options)=>options.method==='POST'?new Response('',{status:400}):Response.json({payment_links:[{...link,amount}]});
  assert.equal(await checkout(buyer,env,mock(link.amount)),link.short_url);
  await assert.rejects(checkout(buyer,env,mock(100)));
  assert.equal(await checkout(row,env,async()=>assert.fail()),link.short_url);
});
test('delivery checks suppression before sending and backs off on provider error',async()=>{
  const writes=[];
  const stub=active=>({rpc:async()=>({data:[row]}),from(){return this},update(v){writes.push(v);return this},eq(){return this},is(){return this},select(){return this},maybeSingle:async()=>({data:active?row:null})});
  assert.equal(await deliver(stub(false),{kind:'welcome'},env,async()=>assert.fail()),'skipped');
  assert.equal(await deliver(stub(true),{kind:'welcome'},env,async()=>new Response('',{status:429})),'failed');
  assert.equal(writes.at(-1).last_error,'mail_provider_429');
  assert.ok(Date.parse(writes.at(-1).next_attempt)>Date.now());
  assert.equal(await deliver(stub(true),{kind:'launch'},env,async()=>Response.json({id:'ok'})),'accepted');
  assert.equal(writes.at(-1).launch_id,'ok');
});
test('CSV omits tokens and codes and escapes spreadsheet formulas',()=>{
  const data=csv([{...row,email:'+demo@example.invalid'}]);
  assert.match(data,/"'\+demo/);
  assert.doesNotMatch(data,/RW-TEST|unsubscribe|checkout/);
});

test('test status cannot initiate mail or expose the inbox',async()=>{
  const stub=data=>({from(){return this},select(){return this},eq(){return this},maybeSingle:async()=>({data})});
  const testEnv={...env,EMAIL_LEDGER_ENABLED:'true',EMAIL_TEST_RECIPIENT:'test@example.invalid'};
  const fail=async()=>assert.fail();
  assert.deepEqual(await welcomeProbe(stub(null),'test-status',testEnv,fail),{test:'no_test'});
  assert.deepEqual(await welcomeProbe(stub(null),'test',{...testEnv,VERCEL_ENV:'preview'},fail),{test:'unconfigured'});
  assert.deepEqual(await welcomeProbe(stub({provider_id:'abc'}),'test',testEnv,async(url,options)=>{
    assert.equal(options.method,undefined);
    return Response.json({last_event:'delivered',to:['test@example.invalid']});
  }),{test:'accepted',event:'delivered'});
});
