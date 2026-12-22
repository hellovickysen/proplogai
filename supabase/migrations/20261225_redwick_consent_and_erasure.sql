-- Existing signups retain the original launch-only scope. New consent is recorded on first signup.
alter table public.redwick_waitlist
  add column if not exists marketing_scope text not null default 'launch_only'
  check (marketing_scope in ('launch_only','updates_v1'));

-- Restricted suppression hashes let support erase identifiable waitlist records without restarting mail.
create table if not exists public.redwick_erased_addresses (
  address_hash text primary key,
  erased_at timestamptz not null default now()
);
alter table public.redwick_erased_addresses enable row level security;
revoke all on public.redwick_erased_addresses from public, anon, authenticated, service_role;
grant select on public.redwick_erased_addresses to service_role;

create or replace function public.join_redwick_waitlist_with_consent(
  subscriber text, source_hash text, attribution_source text,
  attribution_medium text, attribution_campaign text, consent_scope text
)
returns boolean language plpgsql security invoker set search_path = '' as $$
declare n integer; normalized text := lower(trim(subscriber));
begin
  delete from public.redwick_signup_limits where starts_at < now() - interval '1 hour';
  insert into public.redwick_signup_limits as limits values (source_hash,now(),1)
    on conflict on constraint redwick_signup_limits_pkey do update set hits = limits.hits+1
    returning hits into n;
  if n > 15 then return false; end if;
  perform pg_advisory_xact_lock(hashtextextended('redwick:'||normalized,0));
  if exists(select 1 from public.redwick_erased_addresses
    where address_hash=encode(sha256(convert_to(normalized,'UTF8')),'hex')) then return true; end if;
  insert into public.redwick_waitlist(email,campaign_source,campaign_medium,campaign_name,marketing_scope)
    values(
      normalized,
      case when attribution_source ~ '^[a-z0-9][a-z0-9_.-]{0,63}$' then attribution_source end,
      case when attribution_medium ~ '^[a-z0-9][a-z0-9_.-]{0,63}$' then attribution_medium end,
      case when attribution_campaign ~ '^[a-z0-9][a-z0-9_.-]{0,63}$' then attribution_campaign end,
      case when consent_scope='updates_v1' then 'updates_v1' else 'launch_only' end
    )
    on conflict(email) do nothing;
  return true;
end;
$$;
revoke all on function public.join_redwick_waitlist_with_consent(text,text,text,text,text,text) from public,anon,authenticated;
grant execute on function public.join_redwick_waitlist_with_consent(text,text,text,text,text,text) to service_role;

-- Preserve existing API clients and the original registration scope.
create or replace function public.join_redwick_waitlist_with_campaign(
  subscriber text, source_hash text, attribution_source text,
  attribution_medium text, attribution_campaign text
)
returns boolean language sql security invoker set search_path = '' as $$
  select public.join_redwick_waitlist_with_consent(subscriber,source_hash,attribution_source,
    attribution_medium,attribution_campaign,'launch_only');
$$;
revoke all on function public.join_redwick_waitlist_with_campaign(text,text,text,text,text) from public,anon,authenticated;
grant execute on function public.join_redwick_waitlist_with_campaign(text,text,text,text,text) to service_role;

-- Database-owner-only operation. Run after verifying the request with the subscriber.
create or replace function public.erase_redwick_waitlist(subscriber text)
returns boolean language plpgsql security invoker set search_path='' as $$
declare normalized text:=lower(trim(subscriber));
begin
  if normalized is null or normalized !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
     or length(normalized)>254 then raise exception 'invalid address'; end if;
  perform pg_advisory_xact_lock(hashtextextended('redwick:'||normalized,0));
  insert into public.redwick_erased_addresses(address_hash)
    values(encode(sha256(convert_to(normalized,'UTF8')),'hex'))
    on conflict(address_hash) do nothing;
  delete from public.redwick_waitlist where email=normalized;
  return found;
end;
$$;
revoke all on function public.erase_redwick_waitlist(text) from public,anon,authenticated,service_role;
notify pgrst, 'reload schema';
