-- A single, explicitly requested reminder for a no-card trial.
alter table public.email_outbox drop constraint if exists email_outbox_kind_check;
alter table public.email_outbox add constraint email_outbox_kind_check
  check(kind in ('receipt','failed','cancel','weekly','trial'));
