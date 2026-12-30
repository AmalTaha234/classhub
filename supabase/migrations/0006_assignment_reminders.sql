-- ClassHub, migration 0006: assignment reminders. From docs/specs/assignment-reminders.md.
-- The same log as the weekly report, with a second kind: one reminder per assignment
-- and student, never twice.

alter table public.notification_log
  add column assignment_id uuid references public.assignments (id) on delete cascade;

alter table public.notification_log drop constraint notification_log_kind_check;
alter table public.notification_log drop constraint notification_log_period_check;
alter table public.notification_log add constraint notification_log_kind_check check (
  (kind = 'weekly_report' and period ~ '^[0-9]{4}-W[0-9]{2}$' and assignment_id is null)
  or (kind = 'reminder' and period ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' and assignment_id is not null)
);

-- One reminder per assignment and student. This is what stops duplicates.
create unique index notification_log_one_reminder
  on public.notification_log (assignment_id, student_id) where kind = 'reminder';

-- Claims a reminder for every student with work due in [p_from, p_to) that is not handed
-- in and not reminded yet, and returns what each email needs. ONE statement, like
-- claim_weekly_reports: a second run at the same moment waits, then claims nothing.
create function public.claim_assignment_reminders(p_day text, p_from timestamptz, p_to timestamptz)
returns table (log_id uuid, student_email text, student_name text, student_locale text,
               centre_name text, course_title text, assignment_title text, due_at timestamptz)
language sql security definer set search_path = public as $$
  with claimed as (
    insert into public.notification_log (kind, period, centre_id, recipient_id, student_id, assignment_id)
    select 'reminder', p_day, a.centre_id, e.student_id, e.student_id, a.id
      from public.assignments a
      join public.enrolments e on e.course_id = a.course_id
     where a.due_at >= p_from and a.due_at < p_to
       and not exists (select 1 from public.submissions s where s.assignment_id = a.id and s.student_id = e.student_id)
    on conflict (assignment_id, student_id) where kind = 'reminder' do nothing
    returning id, centre_id, student_id, assignment_id
  )
  select c.id, u.email::text, p.full_name, p.locale, ce.name, co.title, a.title, a.due_at
    from claimed c
    join auth.users u on u.id = c.student_id
    join public.profiles p on p.id = c.student_id
    join public.centres ce on ce.id = c.centre_id
    join public.assignments a on a.id = c.assignment_id
    join public.courses co on co.id = a.course_id;
$$;

revoke execute on function public.claim_assignment_reminders(text, timestamptz, timestamptz) from public, anon, authenticated;
grant execute on function public.claim_assignment_reminders(text, timestamptz, timestamptz) to service_role;
