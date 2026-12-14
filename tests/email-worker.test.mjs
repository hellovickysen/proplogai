import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

test('identical service polls after an empty batch must see a newly queued welcome once',async()=>{
  const delivered=[];
  let pending=[], claims=0;
  const db={async rpc(name){
    if (name==='consume_email_tick') return {data:true};
    assert.equal(name,'claim_email_jobs');
    claims++;
    return {data:pending.splice(0)};
  }};
  globalThis.workerFixture={
    createAdminClient:()=>db, isEmailConfigured:()=>true,
    deliverJob:async(_,job)=>{delivered.push(job.logical_key);return 'accepted'},
    getUserAccess:()=>{},processTips:async()=>[],remindersReady:env=>env.JOURNAL_REMINDERS_ENABLED==='true',
  };
  const stub='data:text/javascript,'+encodeURIComponent('export const {createAdminClient,isEmailConfigured,deliverJob,getUserAccess,processTips,remindersReady}=globalThis.workerFixture');
  registerHooks({resolve(name,ctx,next){
    if(name.startsWith('@/lib/'))return {url:stub,shortCircuit:true};
    return next(name,ctx);
  }});
  Object.assign(process.env,{VERCEL_ENV:'production',EMAIL_QUEUE_ENABLED:'true'});
  const worker=await import('../app/api/cron/email/route.js');
  assert.equal(worker.fetchCache,'force-no-store');
  assert.equal(worker.revalidate,0);
  const poll=async char=>(await worker.GET(new Request('https://example.test/api/cron/email',
    {headers:{Authorization:'Bearer '+char.repeat(64)}}))).json();
  assert.deepEqual(await poll('a'),{states:[]});
  pending.push({logical_key:'account-welcome/uid'});
  assert.deepEqual(await poll('b'),{states:['accepted']});
  assert.deepEqual(await poll('c'),{states:[]});
  assert.equal(claims,3);
  assert.deepEqual(delivered,['account-welcome/uid']);
  process.env.JOURNAL_REMINDERS_ENABLED='true';
  assert.deepEqual(await poll('d'),{states:[],reminders:'enabled',tips:[]});
});
