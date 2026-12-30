-- ClassHub, migration 0008: failed emails are tried again (debt item 8,
-- docs/specs/launch-blockers.md). A failed report or reminder is claimed again by the next
-- run, up to 3 attempts in total; after that it stays failed for a person to look at.
-- Still ONE statement: two runs at the same moment never claim the same row.

alter table public.notification_log
  add column attempts integer not null default 1 check (attempts between 1 and 3);

create or replace function public.claim_weekly_reports(p_period text, p_from timestamptz, p_to timestamptz)
returns table (log_id uuid, parent_email text, parent_name text, parent_locale text,
               student_name text, centre_name text, report jsonb)
language sql security definer set search_path = public as $$
  with claimed as (
    insert into public.notification_log (kind, period, centre_id, recipient_id, student_id)
    select 'weekly_report', p_period, pl.centre_id, pl.parent_id, pl.student_id from public.parent_links pl
    on conflict (kind, period, recipient_id, student_id) do update
      set status = 'claimed', attempts = notification_log.attempts + 1, claimed_at = now(), finished_at = null, error = null
      where notification_log.status = 'failed' and notification_log.attempts < 3
    returning id, centre_id, recipient_id, student_id
  )
  select c.id, u.email::text, pp.full_name, pp.locale, sp.full_name, ce.name,
    jsonb_build_object(
      'handed_in', (select coalesce(jsonb_agg(jsonb_build_object('course', co.title, 'assignment', a.title,
                      'grade', s.grade) order by s.submitted_at), '[]'::jsonb)
                    from public.submissions s join public.assignments a on a.id = s.assignment_id
                    join public.courses co on co.id = a.course_id
                    where s.student_id = c.student_id and s.submitted_at >= p_from and s.submitted_at < p_to),
      'missed', (select coalesce(jsonb_agg(jsonb_build_object('course', co.title, 'assignment', a.title,
                   'due_at', a.due_at) order by a.due_at), '[]'::jsonb)
                 from public.enrolments e join public.assignments a on a.course_id = e.course_id
                 join public.courses co on co.id = a.course_id
                 where e.student_id = c.student_id and a.due_at >= p_from and a.due_at < p_to
                   and not exists (select 1 from public.submissions s where s.assignment_id = a.id and s.student_id = c.student_id)),
      'due_next', (select coalesce(jsonb_agg(jsonb_build_object('course', co.title, 'assignment', a.title,
                     'due_at', a.due_at) order by a.due_at), '[]'::jsonb)
                   from public.enrolments e join public.assignments a on a.course_id = e.course_id
                   join public.courses co on co.id = a.course_id
                   where e.student_id = c.student_id and a.due_at >= p_to and a.due_at < p_to + interval '7 days'
                     and not exists (select 1 from public.submissions s where s.assignment_id = a.id and s.student_id = c.student_id))
    )
  from claimed c
  join auth.users u on u.id = c.recipient_id
  join public.profiles pp on pp.id = c.recipient_id
  join public.profiles sp on sp.id = c.student_id
  join public.centres ce on ce.id = c.centre_id;
$$;

create or replace function public.claim_assignment_reminders(p_day text, p_from timestamptz, p_to timestamptz)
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
    on conflict (assignment_id, student_id) where kind = 'reminder' do update
      set status = 'claimed', attempts = notification_log.attempts + 1, claimed_at = now(), finished_at = null, error = null
      where notification_log.status = 'failed' and notification_log.attempts < 3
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
