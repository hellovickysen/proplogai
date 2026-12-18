-- Apply after 20261209_redwick_waitlist.sql. The signup itself is the durable queue.
alter table public.redwick_waitlist
  add column if not exists unsubscribe_token uuid not null default gen_random_uuid() unique,
  add column if not exists unsubscribed_at timestamptz,
  add column if not exists discount_code text not null default ('RW-' || upper(left(replace(gen_random_uuid()::text,'-',''),16))) unique,
  add column if not exists checkout_url text,
  add column if not exists offer_inr integer check (offer_inr between 1 and 19998),
  add column if not exists welcome_id text,
  add column if not exists launch_id text,
  add column if not exists welcome_at timestamptz,
  add column if not exists launch_at timestamptz,
  add column if not exists job text check (job in ('welcome','launch')),
  add column if not exists lease_id uuid,
  add column if not exists next_attempt timestamptz not null default now(),
  add column if not exists first_attempt timestamptz,
  add column if not exists attempts integer not null default 0,
  add column if not exists last_error text;

grant update on public.redwick_waitlist to service_role;
create index if not exists redwick_pending on public.redwick_waitlist(next_attempt,created_at)
  where unsubscribed_at is null and launch_id is null;

-- A fresh lease prevents concurrent workers and late acknowledgements from overwriting each other.
create or replace function public.claim_redwick_mail(kind text, cutoff timestamptz)
returns setof public.redwick_waitlist
language sql security invoker set search_path = '' as $$
  with candidate as (
    select email from public.redwick_waitlist
    where unsubscribed_at is null and launch_id is null
      and ((kind = 'welcome' and welcome_id is null and job is distinct from 'launch')
        or (kind = 'launch' and cutoff <= now() and created_at < cutoff))
      and (next_attempt <= now() or (kind = 'launch' and job = 'welcome' and lease_id is null))
      and (job is distinct from kind or (attempts < 6 and first_attempt > now() - interval '23 hours'))
    order by next_attempt, created_at, email
    limit 1 for update skip locked
  )
  update public.redwick_waitlist w set
    lease_id = gen_random_uuid(), next_attempt = now() + interval '2 minutes',
    first_attempt = case when job = kind then first_attempt else now() end,
    attempts = case when job = kind then attempts + 1 else 1 end,
    job = kind
  from candidate where w.email = candidate.email returning w.*;
$$;
revoke all on function public.claim_redwick_mail(text,timestamptz) from public, anon, authenticated;
grant execute on function public.claim_redwick_mail(text,timestamptz) to service_role;

-- Limit public submissions without retaining plaintext network addresses.
create table if not exists public.redwick_signup_limits (
  source_hash text primary key, starts_at timestamptz not null, hits integer not null
);
alter table public.redwick_signup_limits enable row level security;
revoke all on public.redwick_signup_limits from public, anon, authenticated;
grant select, insert, update, delete on public.redwick_signup_limits to service_role;

create or replace function public.join_redwick_waitlist(subscriber text, source_hash text)
returns boolean language plpgsql security invoker set search_path = '' as $$
declare n integer;
begin
  delete from public.redwick_signup_limits where starts_at < now() - interval '1 hour';
  insert into public.redwick_signup_limits as limits values (source_hash,now(),1)
    on conflict on constraint redwick_signup_limits_pkey do update set hits = limits.hits+1
    returning hits into n;
  if n > 15 then return false; end if;
  insert into public.redwick_waitlist(email) values(lower(trim(subscriber))) on conflict(email) do nothing;
  return true;
end;
$$;
revoke all on function public.join_redwick_waitlist(text,text) from public, anon, authenticated;
grant execute on function public.join_redwick_waitlist(text,text) to service_role;
