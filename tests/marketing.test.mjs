import test from 'node:test';
import assert from 'node:assert/strict';
import {createHmac} from 'node:crypto';
import {groups,eligible,validateDraft,renderBroadcast,templates,journeys} from '../lib/marketing.mjs';
import {listContacts,reserve,provider,runCampaign} from '../lib/marketing-server.mjs';
import {verifiedEvent} from '../lib/marketing-webhook.mjs';

const now=Date.parse('2026-12-09T12:00Z');
const person={id:'a',email:'one@example.test',revision:'v1',topics:['insights'],registered:true,
  has_trade:false,last_activity:new Date(now).toISOString()};
const draft={subject:'One lesson',body:'A < B',topic:'insights',segment:'all',target:'/dashboard'};
const job={...draft,id:'campaign',audience:{a:'v1'},lease:'claim'};
const env={MARKETING_POSTAL_ADDRESS:'Test location',MARKETING_FROM:'marketing@example.test',EMAIL_TEST_RECIPIENT:person.email};

test('verified tool usage and paid subscriptions alone never grant marketing consent',()=>{
  for(const c of [{...person,tool:true,topics:[]},{...person,paid:true,topics:[]},{...person,suppressed:true}])
    assert.deepEqual(groups(c),[]);
  assert.ok(groups({...person,tool:true,registered:false}).includes('tool'));
  assert.ok(!groups({...person,tool:true}).includes('tool'));
});
test('trial, inactive and paid segments update with current activity',()=>{
  const trial_until=new Date(now+86400000).toISOString();
  assert.deepEqual(groups({...person,trial_until},now),['all','newsletter','new','trial','ending']);
  assert.ok(groups({...person,trial_until},now+2*86400000).includes('expired'));
  assert.ok(groups({...person,paid:true,trial_until},now).includes('elite'));
  assert.ok(groups(person,now+7*86400000).includes('inactive7'));
  assert.ok(groups(person,now+30*86400000).includes('inactive30'));
  assert.ok(!groups(person,now+30*86400000).includes('inactive7'));
});
test('audience can only shrink after approval, CSV cannot add consent, upgrades exclude paid accounts',()=>{
  assert.equal(eligible([person],job).length,1);
  for(const c of [{...person,id:'b'},{...person,revision:'v2'},{...person,topics:['blog']}])
    assert.equal(eligible([c],job).length,0);
  assert.equal(eligible([person],{...job,selection:['b']}).length,0);
  assert.equal(eligible([{...person,paid:true,topics:['offers']}],{...job,topic:'offers'}).length,0);
});
test('templates escape content and reject arbitrary links and provider variables',()=>{
  for (const [topic,subject,body,target] of templates) assert.ok(validateDraft({...draft,topic,subject,body,target}));
  for (const [,segment,topic,subject,body,target] of journeys) assert.ok(validateDraft({segment,topic,subject,body,target}));
  assert.ok(!validateDraft({...draft,target:'https://bad.example'}));
  assert.ok(!validateDraft({...draft,body:'{{{contact.email}}}'}));
  assert.match(renderBroadcast(draft,'address'),/A &lt; B/);
  assert.match(renderBroadcast(draft,'address'),/RESEND_UNSUBSCRIBE_URL/);
});
test('free cap includes existing and previously reserved contacts and rejects overflow',()=>{
  const known=Array.from({length:999},(_,i)=>String(i));
  const full=reserve(known,new Map(),[person]);
  assert.equal(reserve(full,new Map(),[person]).length,1000);
  assert.throws(()=>reserve(full,new Map([['b@example.test',{}]]),[]),/free_limit/);
  assert.throws(()=>provider(env),/disabled/);
});
test('pagination handles unsubscribed contacts and fails closed on incomplete lists',async()=>{
  let n=0;
  const map=await listContacts(async path=>({data:[{id:String(++n),email:n+'@example.test',unsubscribed:n===1}],has_more:!path.includes('after=')}));
  assert.equal(map.size,2);assert.ok(map.get('1@example.test').unsubscribed);
  await assert.rejects(listContacts(async()=>({data:[],has_more:true})),/incomplete_page/);
});
test('webhook requires a valid current signature, rejects body tampering and maps opt-outs',()=>{
  const key=Buffer.alloc(32,7), secret='whsec_'+key.toString('base64');
  const raw=JSON.stringify({type:'contact.updated',data:{email:person.email,unsubscribed:true}});
  const sig=createHmac('sha256',key).update('event.'+now/1000+'.'+raw).digest('base64');
  const h=new Headers({'svix-id':'event','svix-timestamp':String(now/1000),'svix-signature':'v1,'+sig});
  assert.equal(verifiedEvent(raw,h,secret,now).block,person.email);
  assert.equal(verifiedEvent(raw+' ',h,secret,now),null);
  assert.equal(verifiedEvent(raw,h,secret,now+301000),null);
});
function fixture() {
  const rows=[{...person}];
  const db={
    rpc:()=>({range:async()=>({data:rows})}),
    from(table) {
      return {select(){return this},eq(){return this},update(p){this.patch=p;return this},
        upsert(){return {}},in(){return {}},data:[],count:0,
        single(){Object.assign(db.result,this.patch);return {}}};
    },result:{},
  };
  const requests=[];
  const api=async(path,body)=>{
    requests.push([path,body]);
    if (path.includes('?')) return {has_more:false,data:[{...person,unsubscribed:false}]};
    return {id:'broadcast'};
  };
  return {db,api,rows,requests};
}
test('worker submits only after verifying exact segment membership and a fresh consent check',async()=>{
  const {db,api,requests}=fixture();
  await runCampaign(db,{...job,segment_id:'segment'},api,env);
  assert.equal(db.result.state,'submitted');
  assert.equal(requests.at(-1)[0],'/broadcasts/broadcast/send');
  assert.equal(requests.at(-2)[1].send,false);
});
test('withdrawal during draft creation prevents submission',async()=>{
  const {db,api,requests,rows}=fixture();
  await runCampaign(db,{...job,segment_id:'segment'},async(path,body)=>{
    if(path==='/broadcasts') rows[0].topics=[];
    return api(path,body);
  },env);
  assert.equal(db.result.state,'review');
  assert.equal(db.result.error_code,'audience_changed');
  assert.ok(!requests.some(([path])=>path.endsWith('/send')));
});
test('unsubscribed provider contacts are never reactivated and preview cannot target strangers',async()=>{
  const {db,api}=fixture();
  await runCampaign(db,job,async()=>({data:[{...person,unsubscribed:true}],has_more:false}),env);
  assert.equal(db.result.state,'cancelled');
  await runCampaign(db,job,api,{...env,EMAIL_TEST_RECIPIENT:'other@example.test'});
  assert.equal(db.result.error_code,'test_inbox_only');
});
