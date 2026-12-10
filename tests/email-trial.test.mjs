import test from 'node:test';
import assert from 'node:assert/strict';
import {eligibleTrial,threeDays,trialDue} from '../lib/trial-reminder.mjs';
import {generateOTP,codeDigest} from '../lib/tool-code.mjs';
const now=Date.parse('2026-12-10T12:00:00Z'),end=now+threeDays;
const user={id:'u',email:'user@example.test',email_confirmed_at:'yes'};
function db(admin=false,paid=false) {
 return {from(table){return {eq(){return this},select(){return this},async maybeSingle(){
   return {data:table==='subscriptions'?{trial_ends_at:new Date(end).toISOString(),razorpay_subscription_id:paid?'sub':null}:{is_admin:admin}};
 }}}};
}
test('exclude paid, admin, expired or unverified accounts',async()=>{
 assert.equal(await eligibleTrial(db(),user,now),end);
 for(const args of [[db(true),user,now],[db(false,true),user,now],[db(),user,end],[db(),{},now]])assert.equal(await eligibleTrial(...args),null);
});
test('skip changed deadlines, early requests and cancelled jobs',()=>{
 const job={state:'working',payload:{end}};
 assert.ok(trialDue(end,job,now));
 for(const args of [[end+1,job,now],[end,job,now-1],[end,{...job,state:'skipped'},now],[null,job,now]])assert.ok(!trialDue(...args));
});
test('six digit codes are bound to the address and secret',()=>{
 const code=generateOTP();
 assert.match(code,/^[1-9]\d{5}$/);
 assert.notEqual(codeDigest('a',code,'x'),codeDigest('b',code,'x'));
 assert.notEqual(codeDigest('a',code,'x'),codeDigest('a',code,'y'));
});
