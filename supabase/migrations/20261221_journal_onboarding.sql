-- New signups see dashboard reminders without an email subscription or an auth trigger.
create table if not exists public.journal_onboarding_launch (
  id smallint primary key check (id=1), launched_at timestamptz not null default now()
);
insert into public.journal_onboarding_launch(id) values(1) on conflict do nothing;
create table if not exists public.journal_onboarding (
  user_id uuid primary key references auth.users(id) on delete cascade,
  in_app boolean not null default true,
  decision text check(decision in ('all-six-v1','later')),
  decided_at timestamptz,
  check((decision is null)=(decided_at is null))
);
alter table public.journal_onboarding_launch enable row level security;
alter table public.journal_onboarding enable row level security;
revoke all on public.journal_onboarding, public.journal_onboarding_launch from public,anon,authenticated,service_role;

create or replace function public.journal_onboarding_state(uid uuid)
returns jsonb language sql stable security definer set search_path='' as $$
  select jsonb_build_object(
    'inApp', coalesce(o.in_app,true),
    'newSignup', u.created_at>=l.launched_at,
    'offer', u.created_at>=l.launched_at and u.email_confirmed_at is not null
      and u.email is not null and o.decision is null
      and not exists(select from public.journal_tip_preferences p where p.user_id=u.id)
      and not exists(select from public.email_blocks b where b.address_hash=encode(sha256(convert_to(lower(trim(u.email)),'UTF8')),'hex'))
      and not exists(select from public.marketing_contacts c where c.email=lower(trim(u.email))
        and (c.suppressed or (c.user_id is not null and c.user_id<>u.id))))
  from auth.users u cross join public.journal_onboarding_launch l
  left join public.journal_onboarding o on o.user_id=u.id
  where u.id=uid and u.deleted_at is null and coalesce(u.banned_until,'-infinity')<=now()
$$;

-- The caller authenticates the session and verifies the effective account.
-- Serialize decisions across tabs. A stale card must never override Settings or opt-out.
create or replace function public.journal_onboarding_choose(uid uuid, choice text, account uuid, zone_name text, expected_hash text)
returns boolean language plpgsql security definer set search_path='' as $$
declare state jsonb;
begin
  if choice is null or choice not in ('app-on','app-off','later','all-six-v1') then return false; end if;
  perform pg_advisory_xact_lock(hashtextextended(uid::text,921740));
  state:=public.journal_onboarding_state(uid);
  if state is null then return false; end if;
  if choice in ('app-on','app-off') then
    insert into public.journal_onboarding(user_id,in_app) values(uid,choice='app-on')
      on conflict(user_id) do update set in_app=excluded.in_app;
    return true;
  end if;
  if (state->>'offer')::boolean is not true then return false; end if;
  if choice='all-six-v1' then
    if not exists(select from public.accounts a join auth.users u on u.id=a.user_id
      where u.id=uid and a.id=account and not a.is_archived and u.email_confirmed_at is not null
      and expected_hash=encode(sha256(convert_to(lower(trim(u.email)),'UTF8')),'hex'))
      or not exists(select from pg_timezone_names where name=zone_name) then return false; end if;
    insert into public.journal_tip_preferences(user_id,account_id,address_hash,zone,enabled,frequent,last_seen,reminder_kinds)
      values(uid,account,expected_hash,zone_name,true,true,now(),array['start','note','coach','help','resume','return'])
      on conflict(user_id) do nothing;
    if not found then return false; end if;
  end if;
  insert into public.journal_onboarding(user_id,decision,decided_at) values(uid,choice,now())
    on conflict(user_id) do update set decision=excluded.decision,decided_at=excluded.decided_at;
  return true;
end $$;
revoke all on function public.journal_onboarding_state(uuid), public.journal_onboarding_choose(uuid,text,uuid,text,text) from public,anon,authenticated;
grant execute on function public.journal_onboarding_state(uuid), public.journal_onboarding_choose(uuid,text,uuid,text,text) to service_role;
notify pgrst,'reload schema';
