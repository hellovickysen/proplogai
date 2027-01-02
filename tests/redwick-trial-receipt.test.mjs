import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile} from 'node:fs/promises';
import {resolvePayment,acceptGoldPulse,classify} from '../lib/redwick/payments.mjs';
import {checkTrial,matchTrial} from '../lib/redwick/trial-source.mjs';
import {transition} from '../lib/redwick/access.mjs';
import {dispatch} from '../lib/redwick/service.mjs';
import {serviceMail} from '../lib/redwick/service-mail.mjs';

const env={VERCEL_ENV:'production',REDWICK_ACCESS_ENABLED:'true',REDWICK_TRIAL_PAGE_ID:'pl_UH5GfAZ3OZ4k5X',
  RAZORPAY_KEY_ID:'fixture',RAZORPAY_KEY_SECRET:'fixture'};
const email='buyer@example.test', username='ChartRiver';
const p={id:'pay_demo12345',order_id:'order_demo123',status:'captured',captured:true,amount:9900,
  currency:'INR',amount_refunded:0,refund_status:null,email,description:'QRv2 Payment',notes:{tradingview_username:username}};
const o={id:p.order_id,status:'paid',amount:9900,amount_paid:9900,amount_due:0,currency:'INR',receipt:null,
  notes:{email,phone:'+919000000000',tradingview_username:username}};
const event=(kind='payment.captured',payment=p)=>({event:kind,created_at:Math.floor(Date.now()/1000),
  payload:{payment:{entity:payment},...(kind==='order.paid'?{order:{entity:o}}:{})}});
const provider=(payment=p,order=o)=>async(url,options)=>{
  assert.equal(options.cache,'no-store');assert.equal(options.redirect,'error');assert.match(options.headers.Authorization,/^Basic /);
  if(url==='https://api.razorpay.com/v1/payments/'+p.id)return Response.json(payment);
  assert.equal(url,'https://api.razorpay.com/v1/orders/'+p.order_id);
  return Response.json(order);
};

test('Both signed capture event types resolve a hosted-page trial without the missing page ID',async()=>{
  for(const kind of ['order.paid','payment.captured']){
    const e=event(kind);
    assert.equal(classify(e,env).order.stage,'review');
    const {order}=await resolvePayment(e,env,provider());
    assert.equal(order.stage,'verify');assert.equal(order.source,'paired_order');
    assert.equal(order.email,email);assert.equal(order.username,username);
    assert.deepEqual(order.mail.map(m=>m.kind),['paid']);
    assert.match(serviceMail(order,'paid','sample').text,/ChartRiver/);
    assert.equal(order.started,undefined);
  }
  const sparse=event('payment.captured',{...p,email:null,notes:{}});
  assert.equal((await resolvePayment(sparse,env,provider())).order.username,username);
  assert.equal(matchTrial({...p,notes:{}},{...o,payment_page_id:env.REDWICK_TRIAL_PAGE_ID},env).source,'page');
});

test('Conflicting IDs, receipts, refund, amount, identity and other products cannot trigger a trial receipt',async()=>{
  const cases=[
    [{id:'pay_wrong123'},{}],[{order_id:'order_wrong123'},{}],[{amount_refunded:1},{}],[{invoice_id:'inv_other'},{}],
    [{status:'authorized'},{}],[{payment_page_id:'pl_other'},{}],[{subscription_id:'sub_other'},{}],
    [{notes:{product:'other',tradingview_username:username}},{}],[{email:'other@example.test'},{}],
    [{notes:{}},{}],[{}, {notes:{}}],[{}, {amount_due:1}],[{}, {amount_paid:9899}],
    [{},{receipt:'other-product'}],[{}, {currency:'USD'}],[{}, {status:'attempted'}],
    [{},{payment_page_id:'pl_wrong'}],[{},{notes:{...o.notes,product:'other'}}],
    [{},{notes:{...o.notes,tradingview_username:'Other'}}],[{},{notes:{...o.notes,phone:''}}]
  ];
  for(const [pp,oo] of cases){
    const {order}=await resolvePayment(event(),env,provider({...p,...pp},{...o,...oo}));
    assert.equal(order.stage,'review',JSON.stringify([pp,oo]));assert.deepEqual(order.mail,[]);
    assert.equal(order.username,null);assert.equal(order.email,null);
  }
  assert.equal(matchTrial(p,o,{...env,REDWICK_TRIAL_PAGE_ID:'pl_other'}).ok,false);
  const conflict=event('order.paid');conflict.payload.order.entity={...o,id:'order_other'};
  assert.equal((await resolvePayment(conflict,env,provider())).order.stage,'review');
  const invalid=await checkTrial('../bad',env,{},()=>assert.fail());
  assert.equal(invalid.ok,false);
});

test('Already matched events, unrelated purchases and refunds bypass provider reads',async()=>{
  const fail=()=>assert.fail();
  const direct=event('payment.captured',{...p,payment_page_id:env.REDWICK_TRIAL_PAGE_ID});
  assert.equal((await resolvePayment(direct,env,fail)).order.stage,'verify');
  assert.equal(await resolvePayment(event('payment.captured',{...p,amount:299900}),env,fail),null);
  assert.equal((await resolvePayment({event:'refund.processed',payload:{refund:{entity:{payment_id:p.id}}}},env,fail)).kind,'refund');
  assert.equal(await acceptGoldPulse(null,event(),{...env,VERCEL_ENV:'preview'},fail),false);
});

test('Operator can verify both fields in one action, without starting access or asking twice',()=>{
  const review=classify(event(),env).order;
  const action={action:'verifyPayment',confirmed:true,email,verifiedUsername:username};
  const saved=transition(review,action,'RedWick admin');
  assert.equal(saved.stage,'verify');assert.equal(saved.username,username);
  assert.deepEqual(saved.mail.map(m=>m.kind),['paid']);
  assert.throws(()=>transition(saved,action,'RedWick admin'));
  assert.throws(()=>transition(review,{...action,verifiedUsername:'bad/name'},'RedWick admin'));
  assert.deepEqual(transition(review,{...action,verifiedUsername:''},'RedWick admin').mail.map(m=>m.kind),['missing','remind']);
});

test('Database replay after a lookup outage promotes once, dispatches one receipt and preserves refund holds',async ctx=>{
  let PGlite;
  try{({PGlite}=createRequire(import.meta.url)('@electric-sql/pglite'));}catch{return ctx.skip('Install @electric-sql/pglite');}
  const sql=new PGlite();
  try{
    await sql.exec('create role anon; create role authenticated; create role service_role bypassrls;');
    for(const name of ['access','admin_alerts'])await sql.exec(await readFile('supabase/migrations/20270102_redwick_'+name+'.sql','utf8'));
    const row=async()=> (await sql.query('select doc, version, portal from redwick_orders where payment_id=$1',[p.id])).rows[0];
    const db={rpc:async(name,args)=>{
      if(name==='redwick_record_payment')await sql.query('select redwick_record_payment($1,$2::jsonb)',[args.pid,args.entry?JSON.stringify(args.entry):null]);
      else{
        assert.equal(name,'redwick_save_order');
        const result=await sql.query('select redwick_save_order($1,$2,$3::jsonb,$4) ok',[args.pid,args.prior,JSON.stringify(args.entry),args.due]);
        return {data:result.rows[0].ok};
      }
      return {};
    },from:()=>({select:()=>({eq:()=>({maybeSingle:async()=>({data:await row()})})})})};
    await assert.rejects(acceptGoldPulse(db,event(),env,async()=>new Response(null,{status:503})),/Retry/);
    assert.equal((await row()).doc.stage,'review');
    for(const kind of ['order.paid','payment.captured','order.paid'])await acceptGoldPulse(db,event(kind),env,provider());
    const sent=[];
    const deliver=async mail=>{sent.push(mail);return {ok:true,id:'fixture'};};
    assert.equal(await dispatch(db,await row(),env,deliver,Date.now()),'accepted');
    await acceptGoldPulse(db,event(),env,provider());
    assert.equal(await dispatch(db,await row(),env,deliver,Date.now()),'busy');
    assert.equal(sent.length,1);assert.equal(sent[0].to,email);assert.match(sent[0].subject,/received your Gold Pulse payment/);
    assert.equal((await sql.query("select * from redwick_admin_alerts where kind='purchase'")).rows.length,1);
    await acceptGoldPulse(db,{event:'refund.processed',payload:{refund:{entity:{payment_id:p.id}}}},env,provider());
    await acceptGoldPulse(db,event(),env,provider());
    assert.equal((await row()).doc.stage,'held');
  }finally{await sql.close();}
});
