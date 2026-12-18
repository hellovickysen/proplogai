import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { accountWelcome, queueAccountWelcome } from '../lib/account-welcome.mjs';
import { addressHash, deliverJob } from '../lib/email-jobs.mjs';

const start = new Date(Date.now()-600000).toISOString();
const verified = new Date(Date.now()-60000).toISOString();
const user = {id:'uid', email:'Alex@example.test', email_confirmed_at:verified, created_at:verified,
  app_metadata:{provider:'google'}, user_metadata:{full_name:'Alex Lee'}};
const env = {VERCEL_ENV:'production', ACCOUNT_WELCOME_FROM:start, EMAIL_QUEUE_ENABLED:'true', EMAIL_LEDGER_ENABLED:'true'};
const jobs = new Map();
const admin = () => ({from(name) {
  assert.equal(name,'email_outbox');
  return {upsert(job,opts) {
    assert.deepEqual(opts,{onConflict:'logical_key',ignoreDuplicates:true});
    return {abortSignal:async signal=>{
      assert.ok(signal instanceof AbortSignal);
      if (!jobs.has(job.logical_key)) jobs.set(job.logical_key,job);
      return {error:null};
    }};
  }};
}});

test('personal account welcome is distinct from marketing and has safe fallback copy',()=>{
  const m=accountWelcome(user);
  assert.match(m.text,/Hi Alex,/);
  assert.match(m.html,/api\/logo/);
  assert.match(m.text,/https:\/\/proplogai.com\/dashboard/);
  assert.doesNotMatch(m.text,/subscribed|newsletter|unsubscribe|Varun/i);
  assert.match(accountWelcome({user_metadata:{name:'<img>'}}).text,/Hi there,/);
});

test('gates reject legacy, expired, unverified, anonymous, invitation and preview accounts',async()=>{
  let accessed=0;
  const factory=()=>{accessed++;return admin()};
  for (const diff of [{created_at:'2020-01-01'}, {email_confirmed_at:'2020-01-01'},
    {email_confirmed_at:null}, {email:null}, {is_anonymous:true}, {invited_at:verified}, {app_metadata:{provider:'other'}}])
    await queueAccountWelcome({...user,...diff},factory,env);
  for (const diff of [{VERCEL_ENV:'preview'},{ACCOUNT_WELCOME_FROM:''},{EMAIL_QUEUE_ENABLED:'false'},{EMAIL_LEDGER_ENABLED:'false'}])
    await queueAccountWelcome(user,factory,{...env,...diff});
  assert.equal(accessed,0);
});

test('real callback handles Google, email confirmation, recovery, failures and simultaneous visits',async()=>{
  Object.assign(process.env,env);
  let result={data:{user}};
  globalThis.welcomeFixture={NextResponse:{redirect:x=>x},createAdminClient:admin,
    createClient:()=>({auth:{exchangeCodeForSession:async()=>result,verifyOtp:async()=>result}})};
  const stub='data:text/javascript,'+encodeURIComponent('export const {NextResponse,createAdminClient,createClient}=globalThis.welcomeFixture');
  registerHooks({resolve(name,ctx,next){
    if (['next/server','@/lib/supabase/server','@/lib/supabase/admin'].includes(name)) return {url:stub,shortCircuit:true};
    if (name==='@/lib/account-welcome.mjs') return {url:new URL('../lib/account-welcome.mjs',import.meta.url).href,shortCircuit:true};
    return next(name,ctx);
  }});
  const {GET}=await import('../app/auth/callback/route.js');
  const run=(query,host='proplogai.com')=>GET({url:'https://'+host+'/auth/callback?'+query});
  await run('code=demo','partner.proplogai.com');
  await run('code=demo&next=/dashboard/settings');
  await run('type=recovery&token_hash=demo');
  await run('type=email_change&token_hash=demo');
  result.error={message:'expired'};
  assert.match(await run('code=demo'),/oauth_failed/);
  assert.equal(jobs.size,0);
  delete result.error;
  assert.equal(await run('code=demo'),'https://proplogai.com/dashboard');
  const job=jobs.get('account-welcome/uid');
  assert.equal(job.address_hash,addressHash(user.email));
  assert.deepEqual(job.payload,{});
  assert.ok(!JSON.stringify(job).includes(user.email));
  job.state='accepted';
  await Promise.all([run('code=again'),queueAccountWelcome(user,admin,env)]);
  assert.equal(jobs.size,1);
  assert.equal(jobs.get(job.logical_key).state,'accepted');
  result.data.user={...user,id:'uid2',app_metadata:{provider:'email'}};
  assert.match(await run('type=signup&token_hash=demo'),/verified=1/);
  assert.ok(jobs.has('account-welcome/uid2'));
});

test('mail failure does not block login and worker checks current recipient before sending',async()=>{
  await assert.doesNotReject(queueAccountWelcome(user,()=>{throw Error('offline')},env));
  let current=user;
  const db={auth:{admin:{getUserById:async()=>({data:{user:current}})}},
    from:()=>({update(){return this},eq(){return this},select(){return this},single:async()=>({error:null})})};
  const job={kind:'account-welcome',logical_key:'account-welcome/uid',user_id:user.id,
    address_hash:addressHash(user.email),created_at:verified,lease:'lease',attempts:1,payload:{}};
  const sent=[];
  const send=async m=>{sent.push(m);return {ok:true,id:'sent'}};
  assert.equal(await deliverJob(db,job,send),'accepted');
  for (const d of [{email:'changed@example.test'},{email_confirmed_at:null},{deleted_at:verified},{banned_until:'2099-01-01'}]) {
    current={...user,...d};
    assert.equal(await deliverJob(db,job,send),'skipped');
  }
  assert.equal(sent.length,1);
  assert.equal(sent[0].to,user.email);
  assert.equal(sent[0].idempotencyKey,job.logical_key);
});
