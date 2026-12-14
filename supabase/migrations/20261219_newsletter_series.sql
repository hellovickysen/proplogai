-- Private Kit draft setup and reviewed newsletter reports. No sending function.
create table if not exists public.newsletter_setup (
 id smallint primary key check(id=1), state text not null default 'pending'
 check(state in ('pending','working','review','ready')), result jsonb, updated_at timestamptz default now()
);
insert into public.newsletter_setup(id) values (1) on conflict do nothing;
create table if not exists public.newsletter_report (
 contact_id uuid references public.marketing_contacts(id) on delete cascade,
 revision uuid not null, issue smallint check(issue between 1 and 4),
 delivered_at timestamptz not null, action text check(action in ('content_click','reply')),
 action_at timestamptz, primary key(contact_id,revision,issue),
 check((action is null)=(action_at is null) and (action_at is null or action_at>=delivered_at))
);
create table if not exists public.newsletter_test_contacts (
 contact_id uuid primary key references public.marketing_contacts(id) on delete cascade
);
alter table public.newsletter_setup enable row level security;
alter table public.newsletter_report enable row level security;
alter table public.newsletter_test_contacts enable row level security;
revoke all on public.newsletter_setup,public.newsletter_report,public.newsletter_test_contacts from public,anon,authenticated,service_role;
grant select,update on public.newsletter_setup to service_role;
grant select,insert,update on public.newsletter_report to service_role;
grant select on public.newsletter_test_contacts to service_role;

create or replace view public.newsletter_history with(security_invoker=true) as
select c.id,c.revision,t.contact_id is not null as test,
 case when not c.suppressed and 'insights'=any(c.topics)
   and c.changed_at<=w.started_at and w.state='submitted'
   and exists(select 1 from public.marketing_events e where e.email_id=w.provider_id and e.kind='email.delivered')
   then w.started_at end as confirmed,
 coalesce((select jsonb_agg(jsonb_build_object('issue',r.issue,'delivered',r.delivered_at,'action',r.action,'at',r.action_at) order by r.issue)
   from public.newsletter_report r where r.contact_id=c.id and r.revision=c.revision),'[]'::jsonb) as reports
from public.marketing_contacts c
left join public.marketing_welcomes w on w.contact_id=c.id
left join public.newsletter_test_contacts t on t.contact_id=c.id
where 'insights'=any(c.topics) and not c.suppressed;
revoke all on public.newsletter_history from public,anon,authenticated;
grant select on public.newsletter_history to service_role;
-- Keep the existing minute service queue. Wake an idle worker for opted-in
-- morning reminders every 15 minutes only if a preference is actually due.
-- The worker independently enforces all pilot and delivery configuration.
do $schedule$
declare job bigint;
begin
 if to_regclass('cron.job') is not null and to_regclass('public.journal_tip_preferences') is not null then
   select jobid into job from cron.job where jobname='proplogai-service-email'
     and command='select public.tick_email_worker(false)' and active;
   if job is not null then
     perform cron.alter_job(job,command:=$job$select public.tick_email_worker(
       case when mod(extract(minute from now())::int,15)=0 then exists(
         select 1 from public.journal_tip_preferences where enabled and last_seen is not null
           and check_after<=now() and coalesce(pause_until,'-infinity')<=now()
           and (now() at time zone zone)::time>=time '09:00'
           and (now() at time zone zone)::time<time '12:00')
       else false end)$job$);
   end if;
 end if;
end $schedule$;
notify pgrst,'reload schema';
