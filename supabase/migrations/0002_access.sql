-- ClassHub, migration 0002: sign-up, roles and Row Level Security.
-- Rule of the whole platform: a user sees only the centres they belong to,
-- and inside a centre only what their role needs (docs/permission-matrix.md).

-- A profile for every new account. The role comes from memberships, never
-- from anything the browser sends.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(left(new.raw_user_meta_data ->> 'full_name', 80), ''));
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Helpers used by the policies. security definer lets them read memberships
-- without the policies calling each other in a loop.
create function public.has_role(p_centre uuid, p_roles text[]) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.memberships
                 where centre_id = p_centre and user_id = auth.uid() and role = any (p_roles));
$$;

create function public.teaches(p_course uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.courses where id = p_course and teacher_id = auth.uid());
$$;

create function public.enrolled(p_course uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.enrolments where course_id = p_course and student_id = auth.uid());
$$;

-- Can the signed-in user open this course? Its teacher, an enrolled student,
-- or the centre's admin.
create function public.can_open_course(p_course uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.teaches(p_course) or public.enrolled(p_course)
      or public.has_role((select centre_id from public.courses where id = p_course), array['admin']);
$$;

revoke execute on function public.has_role(uuid, text[]), public.teaches(uuid), public.enrolled(uuid),
  public.can_open_course(uuid) from public, anon;
grant execute on function public.has_role(uuid, text[]), public.teaches(uuid), public.enrolled(uuid),
  public.can_open_course(uuid) to authenticated;

-- Deny by default: RLS on everywhere, and no writes unless a policy allows one.
alter table public.centres enable row level security;
alter table public.profiles enable row level security;
alter table public.memberships enable row level security;
alter table public.courses enable row level security;
alter table public.enrolments enable row level security;
alter table public.lessons enable row level security;
alter table public.assignments enable row level security;
alter table public.submissions enable row level security;
alter table public.parent_links enable row level security;

revoke all on all tables in schema public from anon;
revoke insert, update, delete on all tables in schema public from authenticated;

-- Centres: members read their own centres.
create policy "members read their centre" on public.centres for select to authenticated
  using (exists (select 1 from public.memberships m where m.centre_id = id and m.user_id = auth.uid()));

-- Profiles: your own, plus people in a centre where you are admin or teacher.
create policy "read own profile" on public.profiles for select to authenticated using (id = auth.uid());
create policy "staff read their centre's people" on public.profiles for select to authenticated
  using (exists (select 1 from public.memberships m
                 where m.user_id = profiles.id and public.has_role(m.centre_id, array['admin', 'teacher'])));
create policy "read the teachers of my courses" on public.profiles for select to authenticated
  using (exists (select 1 from public.courses c where c.teacher_id = profiles.id and public.can_open_course(c.id)));
create policy "update own profile" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
grant update (full_name, locale) on public.profiles to authenticated;

-- Memberships: your own, and all of a centre where you are admin or teacher.
create policy "read own memberships" on public.memberships for select to authenticated using (user_id = auth.uid());
create policy "staff read centre memberships" on public.memberships for select to authenticated
  using (public.has_role(centre_id, array['admin', 'teacher']));

-- Courses and their contents: whoever can open the course.
create policy "open courses" on public.courses for select to authenticated using (public.can_open_course(id));
create policy "open lessons" on public.lessons for select to authenticated using (public.can_open_course(course_id));
create policy "open assignments" on public.assignments for select to authenticated using (public.can_open_course(course_id));

-- The course's teacher writes its lessons and assignments.
create policy "teacher writes lessons" on public.lessons for all to authenticated
  using (public.teaches(course_id)) with check (public.teaches(course_id));
create policy "teacher writes assignments" on public.assignments for all to authenticated
  using (public.teaches(course_id)) with check (public.teaches(course_id));
grant insert, update, delete on public.lessons, public.assignments to authenticated;

-- Enrolments: a student sees their own; the teacher and the admin see the course's.
create policy "read own enrolments" on public.enrolments for select to authenticated using (student_id = auth.uid());
create policy "staff read enrolments" on public.enrolments for select to authenticated
  using (public.teaches(course_id) or public.has_role(centre_id, array['admin']));

-- Submissions: a student reads and hands in their own work, once, before a grade;
-- the course's teacher reads and grades.
create policy "read own submissions" on public.submissions for select to authenticated using (student_id = auth.uid());
create policy "teacher reads submissions" on public.submissions for select to authenticated
  using (public.teaches((select course_id from public.assignments a where a.id = assignment_id)));
create policy "student hands in" on public.submissions for insert to authenticated
  with check (student_id = auth.uid()
              and public.enrolled((select course_id from public.assignments a where a.id = assignment_id))
              and centre_id = (select centre_id from public.assignments a where a.id = assignment_id)
              and grade is null and feedback is null);
create policy "teacher grades" on public.submissions for update to authenticated
  using (public.teaches((select course_id from public.assignments a where a.id = assignment_id)))
  with check (public.teaches((select course_id from public.assignments a where a.id = assignment_id)));
grant insert (assignment_id, student_id, centre_id, body) on public.submissions to authenticated;
grant update (grade, feedback) on public.submissions to authenticated;

-- Parent links: a parent sees their own links.
create policy "read own parent links" on public.parent_links for select to authenticated using (parent_id = auth.uid());
