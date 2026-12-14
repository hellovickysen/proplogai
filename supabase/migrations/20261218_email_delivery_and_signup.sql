-- Wake the same leased worker on a new welcome. pg_net dispatches after commit.
-- Never touch auth.users and never let a network failure roll back the queue.
create or replace function public.wake_account_welcome() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  perform public.tick_email_worker(true);
  return new;
exception when others then
  raise warning 'Email wake unavailable, scheduled worker will retry';
  return new;
end $$;
revoke all on function public.wake_account_welcome() from public,anon,authenticated,service_role;
drop trigger if exists wake_account_welcome on public.email_outbox;
create trigger wake_account_welcome after insert on public.email_outbox
for each row when (new.kind='account-welcome' and new.state='queued' and new.due_at<=now())
execute function public.wake_account_welcome();

-- Independently meter verified browser requests. Keep the shared mail ledger cap.
alter table public.marketing_confirmations add column if not exists proof_hash text;
create unique index if not exists marketing_unique_proof on public.marketing_confirmations(proof_hash)
  where proof_hash is not null;
create or replace function public.marketing_protected_request(addr text,client_key text,digest text,proof text)
returns text language plpgsql security definer set search_path='' as $$
declare n int; recent int; hourly int; daily int;
begin
  if proof is null or proof !~ '^[a-f0-9]{64}$' or client_key is null or client_key !~ '^[a-f0-9]{64}$'
    or digest is null or digest !~ '^[a-f0-9]{64}$' then return 'invalid'; end if;
  perform pg_advisory_xact_lock(921731);
  delete from public.marketing_confirmations where created_at < now()-interval '2 days';
  if exists(select from public.marketing_confirmations where proof_hash=proof) then return 'invalid'; end if;
  select count(*),count(*) filter(where created_at>now()-interval '30 minutes'),
    count(*) filter(where client_hash=client_key and created_at>now()-interval '1 hour'),
    count(*) filter(where client_hash=client_key)
    into n,recent,hourly,daily from public.marketing_confirmations
    where proof_hash is not null and created_at>now()-interval '24 hours';
  if n>=20 or recent>=5 or hourly>=2 or daily>=4 then return 'busy'; end if;
  if exists(select from public.marketing_contacts where email=addr and (suppressed or 'insights'=any(topics)))
    or exists(select from public.email_blocks where address_hash=encode(sha256(convert_to(addr,'UTF8')),'hex'))
    or exists(select from public.marketing_confirmations where email=addr and created_at>now()-interval '30 minutes')
    or (select count(*) from public.marketing_confirmations where email=addr and created_at>now()-interval '24 hours')>=2
    then return 'skip'; end if;
  insert into public.marketing_confirmations(email,client_hash,token_hash,proof_hash) values(addr,client_key,digest,proof);
  return 'allowed';
end $$;
revoke all on function public.marketing_protected_request(text,text,text,text) from public,anon,authenticated;
grant execute on function public.marketing_protected_request(text,text,text,text) to service_role;
notify pgrst,'reload schema';
