import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { readGuide, guidePatch } from '../lib/onboarding/guide.mjs';
import { demoPath, validDemo, demoCookie } from '../lib/onboarding/session.mjs';
import { workspaceFetch } from '../lib/onboarding/demo-fetch.js';

const user = {id:'trader',created_at:'2026-12-16T00:00:00Z',user_metadata:{full_name:'Example'}};
const jar = new Map();
globalThis.tourTest = {
  cookies:()=>({get:name=>jar.get(name),set:(name,value,options)=>jar.set(name,{value,options}),delete:name=>jar.delete(name)}),
  createClient:()=>({ auth:{
    getUser:async()=>({data:{user}}),
    updateUser:async({data})=>{Object.assign(user.user_metadata,data);return {error:null};}
  }})
};
const stub='data:text/javascript,'+encodeURIComponent('export const {createClient,cookies}=globalThis.tourTest');
registerHooks({resolve(spec,ctx,next){
  if (['server-only','next/headers','@/lib/supabase/server'].includes(spec)) return {url:stub,shortCircuit:true};
  if (spec.startsWith('@/'))return {url:pathToFileURL(resolve(spec.slice(2)+(spec.endsWith('.mjs')?'':'.js'))).href,shortCircuit:true};
  return next(spec,ctx);
}});
const progress = await import('../app/api/onboarding/progress/route.js');
const demo = await import('../app/api/onboarding/demo/route.js');
const post = body => new Request('http://localhost/',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({owner:user.id,...body})});

test('new users see questions once and existing users can opt in',async()=>{
  assert.equal(readGuide(user).ask,true);
  const old = {...user,created_at:'2025-01-01'};
  assert.equal(readGuide(old).enabled,false);
  assert.equal(readGuide(old).ask,false);
  assert.equal((await progress.POST(post({action:'answers',answers:['first','track']}))).status,204);
  assert.deepEqual(readGuide(user).answers,['first','track']);
  assert.equal((await progress.POST(post({action:'welcome'}))).status,204);
  assert.equal(readGuide(user).ask,false);
  await progress.POST(post({action:'hide',hidden:true}));
  await progress.POST(post({action:'complete',name:'calendar'}));
  assert.equal(readGuide(user).hidden,true);
  assert.deepEqual(readGuide(user).done,['calendar']);
  assert.equal(user.user_metadata.full_name,'Example');
});

test('reject invalid choices, unsupported tasks and another owner',async()=>{
  assert.equal(guidePatch({action:'answers',answers:['first','other']}),null);
  assert.equal(guidePatch({action:'complete',name:'trades'}),null);
  assert.deepEqual(guidePatch({action:'hide',hidden:true,plan:'elite'}),{pl_guide_hidden:true});
  assert.equal((await progress.POST(post({action:'welcome',owner:'another'}))).status,403);
  assert.equal((await demo.POST(post({action:'start',owner:'another'}))).status,400);
  assert.equal((await progress.POST(post({action:'invalid'}))).status,400);
});

test('only matching tour pages and analytics can read the demo',()=>{
  assert.equal(demoPath('/dashboard/settings','3'),false);
  assert.equal(demoPath('/dashboard/rulebook','3'),true);
  assert.equal(demoPath('/dashboard/trades/new','5'),true);
  assert.equal(demoPath('/dashboard/calendar','5'),false);
  assert.equal(demoPath('/api/ai-analytics/local-data','7'),true);
  assert.equal(demoPath('/api/ai-analytics/local-data','10'),false);
});

test('demo reads stay stable across requests, isolated and disposable',async()=>{
  const {id}=await (await demo.POST(post({action:'start'}))).json();
  const cookie=jar.get(demoCookie);
  assert.equal(cookie.options.httpOnly,true);
  assert.equal(validDemo(cookie.value,id,'different-user'),false);
  const get=table=>demo.GET(new Request('http://localhost/?demo='+id+'&table='+table));
  const rows=async table=>(await get(table)).json();
  const records=await rows('trades');
  assert.equal(records.length,12);
  assert.deepEqual(records,await rows('trades'));
  assert.equal(records[0].account_id,(await rows('accounts'))[0].id);
  assert.equal((await rows('trophies')).length,3);
  assert.equal((await rows('setups')).length,3);
  assert.equal((await rows('rulebook_rules'))[2].value,0.5);
  assert.deepEqual(await rows('unknown'),[]);
  assert.equal((await demo.POST(post({action:'end',id}))).status,204);
  assert.equal((await get('trades')).status,410);
  assert.equal(jar.has(demoCookie),false);
});

test('the browser demo refuses writes before reaching Supabase',async()=>{
  const adapter=workspaceFetch('http://localhost',()=> 'sample');
  for (const method of ['POST','PATCH','DELETE']) {
    assert.equal((await adapter('https://example.test/rest/v1/trades',{method})).status,403);
  }
});
