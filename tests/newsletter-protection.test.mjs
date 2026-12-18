import test from 'node:test';
import assert from 'node:assert/strict';
import { challenge, checkProof, sameSite } from '../lib/newsletter-check.mjs';
import { solveNewsletterCheck } from '../lib/newsletter-proof.mjs';
import { requestConfirmation } from '../lib/marketing-signup.mjs';
const email='reader@example.test', ip='192.0.2.1', key='local-test', now=Date.now();
test('browser proof binds address, client, key and expiry',async()=>{
  const token=challenge(email,ip,key,now);
  const count=await solveNewsletterCheck(token);
  assert.match(checkProof(token,count,email,ip,key,now),/^[0-9a-f]{64}$/);
  for(const args of [[email,ip,'wrong',now],[email,ip,key,now+180001],['a@example.test',ip,key,now],[email,'other',key,now]])
    assert.equal(checkProof(token,count,...args),null);
  assert.equal(checkProof(token,-1,email,ip,key,now),null);
  assert.equal(checkProof(null,0,email,ip,key,now),null);
  const check=origin=>sameSite(new Request('https://example.test/api/marketing/subscribe',{headers:{origin}}));
  assert.ok(check('https://example.test'));
  assert.ok(!check('https://example.test.evil.test'));
});
test('no public send for skipped, throttled, invalid or unproved requests',async()=>{
  const env={MARKETING_SIGNUP_ENABLED:'true',RESEND_API_KEY:'local-test',RESEND_FROM:'test@example.test',NEXT_PUBLIC_APP_URL:'https://example.test'};
  let result='allowed',calls=0;
  const db={rpc:async(name,args)=>{
    assert.equal(name,'marketing_protected_request');
    assert.equal(args.proof,'a'.repeat(64));
    return {data:result};
  }};
  const send=async()=>{calls++;return {ok:true}};
  assert.equal(await requestConfirmation(db,email,ip,env,send),'disabled');
  for(result of ['busy','invalid','skip','other','allowed'])await requestConfirmation(db,email,ip,env,send,'a'.repeat(64));
  assert.equal(calls,1);
});
