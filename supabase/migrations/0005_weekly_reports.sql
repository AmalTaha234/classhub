-- ClassHub, migration 0005: the weekly parent report. From docs/specs/parent-report.md.
-- n8n runs the workflow; ClassHub decides who gets which report and remembers what
-- was sent, so a parent never gets the same week twice.

create table public.notification_log (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('weekly_report')),
  period text not null check (period ~ '^[0-9]{4}-W[0-9]{2}$'),
  centre_id uuid not null references public.centres (id) on delete cascade,
  recipient_id uuid not null references public.profiles (id) on delete cascade,
  student_id uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'claimed' check (status in ('claimed', 'sent', 'failed')),
  claimed_at timestamptz not null default now(),
  finished_at timestamptz,
  error text check (length(error) <= 500),
  -- One report per kind, week, parent and child. This is what stops duplicates.
  unique (kind, period, recipient_id, student_id)
);

-- Only the server (service role) touches this table, through the functions below.
alter table public.notification_log enable row level security;
revoke all on public.notification_log from anon, authenticated;

-- Claims every parent and child not yet reported for this week, and returns what each
-- report needs. The insert and the claim are ONE statement: if two runs claim at the
-- same moment, the second waits for the first, then finds nothing left to claim.
create function public.claim_weekly_reports(p_period text, p_from timestamptz, p_to timestamptz)
returns table (log_id uuid, parent_email text, parent_name text, parent_locale text,
               student_name text, centre_name text, report jsonb)
language sql security definer set search_path = public as $$
  with claimed as (
    insert into public.notification_log (kind, period, centre_id, recipient_id, student_id)
    select 'weekly_report', p_period, pl.centre_id, pl.parent_id, pl.student_id from public.parent_links pl
    on conflict (kind, period, recipient_id, student_id) do nothing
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

-- Records what happened to one claimed report. Only a claimed report can be finished.
create function public.finish_weekly_report(p_log_id uuid, p_status text, p_error text default null)
returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if p_status not in ('sent', 'failed') then raise exception 'INVALID_STATUS'; end if;
  update public.notification_log
     set status = p_status, finished_at = now(), error = left(p_error, 500)
   where id = p_log_id and status = 'claimed';
  return found;
end $$;

revoke execute on function public.claim_weekly_reports(text, timestamptz, timestamptz),
  public.finish_weekly_report(uuid, text, text) from public, anon, authenticated;
grant execute on function public.claim_weekly_reports(text, timestamptz, timestamptz),
  public.finish_weekly_report(uuid, text, text) to service_role;
