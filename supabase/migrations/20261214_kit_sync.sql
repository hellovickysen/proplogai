-- Kit calls use separate ticket digests. No Kit key is stored in the database.
create or replace function public.tick_kit_sync()
returns bigint language plpgsql security invoker set search_path='' as $$
declare
  ticket text:=replace(gen_random_uuid()::text||gen_random_uuid()::text,'-','');
  rid bigint;
begin
  if not pg_try_advisory_xact_lock(921736) then return null; end if;
  select net.http_post(url:='https://proplogai.com/api/cron/kit',
    headers:=jsonb_build_object('Authorization','Bearer '||ticket,'Content-Type','application/json'),
    body:='{}'::jsonb,timeout_milliseconds:=60000) into rid;
  insert into public.email_ticks(digest,request_id)
    values(encode(sha256(convert_to('kit/'||ticket,'UTF8')),'hex'),rid);
  return rid;
end $$;
revoke all on function public.tick_kit_sync() from public,anon,authenticated,service_role;
-- Enable the named job separately after successful first sync and idempotency check.
