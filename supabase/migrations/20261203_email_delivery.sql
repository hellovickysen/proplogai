-- Owner-applied. No scheduler, recipients or sends are enabled by this migration.
create table if not exists public.weekly_email_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  enabled boolean not null default false,
  zone text not null,
  account_id text not null,
  address_hash text not null,
  unsubscribe_id uuid not null unique default gen_random_uuid(),
  changed_at timestamptz not null default now(),
  check (timezone(zone, changed_at) is not null)
);
create table if not exists public.email_outbox (
  logical_key text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  address_hash text not null,
  kind text not null check (kind in ('receipt','failed','cancel','weekly')),
  payload jsonb not null,
  state text not null default 'queued' check (state in ('queued','working','accepted','failed','skipped')),
  due_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  attempts integer not null default 0,
  lease uuid,
  provider_id text,
  error_code text
);
create index if not exists email_outbox_due on public.email_outbox(due_at) where state in ('queued','working');
alter table public.weekly_email_preferences enable row level security;
alter table public.email_outbox enable row level security;
revoke all on public.weekly_email_preferences, public.email_outbox from public, anon, authenticated;
grant select, insert, update on public.weekly_email_preferences, public.email_outbox to service_role;

create or replace function public.claim_email_jobs(weekly_enabled boolean, billing_enabled boolean)
returns setof public.email_outbox language plpgsql security invoker set search_path = public, pg_temp as $$
begin
  if weekly_enabled then
    insert into public.email_outbox(logical_key,user_id,address_hash,kind,payload)
    select 'weekly/' || p.user_id || '/' || to_char(t.local_now,'YYYY-MM-DD'),
      p.user_id,p.address_hash,'weekly',
      jsonb_build_object('monday',to_char(t.local_now,'YYYY-MM-DD'),'revision',p.unsubscribe_id)
    from public.weekly_email_preferences p
    cross join lateral (select now() at time zone p.zone as local_now) t
    where p.enabled and extract(isodow from t.local_now)=1
      and t.local_now::time >= time '08:00' and t.local_now::time < time '20:00'
      and (p.changed_at at time zone p.zone) < t.local_now::date + time '08:00'
    on conflict (logical_key) do nothing;
  end if;
  return query
    with batch as (
      select logical_key from public.email_outbox
      where state in ('queued','working') and due_at <= now()
        and case when kind='weekly' then weekly_enabled else billing_enabled end
      order by (kind='weekly'), due_at limit 5 for update skip locked
    )
    update public.email_outbox o set state='working', lease=gen_random_uuid(),
      attempts=o.attempts+1, due_at=now()+interval '3 minutes'
    from batch where o.logical_key=batch.logical_key returning o.*;
end $$;
revoke all on function public.claim_email_jobs(boolean,boolean) from public, anon, authenticated;
grant execute on function public.claim_email_jobs(boolean,boolean) to service_role;
notify pgrst, 'reload schema';
