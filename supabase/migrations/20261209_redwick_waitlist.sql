create table if not exists public.redwick_waitlist (
  email text primary key check (email = lower(trim(email)) and length(email) between 5 and 254),
  created_at timestamptz not null default now()
);
alter table public.redwick_waitlist enable row level security;
revoke all on public.redwick_waitlist from public, anon, authenticated;
grant select, insert on public.redwick_waitlist to service_role;
