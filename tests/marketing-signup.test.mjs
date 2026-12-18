import test from 'node:test';
import assert from 'node:assert/strict';
import {pilotAddress,canConfirm,digestOf,requestConfirmation} from '../lib/marketing-signup.mjs';

const email='pilot@example.test';
const env={VERCEL_ENV:'production',RESEND_FROM:'test@example.test',RESEND_API_KEY:'fake',EMAIL_TEST_RECIPIENT:email};
test('pilot requires production, a single fixed inbox and disabled signups and campaigns',async()=>{
  for (const change of [{VERCEL_ENV:'preview'},{EMAIL_TEST_RECIPIENT:email+',x@y.com'},{MARKETING_SIGNUP_ENABLED:'true'},{MARKETING_SEND_ENABLED:'true'}])
    assert.equal(pilotAddress({...env,...change}),null);
  assert.equal(await requestConfirmation({},'other@example.test','client',env),'disabled');
});
test('the shared signup flow hashes the token and checks both the digest and address before confirmation',async()=>{
  let stored,mail;
  const db={rpc:async(name,args)=>{assert.equal(name,'marketing_request');stored=args;return {data:true}},
    from(){const filters={};return {select(){return this},eq(key,value){filters[key]=value;return this},
      maybeSingle(){return {data:filters.token_hash===stored.digest && filters.email===stored.addr ? {consumed:false}:null}}}}};
  const state=await requestConfirmation(db,email,'client',env,async m=>{mail=m;return {ok:true}});
  assert.equal(state,'accepted');assert.equal(mail.to,email);
  const token=mail.text.match(/confirm\/([a-f0-9]{64})/)[1];
  assert.equal(digestOf(token),stored.digest);
  assert.equal(await canConfirm(db,stored.digest,env),true);
  assert.equal(await canConfirm(db,stored.digest,{...env,EMAIL_TEST_RECIPIENT:'wrong@example.test'}),false);
  assert.equal(await canConfirm(db,'wrong',env),false);
});
test('throttled requests never send and provider errors do not report success',async()=>{
  const db={rpc:async()=>({data:false})};
  assert.equal(await requestConfirmation(db,email,'client',env,()=>assert.fail()),'skipped');
  db.rpc=async()=>({data:true});
  assert.equal(await requestConfirmation(db,email,'client',env,async()=>({ok:false})),'failed');
});
