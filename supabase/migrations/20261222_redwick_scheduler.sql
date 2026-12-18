-- Supabase pg_cron and pg_net are already installed for PropLogAI service mail.
create table public.redwick_ticks (
  digest text primary key, request_id bigint not null, issued_at timestamptz not null default now(), consumed_at timestamptz
);
alter table public.redwick_ticks enable row level security;
revoke all on public.redwick_ticks from public,anon,authenticated,service_role;

create function public.consume_redwick_tick(ticket text)
returns boolean language plpgsql security definer set search_path='' as $$
begin
  update public.redwick_ticks set consumed_at=now()
    where digest=encode(sha256(convert_to(ticket,'UTF8')),'hex')
      and consumed_at is null and issued_at > now()-interval '90 seconds';
  return found;
end $$;
revoke all on function public.consume_redwick_tick(text) from public,anon,authenticated;
grant execute on function public.consume_redwick_tick(text) to service_role;

create function public.tick_redwick_worker(probe boolean default false, launching boolean default false)
returns bigint language plpgsql security invoker set search_path='' as $$
declare ticket text:=replace(gen_random_uuid()::text||gen_random_uuid()::text,'-',''); rid bigint;
begin
  if not pg_try_advisory_xact_lock(921773) then return null; end if;
  delete from public.redwick_ticks where issued_at<now()-interval '7 days';
  if not probe and not exists (
    select 1 from public.redwick_waitlist where unsubscribed_at is null and launch_id is null
      and (launching or (welcome_id is null and job is distinct from 'launch'))
      and next_attempt<=now()
      and (job is null or (launching and job='welcome') or
        (attempts<6 and first_attempt>now()-interval '23 hours'))
  ) then return null; end if;
  select net.http_post(url:='https://proplogai.com/api/cron/redwick',
    headers:=jsonb_build_object('Authorization','Bearer '||ticket),timeout_milliseconds:=60000) into rid;
  insert into public.redwick_ticks(digest,request_id) values(encode(sha256(convert_to(ticket,'UTF8')),'hex'),rid);
  return rid;
end $$;
revoke all on function public.tick_redwick_worker(boolean,boolean) from public,anon,authenticated,service_role;
notify pgrst,'reload schema';
