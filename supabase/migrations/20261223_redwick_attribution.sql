-- Record first signup attribution while preserving the existing signup, deduplication
-- and unsubscribe rules. Existing subscribers retain their original registration.
alter table public.redwick_waitlist
  add column if not exists campaign_source text,
  add column if not exists campaign_medium text,
  add column if not exists campaign_name text;

create or replace function public.join_redwick_waitlist_with_campaign(
  subscriber text, source_hash text, attribution_source text,
  attribution_medium text, attribution_campaign text
)
returns boolean language plpgsql security invoker set search_path = '' as $$
declare n integer;
begin
  delete from public.redwick_signup_limits where starts_at < now() - interval '1 hour';
  insert into public.redwick_signup_limits as limits values (source_hash,now(),1)
    on conflict on constraint redwick_signup_limits_pkey do update set hits = limits.hits+1
    returning hits into n;
  if n > 15 then return false; end if;
  insert into public.redwick_waitlist(email,campaign_source,campaign_medium,campaign_name)
    values(
      lower(trim(subscriber)),
      case when attribution_source ~ '^[a-z0-9][a-z0-9_.-]{0,63}$' then attribution_source end,
      case when attribution_medium ~ '^[a-z0-9][a-z0-9_.-]{0,63}$' then attribution_medium end,
      case when attribution_campaign ~ '^[a-z0-9][a-z0-9_.-]{0,63}$' then attribution_campaign end
    )
    on conflict(email) do nothing;
  return true;
end;
$$;
revoke all on function public.join_redwick_waitlist_with_campaign(text,text,text,text,text) from public, anon, authenticated;
grant execute on function public.join_redwick_waitlist_with_campaign(text,text,text,text,text) to service_role;

create or replace function public.join_redwick_waitlist(subscriber text, source_hash text)
returns boolean language sql security invoker set search_path = '' as $$
  select public.join_redwick_waitlist_with_campaign(subscriber,source_hash,null,null,null);
$$;
revoke all on function public.join_redwick_waitlist(text,text) from public, anon, authenticated;
grant execute on function public.join_redwick_waitlist(text,text) to service_role;

create or replace function public.redwick_campaign_totals()
returns table(source text, signups bigint, active bigint)
language sql stable security invoker set search_path = '' as $$
  select coalesce(w.campaign_source,'untracked'), count(*),
    count(*) filter (where w.unsubscribed_at is null)
  from public.redwick_waitlist w
  group by coalesce(w.campaign_source,'untracked')
  order by count(*) desc, coalesce(w.campaign_source,'untracked')
  limit 12;
$$;
revoke all on function public.redwick_campaign_totals() from public, anon, authenticated;
grant execute on function public.redwick_campaign_totals() to service_role;
notify pgrst, 'reload schema';
