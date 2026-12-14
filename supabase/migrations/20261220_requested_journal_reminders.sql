-- No legacy account is enrolled. Service-only access follows the existing table grants.
alter table public.journal_tip_preferences add column if not exists reminder_kinds text[] not null default '{}'
  check (cardinality(reminder_kinds)<=6 and reminder_kinds <@ array['start','note','coach','resume','help','return']::text[]);
notify pgrst,'reload schema';
