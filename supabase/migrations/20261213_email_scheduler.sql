-- Restrict the network call to a fixed destination and a single-use, 90-second ticket.
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;
create or replace function public.tick_email_worker(probe boolean default false)
returns bigint language plpgsql security invoker set search_path='' as $$
declare ticket text:=replace(gen_random_uuid()::text||gen_random_uuid()::text,'-',''); rid bigint;
begin
  if not pg_try_advisory_xact_lock(921735) then return null; end if;
  delete from public.email_ticks where issued_at<now()-interval '7 days';
  if not probe and not exists(select 1 from public.email_outbox where state in ('queued','working') and due_at<=now())
    and not exists(select 1 from public.weekly_email_preferences p
      where enabled and extract(isodow from now() at time zone p.zone)=1
      and (now() at time zone p.zone)::time >= time '08:00' and (now() at time zone p.zone)::time < time '20:00'
      and not exists(select 1 from public.email_outbox j where j.logical_key='weekly/'||p.user_id||'/'||to_char(now() at time zone p.zone,'YYYY-MM-DD')))
    then return null; end if;
  select net.http_get(url:='https://proplogai.com/api/cron/email',
    headers:=jsonb_build_object('Authorization','Bearer '||ticket),timeout_milliseconds:=60000) into rid;
  insert into public.email_ticks(digest,request_id) values(encode(sha256(convert_to(ticket,'UTF8')),'hex'),rid);
  return rid;
end $$;
revoke all on function public.tick_email_worker(boolean) from public,anon,authenticated,service_role;
-- Start separately after a verified production probe.
