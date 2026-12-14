import test from 'node:test';
import assert from 'node:assert/strict';
import {requestInsights} from '../public/weekly-insights-v1.mjs';
import {dashboardAfterRegistration,consumeRegistrationIntent} from '../lib/registration-insights.mjs';
import {challenge,checkProof} from '../lib/newsletter-check.mjs';
import {welcomeMessage} from '../lib/marketing-welcome.mjs';

function storage(){
  const map=new Map();
  return {setItem:(k,v)=>map.set(k,v),getItem:k=>map.get(k),removeItem:k=>map.delete(k),map};
}
test('no opt-in, missing browser evidence and expired OAuth requests cannot request mail',()=>{
  const store=storage();
  assert.equal(dashboardAfterRegistration(false,'google',store),'/dashboard');
  assert.equal(store.map.size,0);
  assert.equal(consumeRegistrationIntent('forged',store),null);
  const url=dashboardAfterRegistration(true,'google',store,0);
  const id=url.split('=')[1];
  assert.equal(consumeRegistrationIntent('other',store,100),null);
  assert.equal(consumeRegistrationIntent(id,store,901000),null);
  assert.equal(consumeRegistrationIntent(id,store,200),null);
});
test('a checked request only survives once in the same tab with its matching callback',()=>{
  for(const method of ['google','email']){
    const store=storage();
    const url=dashboardAfterRegistration(true,method,store);
    const id=url.split('=')[1];
    assert.match(url,/^\/dashboard\?insights=[a-f0-9-]{36}$/);
    assert.equal(consumeRegistrationIntent(id,storage()),null);
    assert.equal(consumeRegistrationIntent(id,store),method);
    assert.equal(consumeRegistrationIntent(id,store),null);
  }
});
test('app and blog browser module solves a real proof with no account or trade data',async()=>{
  const email='reader@example.test',ip='local',key='key';
  const token=challenge(email,ip,key);
  let hits=0;
  const status=await requestInsights(email,'',async(url,opts)=>{
    assert.equal(url,'/api/marketing/subscribe');
    const p=JSON.parse(opts.body); hits++;
    if(hits===1){assert.deepEqual(p,{email,website:'',step:'check'});return Response.json({token});}
    assert.deepEqual(Object.keys(p).sort(),['count','email','token','website']);
    assert.ok(checkProof(p.token,p.count,p.email,ip,key));
    return new Response(null,{status:202});
  });
  assert.equal(hits,2);
  assert.equal(status,'requested');
});
test('form handles disabled, invalid and rate limited requests without failing account signup',async()=>{
  for(const [status,outcome] of [[503,'error'],[422,'invalid'],[429,'busy']])
    assert.equal(await requestInsights('reader@example.test','',async()=>new Response(null,{status})),outcome);
  assert.equal(await requestInsights('reader@example.test','',async()=>{throw Error()}),'error');
});
test('welcome includes checklist in both formats and retains the unsubscribe link',()=>{
  const m=welcomeMessage('id','reader@example.test','optout');
  for(const body of [m.html,m.text]){
    assert.ok(body.includes('https://proplogai.com/newsletter/checklist'));
    assert.ok(body.includes('/api/marketing/unsubscribe/optout'));
  }
});
