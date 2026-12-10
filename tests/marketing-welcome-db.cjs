const {PGlite}=require('@electric-sql/pglite');
const assert=require('node:assert/strict');
const read=name=>require('node:fs').readFileSync('supabase/migrations/'+name+'.sql','utf8');
(async()=>{
 const db=new PGlite();
 await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;
 create schema auth;
 create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz,created_at timestamptz,last_sign_in_at timestamptz,deleted_at timestamptz,banned_until timestamptz);
 create table subscriptions(user_id uuid,status text,razorpay_subscription_id text,trial_ends_at timestamptz,created_at timestamptz);
 create table trades(user_id uuid,created_at timestamptz);
 create table tool_leads(email text,verified boolean);
 create table affiliates(user_id uuid,status text);`);
 await db.exec(read('20261209_marketing'));
 for(let i=0;i<2;i++)await db.exec(read('20261210_marketing_welcome'));
 const one=async sql=>Object.values((await db.query(sql)).rows[0])[0];
 const claim="select claim_newsletter_welcome('a@example.test',repeat('a',64))";
 const leave="select leave_newsletter(repeat('a',64))";
 await db.exec('set role service_role');
 assert.equal(await one(claim),null);
 await db.exec("select marketing_request('a@example.test','client','digest');select marketing_confirm('digest')");
 const id=await one(claim);assert.ok(id);assert.equal(await one(claim),null);
 await db.exec("update marketing_welcomes set state='submitted',provider_id='test';update marketing_contacts set topics=array['insights','blog']");
 await db.exec("select leave_newsletter('wrong')");
 assert.equal(await one('select cardinality(topics) from marketing_contacts'),2);
 await db.exec(leave);await db.exec(leave);
 assert.deepEqual(await one('select topics from marketing_contacts'),['blog']);
 await db.exec("update marketing_contacts set topics=array['insights'],source='verified-settings'");
 assert.equal(await one(claim),null);
 await db.exec("insert into marketing_contacts(email,topics,source) select i||'@example.test',array['insights'],'verified-settings' from generate_series(1,20) i");
 await db.exec("select claim_newsletter_welcome(i||'@example.test',lpad(i::text,64,'0')) from generate_series(1,20) i");
 assert.equal(Number(await one('select count(*) from marketing_welcomes')),20);
 for(const role of ['anon','authenticated']){
   await db.exec('reset role;set role '+role);
   for(const s of [claim,leave,'select * from marketing_welcomes'])await assert.rejects(db.query(s),/permission denied/);
 }
 await db.close();console.log('PASS welcome database checks');
})().catch(e=>{console.error(e);process.exitCode=1});
