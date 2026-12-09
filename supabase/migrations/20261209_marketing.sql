-- Owner-applied pilot. Only the server role can read audience or consent records.
create table if not exists public.marketing_contacts (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email=lower(trim(email))),
  user_id uuid references auth.users(id) on delete cascade,
  topics text[] not null default '{}' check (topics <@ array['insights','education','updates','blog','offers','partners']),
  suppressed boolean not null default false,
  source text not null,
  revision uuid not null default gen_random_uuid(),
  changed_at timestamptz not null default now()
);
create table if not exists public.marketing_consent (
  id bigint generated always as identity primary key,
  contact_id uuid not null references public.marketing_contacts(id) on delete cascade,
  topics text[] not null, source text not null, suppressed boolean not null,
  notice text not null default '2026-12-v1', recorded_at timestamptz not null default now()
);
create table if not exists public.marketing_confirmations (
  token_hash text primary key, email text not null, client_hash text not null,
  created_at timestamptz not null default now(), consumed boolean not null default false
);
create index if not exists marketing_confirmation_time on public.marketing_confirmations(created_at);
create table if not exists public.marketing_campaigns (
  id uuid primary key default gen_random_uuid(), created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(), subject text not null, body text not null,
  topic text not null, segment text not null, target text not null,
  state text not null default 'draft' check (state in ('draft','scheduled','working','paused','cancelled','submitted','review')),
  due_at timestamptz, approved_at timestamptz, audience jsonb not null default '{}',
  segment_id text, broadcast_id text, synced uuid[] not null default '{}',
  error_code text, lease uuid, lease_until timestamptz, submitted_at timestamptz
);
alter table public.marketing_campaigns add column if not exists selection uuid[];
create table if not exists public.marketing_events (
  event_id text primary key, broadcast_id text, email_id text, kind text not null,
  received_at timestamptz not null default now()
);
create index if not exists marketing_broadcast_events on public.marketing_events(broadcast_id,kind);
create or replace view public.marketing_metrics with (security_invoker=true) as
select broadcast_id, count(distinct email_id) filter(where kind='email.delivered') delivered,
  count(distinct email_id) filter(where kind='email.clicked') clicked,
  count(distinct email_id) filter(where kind='email.bounced') bounced,
  count(distinct email_id) filter(where kind='email.complained') complained
from public.marketing_events where broadcast_id is not null group by broadcast_id;
revoke all on public.marketing_metrics from public, anon, authenticated;
grant select on public.marketing_metrics to service_role;
create table if not exists public.marketing_quota (
  month date not null, email_hash text not null, primary key(month,email_hash)
);
do $$ declare t text; begin
  foreach t in array array['marketing_contacts','marketing_consent','marketing_confirmations','marketing_campaigns','marketing_quota','marketing_events'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from public, anon, authenticated', t);
    execute format('grant select, insert, update on public.%I to service_role', t);
  end loop;
end $$;
revoke update,insert on public.marketing_consent from service_role;

create or replace function public.marketing_record_consent() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if tg_op='UPDATE' then
    new.revision=gen_random_uuid(); new.changed_at=now();
    update public.marketing_confirmations set consumed=true where email=new.email and not consumed;
  end if;
  return new;
end $$;
drop trigger if exists marketing_revision on public.marketing_contacts;
create trigger marketing_revision before update on public.marketing_contacts
for each row execute function public.marketing_record_consent();

create or replace function public.marketing_audit() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  insert into public.marketing_consent(contact_id,topics,source,suppressed)
  values(new.id,new.topics,new.source,new.suppressed);
  return new;
end $$;
drop trigger if exists marketing_log on public.marketing_contacts;
create trigger marketing_log after insert or update on public.marketing_contacts
for each row execute function public.marketing_audit();

create or replace function public.marketing_request(addr text, client_key text, digest text) returns boolean
language plpgsql security definer set search_path='' as $$
begin
  perform pg_advisory_xact_lock(921731);
  delete from public.marketing_confirmations where created_at < now()-interval '2 days';
  if exists(select from public.marketing_contacts where email=addr and (suppressed or 'insights'=any(topics)))
    or exists(select from public.marketing_confirmations where email=addr and created_at>now()-interval '30 minutes')
    or (select count(*) from public.marketing_confirmations where client_hash=client_key and created_at>now()-interval '1 hour')>=5
    or (select count(*) from public.marketing_confirmations where created_at>=date_trunc('day',now() at time zone 'UTC') at time zone 'UTC')>=20
  then return false; end if;
  insert into public.marketing_confirmations(email,client_hash,token_hash) values(addr,client_key,digest);
  return true;
end $$;

create or replace function public.marketing_confirm(digest text) returns boolean
language plpgsql security definer set search_path='' as $$
declare addr text;
begin
  update public.marketing_confirmations set consumed=true
    where token_hash=digest and not consumed and created_at>now()-interval '24 hours' returning email into addr;
  if addr is null then return false; end if;
  insert into public.marketing_contacts(email,topics,source) values(addr,array['insights'],'footer-confirmed')
    on conflict(email) do update set topics=array_append(marketing_contacts.topics,'insights'),source='footer-confirmed'
    where not marketing_contacts.suppressed and not ('insights'=any(marketing_contacts.topics));
  return found;
end $$;

-- Only aggregate activity timestamps leave the database. Never expose trade or journal content.
create or replace function public.marketing_audience()
returns table(id uuid,email text,topics text[],revision uuid,changed_at timestamptz,source text,
  registered boolean, paid boolean, trial_until timestamptz, cancelled boolean,
  last_activity timestamptz, has_trade boolean, partner boolean, tool boolean, suppressed boolean)
language sql stable security definer set search_path='' as $$
  select c.id,c.email,c.topics,c.revision,c.changed_at,c.source,u.id is not null,
    coalesce(s.razorpay_subscription_id is not null and s.status in ('active','authenticated'),false),
    s.trial_ends_at,coalesce(s.status='cancelled',false),
    greatest(u.created_at,u.last_sign_in_at,tr.latest),tr.latest is not null,
    exists(select from public.affiliates a where a.user_id=u.id and a.status='approved'),
    exists(select from public.tool_leads l where lower(l.email)=c.email and l.verified),
    c.suppressed or (c.user_id is not null and u.id is null) or coalesce(u.banned_until>now(),false)
  from public.marketing_contacts c
  left join auth.users u on lower(u.email)=c.email and u.email_confirmed_at is not null
    and (c.user_id is null or u.id=c.user_id) and u.deleted_at is null
  left join lateral (select * from public.subscriptions where user_id=u.id order by created_at desc limit 1) s on true
  left join lateral (select max(created_at) latest from public.trades where user_id=u.id) tr on true
  order by c.id
$$;

create or replace function public.marketing_claim() returns setof public.marketing_campaigns
language plpgsql security definer set search_path='' as $$
begin
  perform pg_advisory_xact_lock(921732);
  update public.marketing_campaigns set state='review',error_code='interrupted',lease=null
    where state='working' and lease_until<now();
  if exists(select from public.marketing_campaigns where state='working') then return; end if;
  return query update public.marketing_campaigns set state='working',lease=gen_random_uuid(),lease_until=now()+interval '3 minutes'
    where id=(select id from public.marketing_campaigns where state='scheduled' and due_at<=now()
      order by due_at limit 1 for update skip locked) returning *;
end $$;
do $$ declare f regprocedure; begin
  foreach f in array array['public.marketing_request(text,text,text)'::regprocedure,
    'public.marketing_confirm(text)'::regprocedure,'public.marketing_audience()'::regprocedure,
    'public.marketing_claim()'::regprocedure,'public.marketing_record_consent()'::regprocedure,
    'public.marketing_audit()'::regprocedure] loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end $$;
notify pgrst, 'reload schema';
