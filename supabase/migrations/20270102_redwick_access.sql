-- RedWick fulfilment. The aggregate includes a small per-order outbox.
-- A revision check protects simultaneous portal, admin and scheduler writes.
create table if not exists public.redwick_orders(
  payment_id text primary key,
  version integer not null default 1,
  portal uuid unique not null default gen_random_uuid(),
  doc jsonb not null check(doc->>'id'=payment_id),
  next_due timestamptz,
  updated_at timestamptz not null default now()
);
create unique index if not exists redwick_subscription_once on public.redwick_orders((doc->>'subscription'))
  where doc->>'subscription' is not null;
create index if not exists redwick_due on public.redwick_orders(next_due) where next_due is not null;
create index if not exists redwick_buyer on public.redwick_orders((doc->>'email'));
create table if not exists public.redwick_payment_events(
  payment_id text not null, kind text not null, recorded_at timestamptz not null default now(),
  primary key(payment_id,kind)
);
alter table public.redwick_orders enable row level security;
alter table public.redwick_payment_events enable row level security;
revoke all on public.redwick_orders,public.redwick_payment_events from public,anon,authenticated,service_role;
grant select on public.redwick_orders to service_role;

-- Serialize the two directions of checkout matching, including a username
-- supplied later in the portal and a trial webhook arriving out of order.
create or replace function public.redwick_match_trial()
returns trigger language plpgsql security definer set search_path='' as $$
begin
  if new.doc->>'plan'='trial' and new.doc->>'stage' in ('verify','username','ready','active','expired') and
    exists(select from public.redwick_orders p where p.doc->>'plan'<>'trial'
      and (p.doc->>'email'=new.doc->>'email' or lower(p.doc->>'username')=lower(new.doc->>'username'))) then
    new.doc:=new.doc||jsonb_build_object('stage','held','reason','Possible subscription. Verify access.');
    new.next_due:=null;
  end if;
  return new;
end $$;
revoke all on function public.redwick_match_trial() from public,anon,authenticated;
drop trigger if exists redwick_match_trial on public.redwick_orders;
create trigger redwick_match_trial before insert or update on public.redwick_orders
  for each row execute function public.redwick_match_trial();

create or replace function public.redwick_record_payment(pid text, entry jsonb)
returns boolean language plpgsql security definer set search_path='' as $$
declare event_kind text:=case when entry is null then 'refund' else 'payment' end;
begin
  perform pg_advisory_xact_lock(913715);
  insert into public.redwick_payment_events(payment_id,kind) values(pid,event_kind) on conflict do nothing;
  if not found then
    -- A signed payment_link.paid can arrive after a generic capture. Only
    -- promote an untouched, unattributed trial. Never reopen manual holds.
    if entry->>'plan'='trial' and entry->>'verifiedSource'='true' and entry->>'stage' in ('username','verify') then
      update public.redwick_orders set doc=entry,version=version+1,next_due=now(),updated_at=now()
        where payment_id=pid and version=1 and doc->>'plan'='trial' and doc->>'stage'='review'
          and doc->>'reviewable'='true' and doc->>'verifiedSource'='false'
          and doc->>'amount'=entry->>'amount';
      return found;
    end if;
    return false;
  end if;
  if entry is null then
    update public.redwick_orders set doc=doc||jsonb_build_object('stage','held','reason','Refund reported. Check access.'),
      next_due=null,version=version+1,updated_at=now() where payment_id=pid;
    return found;
  end if;
  if exists(select from public.redwick_payment_events where payment_id=pid and kind='refund') then
    entry:=entry||jsonb_build_object('stage','held','reason','Refund preceded capture','mail','[]'::jsonb);
  end if;
  insert into public.redwick_orders(payment_id,doc,next_due)
    values(pid,entry,case when jsonb_array_length(entry->'mail')>0 then now() end) on conflict do nothing;
  if not found then return false; end if;
  -- Pause a matching trial on paid conversion. Leave ambiguous matches for the operator.
  if entry->>'plan'<>'trial' and entry->>'stage' in ('verify','username','ready') then
    update public.redwick_orders set doc=doc||jsonb_build_object('stage',
      case when lower(doc->>'username')=lower(entry->>'username') and doc->>'email'=entry->>'email'
      then 'converted' else 'held' end, 'reason','Subscription purchased. Reconcile access.'),
      next_due=null,version=version+1,updated_at=now()
    where doc->>'plan'='trial' and doc->>'stage' in ('username','verify','ready','active','expired')
      and (doc->>'email'=entry->>'email' or lower(doc->>'username')=lower(entry->>'username'));
  end if;
  return true;
end $$;

create or replace function public.redwick_save_order(pid text, prior integer, entry jsonb, due timestamptz)
returns boolean language plpgsql security definer set search_path='' as $$
begin
  perform pg_advisory_xact_lock(913715);
  update public.redwick_orders set doc=entry,version=version+1,next_due=due,updated_at=now()
    where payment_id=pid and version=prior and doc->>'stage' not in ('held','converted')
      and doc->>'plan'=entry->>'plan' and doc->>'amount'=entry->>'amount'
      and doc->>'subscription' is not distinct from entry->>'subscription';
  return found;
end $$;
revoke all on function public.redwick_record_payment(text,jsonb),public.redwick_save_order(text,integer,jsonb,timestamptz)
  from public,anon,authenticated;
grant execute on function public.redwick_record_payment(text,jsonb),public.redwick_save_order(text,integer,jsonb,timestamptz)
  to service_role;

-- Keep the one existing RedWick scheduler and single-use ticket.
create or replace function public.tick_redwick_worker(probe boolean default false, launching boolean default false)
returns bigint language plpgsql security invoker set search_path='' as $$
declare ticket text:=replace(gen_random_uuid()::text||gen_random_uuid()::text,'-',''); rid bigint;
begin
  if not pg_try_advisory_xact_lock(921773) then return null; end if;
  delete from public.redwick_ticks where issued_at<now()-interval '7 days';
  if not probe and not exists(select from public.redwick_orders where next_due<=now()) then return null; end if;
  select net.http_post(url:='https://proplogai.com/api/cron/redwick',
    headers:=jsonb_build_object('Authorization','Bearer '||ticket),timeout_milliseconds:=60000) into rid;
  insert into public.redwick_ticks(digest,request_id) values(encode(sha256(convert_to(ticket,'UTF8')),'hex'),rid);
  return rid;
end $$;
revoke all on function public.tick_redwick_worker(boolean,boolean) from public,anon,authenticated,service_role;
notify pgrst,'reload schema';
