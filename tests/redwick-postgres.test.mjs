import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

// Optional integration check. Install @electric-sql/pglite locally without saving it.
test('private signup, deduplication, leases, retries, suppression and launch cutoff',async t=>{
  const {PGlite}=await import('@electric-sql/pglite').catch(()=>({}));
  if (!PGlite) return t.skip('Install @electric-sql/pglite for this integration check');
  const db=new PGlite();
  try {
    await db.exec('create role anon; create role authenticated; create role service_role bypassrls;');
    for(const file of ['20261209_redwick_waitlist','20261210_redwick_automation','20261223_redwick_attribution','20261225_redwick_consent_and_erasure']){
      await db.exec(await readFile('supabase/migrations/'+file+'.sql','utf8'));
    }
    const query=async sql=>(await db.query(sql)).rows;
    await db.exec('set role anon');
    await assert.rejects(query('select * from public.redwick_waitlist'));
    await assert.rejects(query("select public.join_redwick_waitlist('a@example.invalid','test')"));
    await db.exec('set role service_role');
    for(let i=0;i<16;i++){
      const [result]=await query("select public.join_redwick_waitlist(' A@example.invalid ','source') ok");
      assert.equal(result.ok,i<15);
    }
    const [tracked]=await query("select public.join_redwick_waitlist_with_campaign('c@example.invalid','new-source','youtube','social','goldpulse') ok");
    assert.equal(tracked.ok,true);
    const [duplicate]=await query("select public.join_redwick_waitlist_with_campaign('c@example.invalid','new-source','instagram','social','different') ok");
    assert.equal(duplicate.ok,true);
    assert.deepEqual(await query("select campaign_source,campaign_medium,campaign_name from public.redwick_waitlist where email='c@example.invalid'"),[{campaign_source:'youtube',campaign_medium:'social',campaign_name:'goldpulse'}]);
    assert.equal((await query("select signups::int from public.redwick_campaign_totals() where source='youtube'"))[0].signups,1);
    await db.exec("update public.redwick_waitlist set unsubscribed_at=now() where email='c@example.invalid'");
    const claim=()=>query("select * from public.claim_redwick_mail('welcome',null)");
    const [first]=await claim();
    assert.equal(first.email,'a@example.invalid');
    assert.equal((await claim()).length,0);
    await db.exec("update public.redwick_waitlist set next_attempt=now()-interval '1 minute'");
    const [retry]=await claim();
    assert.equal(retry.attempts,2);
    assert.notEqual(first.lease_id,retry.lease_id);
    await db.exec("update public.redwick_waitlist set welcome_id='sent',lease_id=null");
    assert.equal((await claim()).length,0);
    await db.exec("insert into public.redwick_waitlist(email,unsubscribed_at) values('b@example.invalid',now()); insert into public.redwick_waitlist(email,created_at) values('late@example.invalid',now()+interval '1 hour')");
    const launch=()=>query("select * from public.claim_redwick_mail('launch',now())");
    const [recipient]=await launch();
    assert.equal(recipient.email,first.email);
    assert.equal(recipient.discount_code,first.discount_code);
    assert.equal(recipient.attempts,1);
    assert.equal((await launch()).length,0);
    await db.exec("update public.redwick_waitlist set launch_id='sent',lease_id=null where email='a@example.invalid'");
    assert.equal((await launch()).length,0);
    assert.equal((await query("select marketing_scope from public.redwick_waitlist where email='a@example.invalid'"))[0].marketing_scope,'launch_only');
    await query("select public.join_redwick_waitlist_with_consent('a@example.invalid','scope-source',null,null,null,'updates_v1')");
    assert.equal((await query("select marketing_scope from public.redwick_waitlist where email='a@example.invalid'"))[0].marketing_scope,'launch_only');
    await query("select public.join_redwick_waitlist_with_consent('new@example.invalid','scope-source','youtube','social','goldpulse','updates_v1')");
    assert.equal((await query("select marketing_scope from public.redwick_waitlist where email='new@example.invalid'"))[0].marketing_scope,'updates_v1');
    await assert.rejects(query("select public.erase_redwick_waitlist('new@example.invalid')"));
    await db.exec('reset role');
    assert.equal((await query("select public.erase_redwick_waitlist('new@example.invalid') as erased"))[0].erased,true);
    await db.exec('set role service_role');
    await query("select public.join_redwick_waitlist_with_consent('new@example.invalid','scope-source','youtube','social','goldpulse','updates_v1')");
    assert.equal((await query("select * from public.redwick_waitlist where email='new@example.invalid'")).length,0);
    assert.equal((await query("select count(*)::int as count from public.redwick_erased_addresses"))[0].count,1);
  } finally {await db.close();}
});
