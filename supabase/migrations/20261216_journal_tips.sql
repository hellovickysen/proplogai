-- Optional journal tips. No backfill, triggers on trades, scheduler or sends.
create table if not exists public.journal_tip_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  account_id uuid not null references public.accounts(id) on delete cascade,
  address_hash text not null, zone text not null, frequent boolean not null default false,
  revision uuid not null unique default gen_random_uuid(),
  enabled boolean not null default false, changed_at timestamptz not null default now(),
  last_seen timestamptz, last_action timestamptz, manual_ids uuid[] not null default '{}',
  check_after timestamptz not null default now(), pause_until timestamptz,
  check (timezone(zone,changed_at) is not null and cardinality(manual_ids)<=5)
);
create index if not exists journal_tip_due on public.journal_tip_preferences(check_after) where enabled;
create table if not exists public.journal_tip_log (
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check(kind in ('start','note','coach','resume','help','return')),
  period uuid not null, reserved_at timestamptz not null default now(),
  state text not null default 'reserved' check(state in ('reserved','accepted','review','skipped')),
  primary key(user_id,kind,period)
);
create index if not exists journal_tip_history on public.journal_tip_log(user_id,reserved_at);
alter table public.journal_tip_preferences enable row level security;
alter table public.journal_tip_log enable row level security;
revoke all on public.journal_tip_preferences,public.journal_tip_log from public,anon,authenticated,service_role;
grant select,insert,update on public.journal_tip_preferences to service_role;
grant select,update(state) on public.journal_tip_log to service_role;

-- Only app-initiated saves can mark a trade as manually entered. Never track a URL or note.
create or replace function public.journal_tip_visit(uid uuid, manual uuid default null, meaningful boolean default false)
returns boolean language plpgsql security definer set search_path='' as $$
declare p public.journal_tip_preferences; back boolean;
begin
  select * into p from public.journal_tip_preferences where user_id=uid and enabled for update;
  if not found or p.pause_until>now() then return false; end if;
  if not exists(select from auth.users u join public.accounts a on a.user_id=u.id and a.id=p.account_id
    where u.id=uid and u.email_confirmed_at is not null and u.deleted_at is null and not a.is_archived
    and encode(sha256(convert_to(lower(trim(u.email)),'UTF8')),'hex')=p.address_hash) then return false; end if;
  if manual is not null and not exists(select from public.trades where id=manual and user_id=uid and account_id=p.account_id)
    then manual:=null; end if;
  back:=p.last_seen<=now()-interval '3 days';
  if manual is not null or meaningful or p.last_seen is null or p.last_seen<now()-interval '10 minutes' then
    update public.journal_tip_preferences set last_seen=now(),
      last_action=case when meaningful then now() else last_action end,
      manual_ids=case when manual is null or manual=any(manual_ids) then manual_ids
        else (array_prepend(manual,manual_ids))[1:5] end
    where user_id=uid;
  end if;
  return coalesce(back,false);
end $$;

-- Low priority. Rotate through small batches independently of billing and weekly reviews.
create or replace function public.claim_journal_tip_checks()
returns setof uuid language sql security definer set search_path='' as $$
  with due as (
    select user_id from public.journal_tip_preferences
    where enabled and last_seen is not null and check_after<=now()
      and coalesce(pause_until,'-infinity')<=now()
      and (now() at time zone zone)::time >= time '09:00'
      and (now() at time zone zone)::time < time '12:00'
    order by check_after,user_id limit 3 for update skip locked
  )
  update public.journal_tip_preferences p set check_after=now()+interval '6 hours'
    from due where p.user_id=due.user_id returning p.user_id
$$;

-- Only return facts needed to select copy. Suppress on an address, account or preference change.
create or replace function public.journal_tip_snapshot(uid uuid)
returns jsonb language sql stable security definer set search_path='' as $$
  select jsonb_build_object(
    'revision',p.revision,'account',p.account_id,'seen',p.last_seen,'action',p.last_action,
    'joined',u.created_at,'opted',p.changed_at,'frequent',p.frequent,
    'manual',cardinality(p.manual_ids),'trades',stats.n,'recent',stats.recent,
    'fresh',stats.manual_count,'missing',stats.missing,
    'history',exists(select from public.trades where user_id=uid),
    'reviewed',exists(select from public.ai_insights where user_id=uid and type='coach_report'),
    'done',coalesce((select jsonb_agg(kind order by kind) from public.journal_tip_log where user_id=uid
      and (kind in ('start','note','coach','help') or reserved_at>=p.last_seen)),'[]'::jsonb))
  from public.journal_tip_preferences p
  join auth.users u on u.id=p.user_id and u.email_confirmed_at is not null and u.deleted_at is null
    and coalesce(u.banned_until,'-infinity')<=now()
    and encode(sha256(convert_to(lower(trim(u.email)),'UTF8')),'hex')=p.address_hash
  join public.accounts a on a.id=p.account_id and a.user_id=uid and not a.is_archived
  left join public.marketing_contacts c on c.email=lower(trim(u.email))
  cross join lateral (
    select count(*) n, max(t.created_at) recent,
      count(*) filter(where t.id=any(p.manual_ids)) manual_count,
      count(*) filter(where t.id=any(p.manual_ids) and not exists(
        select from public.journal_entries j where j.trade_id=t.id and j.user_id=uid
          and (nullif(trim(j.note),'') is not null or nullif(trim(j.lesson),'') is not null))) missing
    from public.trades t where t.user_id=uid and t.account_id=p.account_id
  ) stats
  where p.user_id=uid and p.enabled and p.last_seen is not null and coalesce(p.pause_until,'-infinity')<=now()
    and (now() at time zone p.zone)::time >= time '09:00' and (now() at time zone p.zone)::time < time '12:00'
    and not coalesce(c.suppressed,false) and (c.user_id is null or c.user_id=uid)
    and not exists(select from public.email_blocks where address_hash=p.address_hash)
    and not exists(select from public.marketing_welcomes where contact_id=c.id and started_at>now()-interval '72 hours')
    and not exists(select from public.support_tickets where user_id=uid and status in ('open','in_progress'))
    and not exists(select from public.weekly_email_preferences where user_id=uid and enabled
      and extract(isodow from now() at time zone zone) in (7,1,2))
    and not exists(select from public.email_outbox where user_id=uid and kind='trial' and state in ('queued','working','accepted')
      and due_at between now()-interval '24 hours' and now()+interval '24 hours')
    and not exists(select from public.journal_tip_log where user_id=uid and reserved_at>now()-interval '72 hours')
    and (select count(*) from public.journal_tip_log where user_id=uid and reserved_at>now()-interval '7 days')
      < case when 'insights'=any(c.topics) then 1 else 2 end
$$;

-- Serialize final checks and consume the slot before provider submission. Ambiguous results require review.
create or replace function public.reserve_journal_tip(uid uuid,expected jsonb,tip text)
returns uuid language plpgsql security definer set search_path='' as $$
declare slot uuid:=gen_random_uuid();
begin
  perform 1 from public.journal_tip_preferences where user_id=uid and enabled for update;
  if not found or expected is null or public.journal_tip_snapshot(uid) is distinct from expected then return null; end if;
  insert into public.journal_tip_log(user_id,kind,period) values(uid,tip,slot);
  return slot;
end $$;
revoke all on function public.journal_tip_visit(uuid,uuid,boolean),public.claim_journal_tip_checks(),
  public.journal_tip_snapshot(uuid),public.reserve_journal_tip(uuid,jsonb,text) from public,anon,authenticated;
grant execute on function public.journal_tip_visit(uuid,uuid,boolean),public.claim_journal_tip_checks(),
  public.journal_tip_snapshot(uuid),public.reserve_journal_tip(uuid,jsonb,text) to service_role;

-- Journal tips share the lower optional-mail cap.
create or replace function public.reserve_app_mail(k text,recipient_hash text,category_in text)
returns text language plpgsql security definer set search_path='' as $$
declare n int; m int; optional boolean:=category_in in ('weekly','journal-tip','confirm','newsletter-welcome','coach','tool','trial');
begin
  perform pg_advisory_xact_lock(921734);
  if exists(select 1 from public.email_blocks where address_hash=recipient_hash and
    (reason in ('email.bounced','email.suppressed','email.complained') or optional)) then return 'suppressed'; end if;
  if exists(select 1 from public.email_attempts where key_hash=k) then return 'ok'; end if;
  select count(*) filter(where reserved_at>now()-interval '24 hours'),count(*) into n,m
    from public.email_attempts where reserved_at>now()-interval '31 days';
  if n>=(case when optional then 75 else 95 end) or m>=(case when optional then 2500 else 2900 end)
    then return 'budget'; end if;
  insert into public.email_attempts(key_hash,category) values(k,category_in);
  return 'ok';
end $$;
notify pgrst,'reload schema';
