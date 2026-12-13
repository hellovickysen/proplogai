-- Allow one account welcome in the existing service queue. No backfill or auth triggers.
alter table public.email_outbox
  drop constraint if exists email_outbox_kind_check,
  add constraint email_outbox_kind_check
    check (kind in ('receipt','failed','cancel','weekly','trial','refund','account-welcome'));
