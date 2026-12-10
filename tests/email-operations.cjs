const {PGlite}=require('@electric-sql/pglite');
const assert=require('node:assert/strict');
const read=name=>require('node:fs').readFileSync('supabase/migrations/'+name+'.sql','utf8');
(async()=>{
 const db=new PGlite();
 await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;
 create schema auth;create table auth.users(id uuid primary key default gen_random_uuid());
 create table tool_leads(id uuid primary key default gen_random_uuid(),email text unique,verified boolean default false,otp_code text,otp_expires timestamptz,otp_attempts integer default 0);
 create table marketing_events(email_id text,received_at timestamptz,kind text,broadcast_id text);
 grant select on marketing_events to service_role;
 create schema net;create function net.http_get(url text,headers jsonb,timeout_milliseconds int) returns bigint language sql as 'select 101::bigint';`);
 for(const name of ['20261203_email_delivery','20261211_tool_verification','20261212_email_operations','20261213_email_scheduler','20261214_requested_trial_reminder']){
  const sql=read(name).replace(/^create extension .*$/gm,'');
  await db.exec(sql);await db.exec(sql);
 }
 const one=async sql=>Object.values((await db.query(sql)).rows[0])[0];
 assert.equal(await one('select tick_email_worker(false)'),null);
 assert.equal(await one('select tick_email_worker(true)'),101);
 await db.exec("insert into email_ticks(digest) values(encode(sha256(convert_to('abc','UTF8')),'hex'));set role service_role");
 assert.equal(await one("select consume_email_tick('abc')"),true);
 assert.equal(await one("select consume_email_tick('abc')"),false);
 const issue=(v)=>one("select issue_tool_code('one@example.test','ip','"+v+"')");
 const verify=(v)=>one("select consume_tool_code('one@example.test','"+v+"')");
 assert.ok(await issue('old'));assert.ok(await issue('new'));
 assert.equal(await verify('old'),400);assert.equal(await verify('new'),200);
 assert.equal(await verify('new'),410);assert.equal(await verify('random'),410);
 assert.ok(await issue('last'));assert.equal(await issue('limited'),false);
 for(let i=0;i<5;i++)assert.equal(await verify('wrong'),400);
 assert.equal(await verify('last'),429);
 await db.exec("reset role;update tool_leads set otp_expires=now()-interval '1 second',otp_attempts=0;set role service_role");
 assert.equal(await verify('last'),410);
 assert.equal(await one("select reserve_app_mail('one','a','weekly')"),'ok');
 await db.exec("insert into email_blocks(address_hash,reason) values('b','email.bounced')");
 assert.equal(await one("select reserve_app_mail('two','b','receipt')"),'suppressed');
 await db.exec("select reserve_app_mail(i::text,'a','weekly') from generate_series(1,100) i");
 assert.equal(Number(await one('select count(*) from email_attempts')),75);
 assert.equal(await one("select reserve_app_mail('one','a','weekly')"),'ok');
 assert.equal(await one("select reserve_app_mail('extra','a','weekly')"),'budget');
 assert.equal(await one("select reserve_app_mail('bill','a','receipt')"),'ok');
 assert.equal(Number(await one('select attempts_day from email_health')),76);
 await db.exec("reset role;insert into auth.users default values;insert into email_outbox(logical_key,user_id,address_hash,kind,payload) select 'receipt/test',id,'a','receipt','{}' from auth.users");
 assert.equal(await one('select tick_email_worker(false)'),101);
 assert.equal(Number(await one('select count(*) from claim_email_jobs(false,true)')),1);
 assert.equal(Number(await one('select count(*) from claim_email_jobs(false,true)')),0);
 for(const role of ['anon','authenticated']){
  await db.exec('reset role;set role '+role);
  for(const sql of ["select consume_email_tick('abc')","select reserve_app_mail('x','y','z')","select consume_tool_code('a','b')","select issue_tool_code('a','b','c')","select * from email_ticks","select tick_email_worker(true)"])await assert.rejects(db.query(sql),/permission denied/);
 }
 await db.close();console.log('PASS code expiry/replay, shared limits, suppression, scheduler authentication, leasing and permissions');
})().catch(e=>{console.error(e.message,e.position);process.exitCode=1});
