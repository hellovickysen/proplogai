import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const owner={id:'owner',email:'owner@example.test',email_confirmed_at:'verified'};
let prefs=null, marketing={user_id:'owner',topics:['insights'],suppressed:false};
const saved=[];
const db={
  rpc(name,args){
    if(name==='journal_reminder_choice'){saved.push(args);return {data:{ok:true,nonce:'00000000-0000-4000-8000-000000000006'}};}
    if(name==='journal_onboarding_choose'){saved.push(args);return {data:true};}
    assert.equal(name,'journal_onboarding_state');return {data:{inApp:true}};
  },
  auth:{getUser:async()=>({data:{user:owner}})},
  from(table) {
    const filters={};
    let patch;
    return {select(){return this},eq(k,v){filters[k]=v;return this},update(v){patch=v;return this},
      upsert(v){assert.equal(table,'journal_tip_preferences');prefs={...v};return {data:prefs}},
      maybeSingle(){
        if(table==='marketing_contacts'){assert.equal(filters.email,owner.email);return {data:marketing};}
        assert.equal(filters.user_id,'owner');
        if(table==='user_preferences')return {data:{active_account_id:'A'}};
        if(table==='subscriptions')return {data:{status:'active',razorpay_subscription_id:'sub'}};
        if(table==='accounts')return {data:{id:'A',name:'Main'}};
        assert.equal(table,'journal_tip_preferences');return {data:prefs};
      },
      single(){assert.equal(table,'marketing_contacts');assert.equal(filters.email,owner.email);
        marketing={...marketing,...patch};return {data:marketing}},
      then(ok){
        assert.equal(table,'journal_tip_preferences');
        assert.ok(Object.keys(filters).length);
        if(Object.entries(filters).every(([k,v])=>prefs[k]===v)){
          saved.push(table);prefs={...prefs,...patch};
        }
        ok({data:null});
      }};
  }
};
globalThis.tipsFake={createAdminClient:()=>db,createClient:()=>db};
const stub='data:text/javascript,'+encodeURIComponent('export const {createAdminClient,createClient}=globalThis.tipsFake');
registerHooks({resolve(spec,ctx,next){
  if(spec==='next/cache')return {url:'data:text/javascript,export function revalidatePath(){}',shortCircuit:true};
  if (['@/lib/supabase/server','@/lib/supabase/admin'].includes(spec)) return {url:stub,shortCircuit:true};
  if (spec.startsWith('@/'))return {url:pathToFileURL(resolve(spec.slice(2)+(spec.endsWith('.mjs')?'':'.js'))).href,shortCircuit:true};
  return next(spec,ctx);
}});
const {journalTipSettings}=await import('../app/dashboard/settings/journal-tips.js');
const {marketingSettings}=await import('../app/dashboard/settings/marketing.js');
const {GET,POST}=await import('../app/api/email/journal-tips/[token]/route.js');
const enable={action:'enable',account:'A',zone:'Asia/Kolkata',frequent:true};
test('onboarding verifies owner, account, timezone and an explicit request, independent of in-app choice',async()=>{
  const {saveReminderChoice}=await import('../app/dashboard/settings/reminder-choice.js');
  Object.assign(process.env,{JOURNAL_TIPS_ENABLED:'true',JOURNAL_REMINDERS_ENABLED:'true',JOURNAL_TIPS_SEND_ENABLED:'false',
    JOURNAL_TIPS_AUDIENCE:'opted-in',EMAIL_LEDGER_ENABLED:'true',VERCEL_ENV:'production',RESEND_API_KEY:'mock',RESEND_FROM:'test'});
  const input={choice:'all-six-v1',owner:owner.id,account:'A',zone:'Asia/Kolkata'};
  for(const change of [{choice:'unknown'},{owner:'other'},{account:'B'},{zone:'wrong'}])
    assert.ok((await saveReminderChoice({...input,...change})).error);
  assert.equal(saved.length,0);
  assert.ok((await saveReminderChoice(input)).ok);
  assert.match(saved[0].expected_hash,/^[a-f0-9]{64}$/);
  assert.equal(saved[0].choice,'all-six-v1');
  for(const choice of ['app-on','app-off','later']){
    assert.ok((await saveReminderChoice({...input,choice})).ok);
    assert.equal(saved.at(-1).expected_hash,null);
  }
  const selected={...input,choice:'enable',kinds:['note','coach']};
  for(const kinds of [[],['promo'],['note','note'],null])assert.ok((await saveReminderChoice({...selected,kinds})).error);
  assert.ok((await saveReminderChoice({...selected,owner:'other'})).error);
  assert.ok((await saveReminderChoice({...selected,account:'wrong'})).error);
  const shown=await saveReminderChoice({...input,choice:'show'});
  assert.ok(shown.nonce);
  assert.ok((await saveReminderChoice({...selected,nonce:shown.nonce})).ok);
  assert.deepEqual(saved.at(-1).kinds,selected.kinds);
  assert.ok((await saveReminderChoice({...input,choice:'dismiss'})).error);
  delete process.env.JOURNAL_REMINDERS_ENABLED;
  assert.ok((await saveReminderChoice(input)).error);
});
test('real settings actions, separate consent, one-click and stale unsubscribe links',async()=>{
  process.env.JOURNAL_TIPS_ENABLED='false';
  assert.equal(await journalTipSettings(enable),null);
  process.env.JOURNAL_TIPS_ENABLED='true';
  assert.equal((await journalTipSettings()).enabled,false);
  assert.ok((await journalTipSettings({...enable,account:'elsewhere'})).error);
  assert.ok((await journalTipSettings({...enable,zone:'invalid'})).error);
  assert.equal(prefs,null);
  assert.equal((await journalTipSettings(enable)).enabled,true);
  assert.equal(prefs.user_id,owner.id);
  assert.ok((await journalTipSettings({action:'pause'})).paused);
  const token=prefs.revision;
  assert.equal(GET().status,200);
  assert.equal(prefs.enabled,true);
  assert.equal((await POST(null,{params:{token:'foo'}})).status,400);
  assert.equal((await POST(null,{params:{token}})).status,200);
  assert.equal(prefs.enabled,false);
  assert.equal(prefs.last_seen,null);
  assert.deepEqual(marketing.topics,['insights']);
  await journalTipSettings(enable);
  assert.notEqual(prefs.revision,token);
  await POST(null,{params:{token}});
  assert.equal(prefs.enabled,true);
  await marketingSettings([]);
  assert.equal(prefs.enabled,true);
  await marketingSettings([],true);
  assert.equal(prefs.enabled,false);
  assert.deepEqual(marketing.topics,[]);
  assert.ok(!saved.includes('weekly_email_preferences'));
});
test('exercise mode requires individual choices and does not enroll anyone in the newsletter',async()=>{
  process.env.JOURNAL_TIPS_ENABLED='true';
  process.env.JOURNAL_REMINDERS_ENABLED='true';
  const choice={...enable,action:'request-reminders'};
  assert.ok((await journalTipSettings(enable)).error);
  for(const kinds of [[],['note','note'],['promo'],null])assert.ok((await journalTipSettings({...choice,kinds})).error);
  const p=await journalTipSettings({...choice,kinds:['note','return']});
  assert.deepEqual(p.kinds,['note','return']);assert.equal(p.frequent,false);
  assert.deepEqual(marketing.topics,[]);
  await POST(null,{params:{token:prefs.revision}});
  assert.equal(prefs.enabled,false);assert.deepEqual(prefs.reminder_kinds,[]);
});
