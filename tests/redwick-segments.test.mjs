import test from 'node:test';
import assert from 'node:assert/strict';
import { createClient } from '@supabase/supabase-js';
import { counts, registrations, pilotStatus } from '../lib/redwick/segments.mjs';
import { validateDraft } from '../lib/marketing.mjs';

function fixture(reply) {
  return createClient('https://example.invalid','local-fixture',{
    auth:{persistSession:false,autoRefreshToken:false},
    global:{fetch:async (url,init)=>{
      const parsed = new URL(url);
      assert.ok(['GET','HEAD'].includes(init.method));
      const result = reply(parsed.pathname.split('/').at(-1),parsed.searchParams,init.method);
      return Response.json(result,{headers:{'Content-Range':'0-0/'+result.length}});
    }}
  });
}

test('waitlist counts keep inactive contacts separate and do not create a campaign target', async()=>{
  const queries=[];
  const db=fixture((table,q,method)=>{
    assert.equal(method,'HEAD');
    assert.equal(table,'redwick_waitlist');
    queries.push(q);
    return [];
  });
  const totals=await counts(db);
  assert.equal(totals.active,0);
  assert.equal(totals.updates,0);
  assert.equal(queries.filter(q=>q.get('marketing_scope')==='eq.updates_v1').length,1);
  assert.equal(queries.filter(q=>q.get('unsubscribed_at')==='is.null').length,6);
  assert.equal(queries.filter(q=>q.get('unsubscribed_at')==='not.is.null').length,1);
  assert.equal(validateDraft({subject:'News',body:'Text',segment:'redwick',topic:'updates',target:'/dashboard'}),false);
});

test('paged search uses only active registrations and distinguishes acceptance from delivery',async()=>{
  const db=fixture((table,q)=>{
    if (table==='redwick_waitlist') {
      assert.equal(q.get('unsubscribed_at'),'is.null');
      assert.equal(q.get('email'),'like.%trader\\_1%');
      assert.equal(q.get('offset'),'50');
      assert.equal(q.get('limit'),'50');
      assert.doesNotMatch(q.get('select'),/token|code|checkout/);
      return [
        {welcome_id:'a',launch_id:'b'}, {welcome_id:'c'}, {welcome_id:'d'},
        {welcome_id:'e'}, {last_error:'mail_budget'}, {}
      ];
    }
    assert.equal(table,'marketing_events');
    return [
      {email_id:'a',kind:'email.delivered'},{email_id:'a',kind:'email.delivery_delayed'},
      {email_id:'b',kind:'email.bounced'},{email_id:'c',kind:'email.delivery_delayed'},
      {email_id:'d',kind:'email.complained'},{email_id:'d',kind:'email.delivered'}
    ];
  });
  const {rows}=await registrations(db,'active',' TRADER_1 ',2);
  assert.deepEqual(rows.map(r=>r.welcome),['Delivered','Delayed','Complaint','Accepted','Send error','Pending']);
  assert.equal(rows[0].launch,'Bounced');
  assert.equal('welcome_id' in rows[0],false);
});

test('pilot status reads only the probe and its event without opening the waitlist',async()=>{
  const db=fixture((table,q)=>{
    if (table==='email_attempts') {
      assert.match(q.get('key_hash'),/^eq\.[0-9a-f]{64}$/);
      return [{provider_id:'pilot',result:'accepted'}];
    }
    assert.equal(table,'marketing_events');
    assert.equal(q.get('email_id'),'in.(pilot)');
    return [{email_id:'pilot',kind:'email.delivered'}];
  });
  assert.equal(await pilotStatus(db),'Delivered');
});

test('opt-out view excludes active contacts, invalid filters cannot query the database',async()=>{
  const db=fixture((table,q)=>{
    assert.equal(q.get('unsubscribed_at'),'not.is.null');
    return [{unsubscribed_at:'2026-12-01'}];
  });
  const {rows}=await registrations(db,'inactive','',1);
  assert.equal(rows[0].welcome,'—');
  assert.ok((await registrations(null,'__proto__','',1)).error);
  assert.ok((await registrations(null,'active','',-1)).error);
});
