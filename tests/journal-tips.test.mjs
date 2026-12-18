import {test} from 'node:test';
import assert from 'node:assert/strict';
import {addressHash} from '../lib/email-jobs.mjs';
import {nextTip,tipMessage} from '../lib/journal-tips.mjs';
import {journalMoment} from '../lib/journal-moments.mjs';
import {checkTip,tipsReady,remindersReady} from '../lib/journal-tip-worker.mjs';
import {journalReminder} from '../lib/journal-reminders.mjs';

const now=Date.parse('2026-12-13T10:00:00Z');
test('new-signup dashboard exercises require no email choice and respect account scope',()=>{
  const one={user_id:'u',account_id:'A',id:'one',journal_entries:[]};
  const choose=t=>journalMoment(t,'u','A',new Date(now-8*86400000).toISOString(),now,true);
  assert.equal(choose([]).kind,'help');
  assert.equal(choose([one]).kind,'missing');
  assert.equal(choose([{...one,account_id:'B'}]),null);
  assert.equal(choose(Array(5).fill(one)).kind,'review');
  assert.equal(choose([{...one,journal_entries:[{user_id:'u',lesson:'done'}]}]),null);
});
const ago=n=>new Date(now-n*86400000).toISOString();
const base={history:false,joined:ago(3),opted:ago(3),seen:ago(2),manual:0,done:[],account:'A',revision:'revision'};
const entry={...base,history:true,trades:1,fresh:1,manual:1,missing:1,recent:ago(1.5),action:ago(1.5),seen:ago(1)};
const coach={...entry,trades:5,fresh:5,manual:5,reviewed:false};
const away=(n,extra={})=>({...entry,joined:ago(26),opted:ago(24),recent:ago(19),action:ago(18),seen:ago(n),frequent:true,...extra});
test('first steps expire, never backfill and cancel on completion',()=>{
  assert.equal(nextTip(base,now),'start');
  for (const s of [{...base,joined:ago(1)},{...base,joined:ago(6)},{...base,seen:null},
    {...base,manual:1},{...base,done:['start']},{...entry,missing:0},{...entry,trades:2},
    {...entry,fresh:0},{...entry,recent:ago(0.3)},{...coach,reviewed:true},{...coach,fresh:4}])
    assert.equal(nextTip(s,now),null);
  assert.equal(nextTip({...base,joined:ago(9),opted:ago(9),seen:ago(8)},now),'help');
  assert.equal(nextTip(entry,now),'note');
  assert.equal(nextTip(coach,now),'coach');
});
test('respect routines, pause at 14 days, stop after a return',()=>{
  assert.equal(nextTip(away(3),now),'resume');
  assert.equal(nextTip(away(7),now),'return');
  assert.equal(nextTip(away(7,{frequent:false}),now),null);
  assert.equal(nextTip(away(9,{frequent:false}),now),'return');
  for (const s of [away(3,{missing:0}),away(4,{done:['resume']}),away(14),away(8,{action:ago(1)}),
    away(8,{seen:ago(0)}),away(9,{recent:ago(2)})]) assert.equal(nextTip(s,now),null);
});
test('six branded tips use only the approved name and scoped opt-out',()=>{
  for(const kind of ['start','note','coach','resume','return','help']){
    const m=tipMessage(kind,'abc','Mira Singh','Sample only');
    assert.match(m.html,/Hi Mira,/);
    assert.doesNotMatch(m.html,/Singh|utm_|api\/marketing|P&L/);
    assert.match(m.text,/Sample only/);
    assert.equal(m.headers['List-Unsubscribe'],'<https://proplogai.com/api/email/journal-tips/abc>');
    assert.equal(m.headers['List-Unsubscribe-Post'],'List-Unsubscribe=One-Click');
    assert.doesNotMatch(tipMessage(kind,'abc','<img>','Sample only').html,/Hi |<img>/);
  }
  assert.throws(()=>tipMessage('start','abc','Alex','  '));
});
test('monthly comparison never pairs different accounts or owners',()=>{
  const trade=(id,n)=>({user_id:'u',account_id:'A',id,journal_entries:{user_id:'u',created_at:ago(n),note:'entry '+id}});
  const a=trade(1,30),b=trade(2,1);
  const select=(rows,scope='A')=>journalMoment(rows,'u',scope,ago(31),now);
  assert.equal(select([b,a]).first.id,1);
  assert.equal(select([a,b]).latest.id,2);
  assert.equal(select([a,b],null),null);
  for(const row of [{...b,account_id:'B'},{...b,user_id:'other'},{...b,journal_entries:{...b.journal_entries,user_id:'other'}},trade(2,24)])
    assert.equal(select([a,row]),null);
  assert.equal(journalMoment([],'u','A',ago(1),now).kind,'first');
  assert.equal(journalMoment([trade(1,.1)],'u','A',ago(1),now).kind,'note');
});
const env={JOURNAL_TIPS_AUDIENCE:'opted-in',VERCEL_ENV:'production',EMAIL_LEDGER_ENABLED:'true',JOURNAL_TIPS_ENABLED:'true',
  JOURNAL_TIPS_SEND_ENABLED:'true',RESEND_API_KEY:'test',RESEND_FROM:'example',MARKETING_POSTAL_ADDRESS:'Test only'};
test('dispatch requires all switches, ledger, provider, address and production',async()=>{
  assert.equal(tipsReady(env),true);
  for(const k of Object.keys(env)) {
    const off={...env,[k]:''};
    assert.equal(tipsReady(off),false);
    assert.equal(await checkTip({},'u',null,off),'disabled');
  }
});
function fixture({s=entry,account='A',email='test@example.test',stale=false,optedOut=false,kinds=[],withdraw=false}={}) {
  let checks=0;
  const updates=[];
  return {updates,auth:{admin:{getUserById:async()=>({data:{user:{id:'u',email,email_confirmed_at:ago(2)}}})}},
    rpc:async(name,args)=>{
      assert.equal(args.uid,'u');
      if(name==='journal_tip_snapshot') return {data:s};
      assert.equal(name,'reserve_journal_tip');assert.deepEqual(args.expected,s);
      return {data:stale?null:'reserved'};
    },
    from(table){
      const filters={};
      return {select(){return this},eq(k,v){filters[k]=v;return this},update(v){updates.push(v);return this},
        async maybeSingle(){
          assert.equal(filters.user_id,'u');
          if(table==='user_preferences')return {data:{active_account_id:account,full_name:'Alex R'}};
          if(table==='subscriptions')return {data:{status:'active',razorpay_subscription_id:'sub'}};
          if(table==='accounts')return {data:{id:account,name:'Main'}};
          assert.equal(table,'journal_tip_preferences');
          assert.equal(filters.enabled,true);assert.equal(filters.last_seen,s.seen);
          return {data:optedOut?null:{address_hash:addressHash('test@example.test'),reminder_kinds:withdraw&&checks++>0?[]:kinds}};
        }};
    }};
}
test('actual worker rechecks consent, scope, address, quota and send outcomes',async()=>{
  const access=async()=>({canUse:()=>true,remaining:async()=>({remaining:0})});
  for(const args of [{stale:true},{account:'B'},{email:'changed@example.test'},{optedOut:true},{s:coach}])
    assert.equal(await checkTip(fixture(args),'u',access,env,()=>assert.fail(),now),'skipped');
  const pilot={...env,JOURNAL_TIPS_AUDIENCE:'pilot',EMAIL_TEST_RECIPIENT:'other@example.test'};
  assert.equal(await checkTip(fixture(),'u',access,pilot,()=>assert.fail(),now),'skipped');
  assert.equal(tipsReady({...pilot,EMAIL_TEST_RECIPIENT:'a@example.test,b@example.test'}),false);
  const db=fixture();
  const state=await checkTip(db,'u',access,env,async m=>{
    assert.equal(m.to,'test@example.test');assert.equal(m.idempotencyKey,'journal-tip/reserved');
    assert.doesNotMatch(m.html,/test@example.test/);return {ok:true};
  },now);
  assert.equal(state,'accepted');assert.deepEqual(db.updates,[{state:'accepted'}]);
  assert.equal(await checkTip(fixture(),'u',access,env,async()=>({ok:false}),now),'review');
});
test('requested exercises are separate from campaign delivery and recheck the exact request',async()=>{
  const service={...env,MARKETING_POSTAL_ADDRESS:'',JOURNAL_REMINDERS_ENABLED:'true',JOURNAL_TIPS_SEND_ENABLED:'false'};
  assert.equal(tipsReady(service),false);
  assert.equal(remindersReady(service),true);
  for (const key of Object.keys(service).filter(k=>k!=='MARKETING_POSTAL_ADDRESS'))
    assert.equal(remindersReady({...service,[key]:''}),false);
  const both={...env,JOURNAL_REMINDERS_ENABLED:'true'};
  assert.equal(tipsReady(both)||remindersReady(both),false);
  for(const args of [{},{kinds:['start']},{kinds:['note'],withdraw:true},{kinds:['note'],stale:true},{kinds:['note'],optedOut:true}])
    assert.equal(await checkTip(fixture(args),'u',null,service,()=>assert.fail(),now),'skipped');
  assert.equal(await checkTip(fixture({kinds:['note']}),'u',null,env,()=>assert.fail(),now),'skipped');
  for(const [kind,s] of [['note',entry],['start',base],['coach',coach],['resume',away(3)],['return',away(7)],
      ['help',{...base,joined:ago(9),opted:ago(9),seen:ago(8)}]]){
    const message=journalReminder(kind,'revision','Alex R');
    assert.match(message.text,/Hi Alex,/);
    assert.match(message.text,/Your exercise/);
    assert.match(message.text,/Stop journal reminders/);
    assert.doesNotMatch(message.html,/dashboard|upgrade|trial offer|utm_|newsletter|api\/marketing/i);
    assert.equal(message.headers['List-Unsubscribe-Post'],'List-Unsubscribe=One-Click');
    let calls=0;
    const state=await checkTip(fixture({kinds:[kind],s}),'u',null,service,async m=>{
      calls++;assert.equal(m.html,message.html);return {ok:true};
    },now);
    assert.equal(state,'accepted');assert.equal(calls,1);
  }
});
