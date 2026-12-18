-- Only signed, processed refund events enter this inbox. No automatic dispatch.
create table if not exists public.email_refund_review (
  refund_id text primary key check (refund_id ~ '^rfnd_[A-Za-z0-9]+$'),
  payment_id text not null check (payment_id ~ '^pay_[A-Za-z0-9]+$'),
  amount bigint not null check (amount > 0),
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  recorded_at timestamptz not null default now()
);
alter table public.email_refund_review enable row level security;
revoke all on public.email_refund_review from public,anon,authenticated,service_role;
grant select,insert on public.email_refund_review to service_role;
alter table public.email_outbox drop constraint if exists email_outbox_kind_check;
alter table public.email_outbox add constraint email_outbox_kind_check
  check (kind in ('receipt','failed','cancel','weekly','trial','refund'));

create or replace view public.refund_notice_status with (security_invoker=true) as
select r.*,o.state as notice_state, p.user_id as receipt_owner
from public.email_refund_review r
left join public.email_outbox p on p.logical_key='receipt/'||r.payment_id and p.kind='receipt'
left join public.email_outbox o on o.logical_key='refund/'||r.refund_id;
revoke all on public.refund_notice_status from public,anon,authenticated;
grant select on public.refund_notice_status to service_role;

-- Bind the notice to the original account and email digest, never to caller-supplied contact details.
create or replace function public.approve_refund_notice(ref text,expected_owner uuid)
returns boolean language plpgsql security definer set search_path='' as $$
begin
  insert into public.email_outbox(logical_key,user_id,address_hash,kind,payload)
    select 'refund/'||r.refund_id,p.user_id,p.address_hash,'refund',
      jsonb_build_object('amount',r.amount,'currency',r.currency)
    from public.email_refund_review r
    join public.email_outbox p on p.logical_key='receipt/'||r.payment_id and p.kind='receipt'
    join auth.users u on u.id=p.user_id and u.email_confirmed_at is not null and u.deleted_at is null
    where r.refund_id=ref and p.user_id=expected_owner
      and p.address_hash=encode(sha256(convert_to(lower(trim(u.email)),'UTF8')),'hex')
    on conflict(logical_key) do nothing;
  return found;
end $$;
revoke all on function public.approve_refund_notice(text,uuid) from public,anon,authenticated;
grant execute on function public.approve_refund_notice(text,uuid) to service_role;
notify pgrst,'reload schema';
