const {PGlite}=require('@electric-sql/pglite');
const assert=require('node:assert/strict');
const sql=name=>require('node:fs').readFileSync('supabase/migrations/'+name+'.sql','utf8');
(async()=>{
  const db=new PGlite();
  const one=async (query,args=[])=>Object.values((await db.query(query,args)).rows[0])[0];
  const u='00000000-0000-4000-8000-000000000001',a='00000000-0000-4000-8000-000000000002';
  await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth;
    create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz,deleted_at timestamptz,banned_until timestamptz,created_at timestamptz);
    create table accounts(id uuid primary key,user_id uuid,is_archived boolean default false);
    create table trades(id uuid primary key,user_id uuid,account_id uuid,created_at timestamptz default now());
    create table journal_entries(trade_id uuid,user_id uuid,note text,lesson text);
    create table support_tickets(user_id uuid,status text);
    create table ai_insights(user_id uuid,type text);
    create table marketing_contacts(id uuid,user_id uuid,email text,suppressed boolean,topics text[]);
    create table marketing_welcomes(contact_id uuid,started_at timestamptz);
    create table marketing_events(email_id text,received_at timestamptz,kind text,broadcast_id text);`);
  await db.exec(sql('20261203_email_delivery'));
  await db.exec(sql('20261212_email_operations'));
  for (let i=0;i<2;i++) await db.exec(sql('20261216_journal_tips'));
  await db.exec(`insert into auth.users values('${u}','reader@example.test',now(),null,null,now()-interval '2 days');
    insert into accounts(id,user_id) values('${a}','${u}');
    insert into journal_tip_preferences(user_id,account_id,address_hash,zone,last_seen)
      values('${u}','${a}',encode(sha256(convert_to('reader@example.test','UTF8')),'hex'),
      (select name from pg_timezone_names where extract(hour from now() at time zone name)=10 limit 1),now()-interval '2 days');`);
  for(let i=0;i<2;i++)await db.exec(sql('20261220_requested_journal_reminders'));
  assert.deepEqual(await one('select reminder_kinds from journal_tip_preferences'),[]);
  await assert.rejects(db.exec("update journal_tip_preferences set reminder_kinds=array['upsell']"),/constraint/);
  for(const role of ['anon','authenticated']){
    await db.exec('set role '+role);
    for(const query of ['select * from journal_tip_preferences','select * from journal_tip_log',
      'select claim_journal_tip_checks()',`select journal_tip_snapshot('${u}')`,`select journal_tip_visit('${u}')`,
      `select reserve_journal_tip('${u}','{}','note')`]) await assert.rejects(db.exec(query),/permission denied/);
    await db.exec('reset role');
  }
  const inspect=()=>one("select journal_tip_snapshot($1)",[u]);
  const reserve=s=>one("select reserve_journal_tip($1,$2,'note')",[u,JSON.stringify(s)]);
  assert.equal(await inspect(),null);
  await db.exec("update journal_tip_preferences set enabled=true; set role service_role");
  assert.equal(await one('select claim_journal_tip_checks()'),u);
  assert.equal(await one('select count(*) from claim_journal_tip_checks()'),0);
  const first=await inspect();
  assert.equal(first.history,false);
  await one('select journal_tip_visit($1)',[u]);
  assert.equal(await reserve(first),null);
  await db.exec(`reset role; insert into trades(id,user_id,account_id) values('${a}','${u}','${a}');
    select journal_tip_visit('${u}','${a}',true);`);
  const trade=await inspect();
  assert.equal(trade.missing,1);
  await db.exec(`insert into journal_entries values('${a}','${u}','reviewed',null)`);
  assert.equal(await reserve(trade),null);
  for (const [start,end] of [
    ["update accounts set is_archived=true","update accounts set is_archived=false"],
    ["update auth.users set email='new@example.test'","update auth.users set email='reader@example.test'"],
    [`insert into support_tickets values('${u}','open')`,"delete from support_tickets"],
    ["insert into email_blocks select address_hash,'email.bounced',now() from journal_tip_preferences","delete from email_blocks"],
    ["insert into marketing_contacts values(gen_random_uuid(),null,'reader@example.test',true,'{}')","delete from marketing_contacts"],
    ["update journal_tip_preferences set pause_until=now()+interval '1 day'","update journal_tip_preferences set pause_until=null"],
    ["insert into email_outbox(logical_key,user_id,address_hash,kind,payload) values('trial/test','"+u+"','test','trial','{}')","delete from email_outbox"]
  ]){
    if(start.includes('email_outbox')) await db.exec(sql('20261214_requested_trial_reminder'));
    await db.exec(start); assert.equal(await inspect(),null,start); await db.exec(end);
  }
  await db.exec("set role service_role");
  const fresh=await inspect();
  assert.equal(fresh.missing,0);
  assert.ok(await reserve(fresh));
  assert.equal(await reserve(fresh),null);
  assert.equal(await inspect(),null);
  await db.exec("reset role;update journal_tip_log set reserved_at=now()-interval '4 days';insert into marketing_contacts values(gen_random_uuid(),null,'reader@example.test',false,'{insights}')");
  assert.equal(await inspect(),null);
  await db.exec("delete from marketing_contacts; select reserve_app_mail(i::text,'a','weekly') from generate_series(1,75) i");
  assert.equal(await one("select reserve_app_mail('t','a','journal-tip')"),'budget');
  assert.equal(await one("select reserve_app_mail('r','a','receipt')"),'ok');
  const final=await inspect();
  await db.exec('update journal_tip_preferences set enabled=false');
  assert.equal(await reserve(final),null);
  await db.close();
  console.log('PASS journal tips migration, roles, stale state, cooldowns, opt-out and quota');
})().catch(e=>{console.error(e.message,e.position,e.where);process.exitCode=1});
