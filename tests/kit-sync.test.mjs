import {test} from 'node:test';
import assert from 'node:assert/strict';
import {syncKit,kitClient} from '../lib/kit-sync.mjs';

const contact={id:'a',email:'a@example.test',revision:'1',topics:['insights'],suppressed:false};
const tag={name:'PropLogAI / Weekly Trading Insights',id:10};
const existing={email_address:contact.email,id:2,tags:[tag],state:'active'};
function fixture(rows=[contact],remote=[],revision='1') {
  const calls=[],updates=[];
  const db={rpc:()=>({range:()=>({data:rows})}),from:()=>({
    update(patch){updates.push(patch);return this},select(){return this},eq(){return this},
    single:()=>({data:{id:'a'}}),maybeSingle:()=>({data:{revision}})
  })};
  async function api(path,method,body) {
    if (!method) {
      assert.match(path,/status=all&include=tags/);
      return {subscribers:remote,pagination:{has_next_page:false}};
    }
    calls.push([path,method,body]);
    if(path==='/subscribers') return {subscriber:{...existing,tags:[]}};
    if(path==='/tags') return {tag};
  }
  return {run:()=>syncKit(db,api),calls,updates,db};
}

test('only email and consent topic are sent, no trade or subscription metadata',async()=>{
  const f=fixture([{...contact,has_trade:true,paid:true,topics:['insights','offers','partners']},
    {...contact,id:'b',email:'b@example.test',suppressed:true}]);
  assert.equal((await f.run()).added,1);
  assert.deepEqual(f.calls,[['/subscribers','POST',{email_address:contact.email,state:'active'}],
    ['/tags','POST',{name:tag.name}],['/tags/10/subscribers/2','POST',undefined]]);
});
test('existing matching tag needs no changes',async()=>{
  const f=fixture([contact],[existing]);await f.run();assert.deepEqual(f.calls,[]);
});
test('Kit opt-outs and bounces cannot be reactivated',async()=>{
  for(const state of ['cancelled','bounced','complained','inactive']) {
    const f=fixture([contact],[{...existing,state}]);await f.run();
    assert.equal(f.calls.length,0);
    assert.equal(f.updates.length,state==='inactive'?0:1);
    if(f.updates.length) assert.equal(f.updates[0].suppressed,true);
  }
});
test('withdrawal removes newsletter access without editing unrelated tags or contacts',async()=>{
  const f=fixture([{...contact,topics:[]}],[{...existing,tags:[tag,{id:11,name:'Other'}]},
    {...existing,id:3,email_address:'other@example.test',tags:[]}]);
  await f.run();assert.deepEqual(f.calls,[['/tags/10/subscribers/2','DELETE',undefined]]);
  const g=fixture([{...contact,suppressed:true}],[existing]);
  await g.run();assert.deepEqual(g.calls,[['/subscribers/2/unsubscribe','POST',undefined]]);
});
test('changed consent stops an upload and an incomplete page stops sync',async()=>{
  const f=fixture([contact],[],'2');await assert.rejects(f.run,/consent_changed/);
  assert.equal(f.calls.length,0);
  await assert.rejects(syncKit(f.db,async()=>({subscribers:[]})),/invalid_page/);
});
test('no credential or preview sync and no provider details in errors',async()=>{
  assert.throws(()=>kitClient({VERCEL_ENV:'preview',KIT_API_KEY:'fake'}),/disabled/);
  assert.throws(()=>kitClient({VERCEL_ENV:'production'}),/disabled/);
  const api=kitClient({VERCEL_ENV:'production',KIT_API_KEY:'fake'},async()=>new Response('sensitive',{status:401}));
  await assert.rejects(api('/subscribers'),{message:'kit_401'});
});
