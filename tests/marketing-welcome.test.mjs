import test from 'node:test';
import assert from 'node:assert/strict';
import { welcome } from '../lib/marketing-welcome.mjs';
import { digestOf } from '../lib/marketing-signup.mjs';

const env={VERCEL_ENV:'production',MARKETING_SIGNUP_ENABLED:'true',MARKETING_WELCOME_ENABLED:'true',RESEND_API_KEY:'mock',RESEND_FROM:'demo@example.test'};
const email='reader@example.test';
function fixture() {
  const db={calls:[],contact:{topics:['insights'],suppressed:false},
    async rpc(name,args){assert.equal(name,'claim_newsletter_welcome');assert.equal(args.addr,email);
      if(db.hash)return {data:null};db.hash=args.optout;return {data:'contact'};},
    from(table){return {select(){return this},eq(){return this},update(v){db.saved=v;return this},
      async maybeSingle(){return {data:table==='marketing_confirmations'?{email}:db.contact}}}},
    async send(message){db.calls.push(message);return {ok:true,id:'receipt'}}};
  return db;
}
test('both paths share a claim and a private unsubscribe link',async()=>{
  const db=fixture();
  await welcome(db,{digest:'confirmed'},env,db.send);
  await welcome(db,{email},env,db.send);
  assert.equal(db.calls.length,1);
  const [m]=db.calls, link=m.headers['List-Unsubscribe'].slice(1,-1);
  assert.equal(digestOf(link.split('/').pop()),db.hash);
  assert.ok(m.html.includes(link)&&m.text.includes(link)&&!link.includes(email));
  assert.equal(m.headers['List-Unsubscribe-Post'],'List-Unsubscribe=One-Click');
  assert.deepEqual(db.saved,{state:'submitted',provider_id:'receipt'});
});
test('inactive flags, preview and absent credentials never claim',async()=>{
  for(const change of [{VERCEL_ENV:'preview'},{MARKETING_SIGNUP_ENABLED:''},{MARKETING_WELCOME_ENABLED:''},{RESEND_API_KEY:''}]){
    const db=fixture();await welcome(db,{email},{...env,...change},db.send);assert.equal(db.hash,undefined);
  }
});
test('retry keeps identical payload and checks consent again',async()=>{
  const db=fixture();
  await welcome(db,{email},env,async m=>{db.calls.push(m);return db.calls.length===1?{retryable:true}:{ok:true,id:'receipt'}});
  assert.equal(db.calls.length,2);assert.deepEqual(db.calls[0],db.calls[1]);
  const revoked=fixture();
  await welcome(revoked,{email},env,async m=>{revoked.calls.push(m);revoked.contact.topics=[];return {retryable:true}});
  assert.equal(revoked.calls.length,1);assert.equal(revoked.saved.state,'review');
});
test('suppressed, missing and opted-out contacts are skipped',async()=>{
  for(const contact of [null,{topics:[]},{topics:['insights'],suppressed:true}]){
    const db=fixture();db.contact=contact;await welcome(db,{email},env,db.send);
    assert.equal(db.calls.length,0);assert.equal(db.saved.state,'skipped');
  }
});
