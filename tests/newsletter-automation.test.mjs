import test from 'node:test';
import assert from 'node:assert/strict';
import {progress,reviewedReport,setupKitDrafts} from '../lib/newsletter-automation.mjs';
import {series} from '../lib/newsletter-series.mjs';
const c={id:'a',revision:'r',topics:['insights'],suppressed:false};
const now=Date.now(),days=n=>new Date(now-n*86400000).toISOString();
const h={revision:'r',confirmed:days(8),reports:[]};
test('due after seven days with current confirmed consent only',()=>{
  assert.equal(progress(c,h,now).issue,1);
  assert.equal(progress(c,{...h,confirmed:days(6)},now).label,'New');
  for(const history of [{...h,test:true},{...h,confirmed:null},{...h,revision:'old'},null])
    assert.deepEqual(progress(c,history,now).tags,[]);
  for(const disabled of [{...c,suppressed:true},{...c,topics:[]}])
    assert.deepEqual(progress(disabled,h,now).tags,[]);
});
test('review requires delivery in order, real interaction, correct period and no future time',()=>{
  const input={revision:'r',issue:1,action:null,delivered:days(1)};
  assert.ok(reviewedReport(c,h,input,now));
  for(const change of [{revision:'old'},{issue:2},{action:'open'},{action:'reply',at:days(-1)},{delivered:days(2)}])
    assert.equal(reviewedReport(c,h,{...input,...change},now),null);
  const prior={...h,reports:[input]};
  assert.equal(progress(c,prior,now).issue,null);
  assert.ok(reviewedReport(c,prior,{...input,action:'reply',at:days(0)},now));
  const two={...h,confirmed:days(15),reports:[{...input,action:'content_click',delivered:days(8),at:days(7)}]};
  assert.equal(progress(c,two,now).issue,2);
  assert.equal(progress(c,two,now).label,'Engaged');
  two.reports[0].action='reply';
  assert.equal(progress(c,two,now).label,'Highly engaged');
});
test('retains edited copy, verifies two required tags, four private unscheduled issues and idempotency',async()=>{
  const tags=[{name:'PropLogAI / Weekly Trading Insights',id:1}];
  const broadcasts=[{id:1,subject:series[0].subject,status:'draft',content:'Edited',send_at:null,public:false}];
  const pagination={has_next_page:false};
  let writes=0;
  const api=async(path,method,data)=>{
    if(path.startsWith('/tags?'))return {tags,pagination};
    if(path.startsWith('/broadcasts?'))return {broadcasts,pagination};
    if(method)writes++;
    if(path==='/tags'){const tag={id:tags.length+1,...data};tags.push(tag);return {tag};}
    if(method){
      assert.equal(data.public,false);assert.equal(data.send_at,null);
      assert.deepEqual(data.subscriber_filter[0].all[0],{type:'tag',ids:[1]});
      assert.equal(data.subscriber_filter[0].all.length,2);
      if(method==='POST'){
        const broadcast={...data,status:'draft',id:broadcasts.length+1};
        broadcasts.push(broadcast);return {broadcast};
      }
      Object.assign(broadcasts[0],data);
    }
    return {broadcast:broadcasts.find(b=>path==='/broadcasts/'+b.id)};
  };
  const result=await setupKitDrafts(api);
  assert.equal(broadcasts[0].content,'Edited');assert.equal(writes,14);
  assert.deepEqual(result.drafts,[1,2,3,4]);
  assert.deepEqual(await setupKitDrafts(api),result);
  assert.equal(writes,14);
  broadcasts[0].status='scheduled';
  await assert.rejects(setupKitDrafts(api),/issue_conflict/);
  assert.equal(writes,14);
});
