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
  for(let i=0;i<2;i++)await db.exec(sql('20261221_journal_onboarding'));
  const state=id=>one('select journal_onboarding_state($1)',[id]);
  const hash=require('node:crypto').createHash('sha256').update('signup@example.test').digest('hex');
  const choose=(id,choice,account=a,zone='Asia/Kolkata',expected=hash)=>
    one("select journal_onboarding_choose($1,$2,$3,$4,$5)",[id,choice,account,zone,expected]);
  for(const role of ['anon','authenticated']) {
    await db.exec('set role '+role);
    await assert.rejects(state(u),/permission denied/);
    await assert.rejects(choose(u,'later'),/permission denied/);
    await assert.rejects(db.exec('select * from journal_onboarding'),/permission denied/);
    await db.exec('reset role');
  }
  assert.equal((await state(u)).newSignup,false);
  assert.equal(await choose(u,'all-six-v1'),false);
  const freshId='00000000-0000-4000-8000-000000000003',primary='00000000-0000-4000-8000-000000000004';
  const laterId='00000000-0000-4000-8000-000000000005';
  await db.exec(`insert into auth.users values('${freshId}','signup@example.test',null,null,null,now()),
    ('${laterId}','later@example.test',now(),null,null,now());
    insert into accounts(id,user_id) values('${primary}','${freshId}');`);
  assert.equal((await state(freshId)).offer,false);
  await db.exec(`update auth.users set email_confirmed_at=now() where id='${freshId}';set role service_role`);
  assert.deepEqual(await state(freshId),{inApp:true,newSignup:true,offer:true});
  assert.equal(await choose(laterId,'later'),true);
  assert.equal((await state(laterId)).offer,false);
  assert.equal((await state(laterId)).inApp,true);
  assert.equal(await choose(laterId,'all-six-v1'),false);
  assert.equal(await choose(freshId,'all-six-v1',a),false);
  assert.equal(await choose(freshId,'all-six-v1',primary,'UTC','wrong'),false);
  assert.equal(await choose(freshId,'all-six-v1',primary,'Invalid/City'),false);
  assert.equal(await choose(freshId,'app-off'),true);
  assert.equal(await one('select count(*)::int from journal_tip_preferences where enabled'),0);
  assert.deepEqual(await state(freshId),{inApp:false,newSignup:true,offer:true});
  assert.equal(await choose(freshId,'all-six-v1',primary),true);
  assert.equal((await state(freshId)).inApp,false);
  assert.equal(await choose(freshId,'all-six-v1',primary),false);
  assert.equal(await choose(freshId,'later'),false);
  assert.equal(await choose(freshId,'app-on'),true);
  assert.deepEqual(await state(freshId),{inApp:true,newSignup:true,offer:false});
  assert.deepEqual(await one("select reminder_kinds from journal_tip_preferences where enabled and frequent and zone='Asia/Kolkata'"),
    ['start','note','coach','help','resume','return']);
  await db.exec("update journal_tip_preferences set enabled=false,reminder_kinds='{}'");
  assert.equal(await choose(freshId,'all-six-v1',primary),false);
  assert.equal(await one('select count(*)::int from journal_tip_preferences where enabled'),0);
  await db.exec('reset role');
  assert.equal(await one('select count(*)::int from marketing_contacts'),0);
  await db.exec(sql('20261221_journal_onboarding'));
  assert.equal((await state(freshId)).newSignup,true);
  assert.equal((await state(laterId)).offer,false);
  for(let i=0;i<2;i++) await db.exec(sql('20261224_first_trade_reminders'));
  const account='00000000-0000-4000-8000-000000000006';
  const firstTradeId='00000000-0000-4000-8000-000000000007';
  const emailHash=require('node:crypto').createHash('sha256').update('later@example.test').digest('hex');
  const pick=(choice,kinds=[],nonce=null,acct=account)=>one(
    "select journal_reminder_choice($1,$2,$3,'Asia/Kolkata',$4,$5,$6)",[laterId,choice,acct,emailHash,kinds,nonce]);
  const record=()=>one("select journal_trade_saved($1,$2,true)",[laterId,firstTradeId]);
  for(const role of ['anon','authenticated']) {
    await db.exec('set role '+role);
    await assert.rejects(pick('show'),/permission denied/);
    await assert.rejects(record(),/permission denied/);
    await db.exec('reset role');
  }
  await db.query('insert into accounts(id,user_id) values($1,$2)',[account,laterId]);
  assert.equal(await pick('show'),null);
  assert.equal(await pick('enable',['note']),null);
  await record();
  assert.equal((await state(laterId)).firstTrade,undefined);
  await db.query('insert into trades(id,user_id,account_id) values($1,$2,$3)',[firstTradeId,laterId,account]);
  assert.equal((await state(laterId)).firstTrade,undefined); // import alone
  await db.exec('set role service_role');
  await record();
  assert.equal((await state(laterId)).firstTrade,true);
  assert.equal(await pick('show',[],null,a),null);
  await db.exec('reset role');
  await db.exec('begin');
  await db.query("insert into trades(id,user_id,account_id) values(gen_random_uuid(),$1,$2)",[laterId,account]);
  assert.equal(await pick('show'),null);
  await db.exec('rollback; begin');
  await db.query("update journal_onboarding set in_app=false where user_id=$1",[laterId]);
  assert.equal(await pick('show'),null);
  await db.exec('rollback; begin');
  await db.query("insert into marketing_contacts values(gen_random_uuid(),$1,'later@example.test',true,'{}')",[laterId]);
  assert.equal(await pick('show'),null);
  await db.exec('rollback; set role service_role');
  const shown=await pick('show');
  assert.ok(shown.nonce);
  assert.equal(await pick('show'),null);
  await record();
  assert.equal((await state(laterId)).firstTrade,false);
  assert.equal(await one('select count(*)::int from journal_tip_preferences where enabled'),0);
  for(const bad of [[],['note','note'],['promo'],[null]])assert.equal(await pick('enable',bad,shown.nonce),null);
  assert.equal(await pick('enable',['note'],firstTradeId),null);
  assert.equal(await pick('enable',['note'],shown.nonce,a),null);
  await db.exec('reset role');
  await db.exec('begin');
  assert.deepEqual(await pick('dismiss',[],shown.nonce),{ok:true});
  assert.equal(await pick('enable',['note'],shown.nonce),null);
  assert.equal(await pick('show'),null);
  await db.exec('rollback; begin');
  await db.query("update journal_onboarding set first_trade_prompt_at=now()-interval '2 days' where user_id=$1",[laterId]);
  assert.equal(await pick('enable',['note'],shown.nonce),null);
  await db.exec('rollback; begin');
  await db.query("update journal_onboarding set decision=null,decided_at=null where user_id=$1",[laterId]);
  assert.deepEqual(await pick('enable',['start','note','coach','help','resume','return']),{ok:true});
  assert.equal(await one('select cardinality(reminder_kinds) from journal_tip_preferences where enabled'),6);
  assert.equal(await pick('enable',['note']),null);
  await db.exec('rollback; set role service_role');
  assert.deepEqual(await pick('enable',['note','coach'],shown.nonce),{ok:true});
  assert.deepEqual(await one('select reminder_kinds from journal_tip_preferences where enabled'),['note','coach']);
  assert.deepEqual(await one('select manual_ids from journal_tip_preferences where enabled'),[firstTradeId]);
  assert.equal(await pick('enable',['note'],shown.nonce),null);
  assert.equal(await pick('show'),null);
  await db.exec('reset role');
  assert.equal(await one('select count(*)::int from marketing_contacts'),0);
  await db.close();
  console.log('PASS journal tips migration, roles, stale state, cooldowns, opt-out and quota');
})().catch(e=>{console.error(e.message,e.position,e.where);process.exitCode=1});
