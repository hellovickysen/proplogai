-- Separate outbox so alert attempts never alter customer state or order revisions.
-- Alert jobs contain references only. Resolve customer details immediately before sending.
create table if not exists public.redwick_admin_alerts (
  id uuid primary key default gen_random_uuid(),
  payment_id text not null references public.redwick_orders(payment_id) on delete cascade,
  kind text not null check(kind in ('purchase','pending12','pending24','expiry','support')),
  occurrence bigint not null,
  due_at timestamptz not null,
  next_attempt timestamptz,
  state text not null default 'queued' check(state in ('queued','sending','accepted','skipped','failed','suppressed','uncertain')),
  attempts integer not null default 0,
  first_attempt timestamptz,
  provider_id text,
  reason text,
  unique(payment_id,kind,occurrence)
);
create index if not exists redwick_admin_due on public.redwick_admin_alerts(next_attempt)
  where state in ('queued','sending');
alter table public.redwick_admin_alerts enable row level security;
revoke all on public.redwick_admin_alerts from public,anon,authenticated,service_role;
grant select on public.redwick_admin_alerts to service_role;
grant update(state,attempts,first_attempt,next_attempt,provider_id,reason) on public.redwick_admin_alerts to service_role;

create or replace function public.redwick_queue_admin_alerts()
returns trigger language plpgsql security definer set search_path='' as $$
declare
  d jsonb:=new.doc;
  stage text:=d->>'stage';
  prev jsonb:='{}'::jsonb;
  base timestamptz;
  finish bigint;
begin
  if tg_op='UPDATE' then prev:=old.doc; end if;
  if stage in ('held','expired','converted') then
    update public.redwick_admin_alerts set state='skipped',next_attempt=null,reason=stage
      where payment_id=new.payment_id and state='queued';
    return new;
  end if;

  -- No backfill or duplicate purchase receipt for manually imported history.
  if tg_op='INSERT' and d->>'manual' is distinct from 'true'
     and stage in ('review','username','verify','ready') then
    base:=least(now(),coalesce(to_timestamp((d->>'paidAt')::bigint/1000.0),now()));
    insert into public.redwick_admin_alerts(payment_id,kind,occurrence,due_at,next_attempt)
      select new.payment_id,k,0,at_time,at_time from (values
        ('purchase',now()),('pending12',base+interval '12 hours'),('pending24',base+interval '24 hours')
      ) as jobs(k,at_time) on conflict do nothing;
  end if;

  if stage='active' and prev->>'stage' is distinct from 'active' then
    update public.redwick_admin_alerts set state='skipped',next_attempt=null,reason='Access granted'
      where payment_id=new.payment_id and state='queued' and kind in ('pending12','pending24');
  end if;
  if stage='active' and d->>'plan'='trial' and d->>'ends' is distinct from prev->>'ends' then
    finish:=(d->>'ends')::bigint;
    update public.redwick_admin_alerts set state='skipped',next_attempt=null,reason='Trial end changed'
      where payment_id=new.payment_id and state='queued' and kind='expiry';
    if finish is not null then
      insert into public.redwick_admin_alerts(payment_id,kind,occurrence,due_at,next_attempt)
        values(new.payment_id,'expiry',finish,to_timestamp(finish/1000.0),to_timestamp(finish/1000.0))
        on conflict do nothing;
    end if;
  end if;
  if stage='active' and d->>'setup' is distinct from prev->>'setup' then
    if d->>'setup'='help' then
      insert into public.redwick_admin_alerts(payment_id,kind,occurrence,due_at,next_attempt)
        values(new.payment_id,'support',new.version,now(),now()) on conflict do nothing;
    else
      update public.redwick_admin_alerts set state='skipped',next_attempt=null,reason='Setup resolved'
        where payment_id=new.payment_id and state='queued' and kind='support';
    end if;
  end if;
  return new;
end $$;
revoke all on function public.redwick_queue_admin_alerts() from public,anon,authenticated,service_role;
drop trigger if exists redwick_admin_alerts_change on public.redwick_orders;
create trigger redwick_admin_alerts_change after insert or update of doc on public.redwick_orders
  for each row execute function public.redwick_queue_admin_alerts();

-- Keep the one existing RedWick scheduler and single-use ticket.
create or replace function public.tick_redwick_worker(probe boolean default false, launching boolean default false)
returns bigint language plpgsql security invoker set search_path='' as $$
declare ticket text:=replace(gen_random_uuid()::text||gen_random_uuid()::text,'-',''); rid bigint;
begin
  if not pg_try_advisory_xact_lock(921773) then return null; end if;
  delete from public.redwick_ticks where issued_at<now()-interval '7 days';
  if not probe and not exists(select from public.redwick_orders where next_due<=now())
    and not exists(select from public.redwick_admin_alerts where state in ('queued','sending') and next_attempt<=now())
  then return null; end if;
  select net.http_post(url:='https://proplogai.com/api/cron/redwick',
    headers:=jsonb_build_object('Authorization','Bearer '||ticket),timeout_milliseconds:=60000) into rid;
  insert into public.redwick_ticks(digest,request_id) values(encode(sha256(convert_to(ticket,'UTF8')),'hex'),rid);
  return rid;
end $$;
revoke all on function public.tick_redwick_worker(boolean,boolean) from public,anon,authenticated,service_role;
notify pgrst,'reload schema';
