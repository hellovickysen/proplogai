-- No addresses, links, codes or message bodies in the delivery ledger.
create table if not exists public.email_attempts (
  key_hash text primary key, category text not null, reserved_at timestamptz not null default now(),
  provider_id text, result text not null default 'reserved'
);
create index if not exists email_attempts_time on public.email_attempts(reserved_at);
create table if not exists public.email_blocks (
  address_hash text primary key, reason text not null, recorded_at timestamptz not null default now()
);
create table if not exists public.email_ticks (
  digest text primary key, issued_at timestamptz not null default now(), request_id bigint, used_at timestamptz
);
alter table public.email_attempts enable row level security;
alter table public.email_blocks enable row level security;
alter table public.email_ticks enable row level security;
revoke all on public.email_attempts, public.email_blocks, public.email_ticks from public,anon,authenticated,service_role;
grant select,update(provider_id,result) on public.email_attempts to service_role;
grant select,insert,update on public.email_blocks to service_role;
grant select on public.email_ticks to service_role;

create or replace function public.reserve_app_mail(k text,recipient_hash text,category_in text)
returns text language plpgsql security definer set search_path='' as $$
declare n int; m int; optional boolean:=category_in in ('weekly','confirm','newsletter-welcome','coach','tool','trial');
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

create or replace function public.consume_email_tick(ticket text)
returns boolean language plpgsql security definer set search_path='' as $$
begin
  update public.email_ticks set used_at=now()
  where digest=encode(sha256(convert_to(ticket,'UTF8')),'hex') and used_at is null and issued_at>now()-interval '90 seconds';
  return found;
end $$;
revoke all on function public.reserve_app_mail(text,text,text),public.consume_email_tick(text) from public,anon,authenticated;
grant execute on function public.reserve_app_mail(text,text,text),public.consume_email_tick(text) to service_role;
create or replace view public.email_health with (security_invoker=true) as
select
  (select count(*) from public.email_attempts where reserved_at>now()-interval '24 hours') as attempts_day,
  (select count(*) from public.email_attempts where reserved_at>now()-interval '31 days') as attempts_month,
  (select count(*) from public.email_outbox where state in ('queued','working')) as pending,
  (select count(*) from public.email_outbox where state='failed') as failed_jobs,
  (select count(*) from public.email_attempts where reserved_at>now()-interval '24 hours'
     and result<>'accepted' and reserved_at<now()-interval '5 minutes') as unresolved,
  (select count(distinct email_id) from public.marketing_events where received_at>now()-interval '24 hours'
     and kind='email.delivered' and broadcast_id is null) as deliveries,
  (select count(*) from public.weekly_email_preferences where enabled) as weekly_readers;
revoke all on public.email_health from public,anon,authenticated;
grant select on public.email_health to service_role;
notify pgrst,'reload schema';
