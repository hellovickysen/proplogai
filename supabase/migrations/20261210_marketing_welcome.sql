-- A receipt for a new opt-in, never a backfill or a broadcast.
create table if not exists public.marketing_welcomes (
  contact_id uuid primary key references public.marketing_contacts(id) on delete cascade,
  optout_hash text not null unique,
  started_at timestamptz not null default now(),
  state text not null default 'claimed' check (state in ('claimed','submitted','review','skipped')),
  provider_id text
);
alter table public.marketing_welcomes enable row level security;
revoke all on public.marketing_welcomes from public, anon, authenticated, service_role;
grant select, update(state,provider_id) on public.marketing_welcomes to service_role;

create or replace function public.claim_newsletter_welcome(addr text, optout text)
returns uuid language plpgsql security definer set search_path='' as $$
declare cid uuid;
begin
  perform pg_advisory_xact_lock(921732);
  if optout is null or optout !~ '^[0-9a-f]{64}$' or
    (select count(*) from public.marketing_welcomes where started_at >=
      (date_trunc('day',now() at time zone 'UTC') at time zone 'UTC')) >= 20
    then return null; end if;
  insert into public.marketing_welcomes(contact_id,optout_hash)
  select c.id,optout from public.marketing_contacts c
  where c.email=addr and not c.suppressed and 'insights'=any(c.topics)
    and c.changed_at >= now()-interval '5 minutes'
    and c.source in ('footer-confirmed','verified-settings')
  on conflict(contact_id) do nothing returning contact_id into cid;
  return cid;
end $$;

create or replace function public.leave_newsletter(optout text)
returns void language sql security definer set search_path='' as $$
  update public.marketing_contacts c set topics=array_remove(c.topics,'insights'),source='welcome-unsubscribe'
  from public.marketing_welcomes w where w.optout_hash=optout and w.contact_id=c.id
    and not c.suppressed and 'insights'=any(c.topics);
$$;
revoke all on function public.claim_newsletter_welcome(text,text), public.leave_newsletter(text) from public, anon, authenticated;
grant execute on function public.claim_newsletter_welcome(text,text), public.leave_newsletter(text) to service_role;
