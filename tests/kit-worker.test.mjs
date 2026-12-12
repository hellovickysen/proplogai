import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';

const issued=new Set(['kit/'+'a'.repeat(64),'kit/'+'c'.repeat(64),'b'.repeat(64)]);
let runs=0;
globalThis.kitFixture={
  createAdminClient:()=>({rpc:(name,{ticket})=>({data:name==='consume_email_tick'&&issued.delete(ticket)})}),
  kitAvailable:()=>true,
  syncKit:()=>{if (++runs>1) throw new Error('private provider detail');return {added:1}}
};
const url='data:text/javascript,'+encodeURIComponent('export const {createAdminClient,kitAvailable,syncKit}=globalThis.kitFixture');
registerHooks({resolve(name,context,next){
  return ['@/lib/supabase/admin','@/lib/kit-sync.mjs'].includes(name)?{url,shortCircuit:true}:next(name,context);
}});
const {POST}=await import('../app/api/cron/kit/route.js');
const run=key=>POST(new Request('https://example.test',{headers:{authorization:'Bearer '+key}}));
test('requires a fresh Kit ticket, rejects service mail tickets and redacts errors',async()=>{
  assert.equal((await run('')).status,401);
  assert.equal((await run('b'.repeat(64))).status,401);
  assert.equal(runs,0);
  assert.deepEqual(await (await run('a'.repeat(64))).json(),{added:1});
  assert.equal((await run('a'.repeat(64))).status,401);
  const failure=await run('c'.repeat(64));
  assert.equal(failure.status,503);
  assert.deepEqual(await failure.json(),{code:'sync_failed'});
});
