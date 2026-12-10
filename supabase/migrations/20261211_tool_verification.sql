-- Keep verification history intact when a returning visitor requests a new challenge.
create table if not exists public.tool_code_requests (
  requested_at timestamptz not null default now(), address_key text not null, client_key text not null
);
alter table public.tool_code_requests enable row level security;
revoke all on public.tool_code_requests from public,anon,authenticated;
create or replace function public.issue_tool_code(addr text,client_key_in text,code_digest text)
returns boolean language plpgsql security definer set search_path='' as $$
declare addr_key text := encode(sha256(convert_to(addr,'UTF8')),'hex');
begin
  perform pg_advisory_xact_lock(921733);
  delete from public.tool_code_requests where requested_at < now()-interval '1 day';
  if (select count(*) from public.tool_code_requests) >= 30 or
    (select count(*) from public.tool_code_requests where address_key=addr_key and requested_at>now()-interval '1 hour')>=3 or
    (select count(*) from public.tool_code_requests where client_key=client_key_in and requested_at>now()-interval '1 hour')>=10
  then return false; end if;
  insert into public.tool_code_requests(address_key,client_key) values(addr_key,client_key_in);
  insert into public.tool_leads(email,otp_code,otp_expires,otp_attempts)
    values(addr,code_digest,now()+interval '10 minutes',0)
    on conflict(email) do update set otp_code=excluded.otp_code,otp_expires=excluded.otp_expires,otp_attempts=0;
  return true;
end $$;
create or replace function public.consume_tool_code(addr text,code_digest text)
returns integer language plpgsql security definer set search_path='' as $$
declare challenge public.tool_leads%rowtype;
begin
  select * into challenge from public.tool_leads where email=addr for update;
  if not found or challenge.otp_code is null or challenge.otp_expires is null or challenge.otp_expires<=now() then return 410; end if;
  if coalesce(challenge.otp_attempts,0)>=5 then return 429; end if;
  if code_digest is null or code_digest<>challenge.otp_code then
    update public.tool_leads set otp_attempts=coalesce(otp_attempts,0)+1 where id=challenge.id;
    return 400;
  end if;
  update public.tool_leads set verified=true,otp_code=null,otp_expires=null where id=challenge.id;
  return 200;
end $$;
revoke all on function public.issue_tool_code(text,text,text), public.consume_tool_code(text,text) from public,anon,authenticated;
grant execute on function public.issue_tool_code(text,text,text), public.consume_tool_code(text,text) to service_role;
notify pgrst,'reload schema';
