-- One in-app follow-up. No subscription or email is created by a trade or impression.
alter table public.journal_onboarding
  add column if not exists first_trade_prompt_at timestamptz,
  add column if not exists first_trade_shown_at timestamptz,
  add column if not exists first_trade_nonce uuid;
alter table public.journal_onboarding drop constraint if exists journal_onboarding_decision_check;
alter table public.journal_onboarding add constraint journal_onboarding_decision_check
  check (decision in ('all-six-v1','later','selected-v1','declined'));

-- Only the manual creation path calls this wrapper. Keep the existing visit logic
-- for subscribers. A skipped invitation records no trade details or identifiers.
create or replace function public.journal_trade_saved(uid uuid, manual uuid, meaningful boolean)
returns boolean language plpgsql security definer set search_path='' as $$
declare back boolean;
begin
  back:=public.journal_tip_visit(uid,manual,meaningful);
  update public.journal_onboarding o set first_trade_prompt_at=now()
    where o.user_id=uid and o.decision='later' and o.in_app and o.first_trade_prompt_at is null
    and not exists(select from public.journal_tip_preferences p where p.user_id=uid)
    and exists(select from public.trades t where t.user_id=uid and t.id=manual
      and t.created_at>=o.decided_at and t.created_at>=now()-interval '10 minutes')
    and not exists(select from public.trades t where t.user_id=uid and t.id<>manual);
  return back;
end $$;

create or replace function public.journal_onboarding_state(uid uuid)
returns jsonb language sql stable security definer set search_path='' as $$
  with eligible as (
    select o.*, u.created_at>=l.launched_at as fresh,
      u.created_at>=l.launched_at and u.email_confirmed_at is not null and u.email is not null
      and not exists(select from public.journal_tip_preferences p where p.user_id=u.id)
      and not exists(select from public.email_blocks b where b.address_hash=encode(sha256(convert_to(lower(trim(u.email)),'UTF8')),'hex'))
      and not exists(select from public.marketing_contacts c where c.email=lower(trim(u.email))
        and (c.suppressed or (c.user_id is not null and c.user_id<>u.id))) as allowed
    from auth.users u cross join public.journal_onboarding_launch l
    left join public.journal_onboarding o on o.user_id=u.id
    where u.id=uid and u.deleted_at is null and coalesce(u.banned_until,'-infinity')<=now()
  )
  select jsonb_build_object('inApp',coalesce(in_app,true),'newSignup',fresh,'offer',allowed and decision is null)
    || case when allowed and in_app and decision='later' and first_trade_prompt_at>now()-interval '24 hours'
       then jsonb_build_object('firstTrade',first_trade_shown_at is null)
       else '{}'::jsonb end
  from eligible
$$;

-- The visible, mounted client claims the invitation. Prefetches never consume it.
-- The nonce ties a response to that single impression, including across devices.
create or replace function public.journal_reminder_choice(uid uuid, choice text, account uuid,
  zone_name text, expected_hash text, kinds text[], nonce uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare state jsonb; token uuid; first_id uuid; followup boolean;
begin
  perform pg_advisory_xact_lock(hashtextextended(uid::text,921740));
  state:=public.journal_onboarding_state(uid);
  if state is null or choice is null or choice not in ('show','dismiss','enable') then return null; end if;
  followup:=choice<>'enable' or nonce is not null;
  if not exists(select from public.accounts a join auth.users u on u.id=a.user_id
    where a.user_id=uid and a.id=account and not a.is_archived and u.email_confirmed_at is not null
    and expected_hash=encode(sha256(convert_to(lower(trim(u.email)),'UTF8')),'hex')) then return null; end if;

  if followup then
    if not (state ? 'firstTrade') then return null; end if;
    select t.id into first_id from public.trades t join public.journal_onboarding o on o.user_id=t.user_id
      where t.user_id=uid and t.account_id=account and t.created_at between o.decided_at and o.first_trade_prompt_at
        and not exists(select from public.trades other where other.user_id=uid and other.id<>t.id);
    if first_id is null then return null; end if;
    if choice='show' then
      update public.journal_onboarding set first_trade_shown_at=now(),first_trade_nonce=gen_random_uuid()
        where user_id=uid and decision='later' and first_trade_shown_at is null and in_app
        returning first_trade_nonce into token;
      if not found then return null; end if;
      return jsonb_build_object('nonce',token);
    end if;
    if not exists(select from public.journal_onboarding where user_id=uid and first_trade_nonce=nonce)
      then return null; end if;
    if choice='dismiss' then
      update public.journal_onboarding set decision='declined',decided_at=now(),first_trade_nonce=null where user_id=uid;
      return jsonb_build_object('ok',true);
    end if;
  elsif (state->>'offer')::boolean is not true then return null;
  end if;

  if kinds is null or cardinality(kinds) not between 1 and 6
    or cardinality(kinds)<>(select count(distinct k) from unnest(kinds) k)
    or not kinds <@ array['start','note','coach','help','resume','return']::text[]
    or not exists(select from pg_timezone_names where name=zone_name) then return null; end if;
  insert into public.journal_tip_preferences(user_id,account_id,address_hash,zone,enabled,frequent,last_seen,
    reminder_kinds,manual_ids,last_action)
    values(uid,account,expected_hash,zone_name,true,'resume'=any(kinds),now(),kinds,
      case when followup then array[first_id] else '{}'::uuid[] end,
      case when followup then now() end)
    on conflict(user_id) do nothing;
  if not found then return null; end if;
  insert into public.journal_onboarding(user_id,decision,decided_at)
    values(uid,case when cardinality(kinds)=6 then 'all-six-v1' else 'selected-v1' end,now())
    on conflict(user_id) do update set decision=excluded.decision,decided_at=excluded.decided_at,first_trade_nonce=null;
  return jsonb_build_object('ok',true);
end $$;

revoke all on function public.journal_trade_saved(uuid,uuid,boolean),
  public.journal_reminder_choice(uuid,text,uuid,text,text,text[],uuid) from public,anon,authenticated;
grant execute on function public.journal_trade_saved(uuid,uuid,boolean),
  public.journal_reminder_choice(uuid,text,uuid,text,text,text[],uuid) to service_role;
notify pgrst,'reload schema';
