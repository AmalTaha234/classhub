-- ClassHub, migration 0001: the tables.
-- Many learning centres share one platform. Every table that holds a centre's
-- data carries centre_id, so Row Level Security (migration 0002) can keep each
-- centre's data inside that centre.

create table public.centres (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{3,40}$'),
  name text not null check (length(name) between 2 and 80),
  created_at timestamptz not null default now()
);

-- One row per user (created by a trigger when someone signs up).
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '' check (length(full_name) <= 80),
  locale text not null default 'en' check (locale in ('en', 'ar')),
  created_at timestamptz not null default now()
);

-- Who belongs to which centre, and as what. A person can belong to more than
-- one centre, with one role in each.
create table public.memberships (
  centre_id uuid not null references public.centres (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null check (role in ('admin', 'teacher', 'student', 'parent')),
  created_at timestamptz not null default now(),
  primary key (centre_id, user_id)
);

create table public.courses (
  id uuid primary key default gen_random_uuid(),
  centre_id uuid not null references public.centres (id) on delete cascade,
  teacher_id uuid not null references public.profiles (id),
  title text not null check (length(title) between 3 and 80),
  description text not null default '' check (length(description) <= 400),
  created_at timestamptz not null default now()
);

create table public.enrolments (
  course_id uuid not null references public.courses (id) on delete cascade,
  student_id uuid not null references public.profiles (id) on delete cascade,
  centre_id uuid not null references public.centres (id) on delete cascade,
  enrolled_at timestamptz not null default now(),
  primary key (course_id, student_id)
);

create table public.lessons (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses (id) on delete cascade,
  centre_id uuid not null references public.centres (id) on delete cascade,
  position integer not null check (position between 1 and 200),
  title text not null check (length(title) between 3 and 120),
  body text not null check (length(body) between 20 and 20000),
  updated_at timestamptz not null default now(),
  unique (course_id, position)
);

create table public.assignments (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses (id) on delete cascade,
  centre_id uuid not null references public.centres (id) on delete cascade,
  title text not null check (length(title) between 3 and 120),
  instructions text not null check (length(instructions) between 10 and 4000),
  due_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table public.submissions (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.assignments (id) on delete cascade,
  student_id uuid not null references public.profiles (id) on delete cascade,
  centre_id uuid not null references public.centres (id) on delete cascade,
  body text not null check (length(body) between 1 and 8000),
  submitted_at timestamptz not null default now(),
  grade integer check (grade between 0 and 100),
  feedback text check (length(feedback) <= 1000),
  unique (assignment_id, student_id)
);

-- A parent sees their own children's work (used by the weekly report later).
create table public.parent_links (
  parent_id uuid not null references public.profiles (id) on delete cascade,
  student_id uuid not null references public.profiles (id) on delete cascade,
  centre_id uuid not null references public.centres (id) on delete cascade,
  primary key (parent_id, student_id)
);

create index on public.memberships (user_id);
create index on public.courses (centre_id);
create index on public.enrolments (student_id);
create index on public.lessons (course_id, position);
create index on public.assignments (course_id, due_at);
create index on public.submissions (student_id);

-- centre_id on a child row must match its course's centre, so data can never
-- be filed under the wrong centre by mistake.
create function public.check_same_centre() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.centre_id is distinct from (select centre_id from public.courses where id = new.course_id) then
    raise exception 'CENTRE_MISMATCH';
  end if;
  return new;
end $$;

create trigger lessons_same_centre before insert or update on public.lessons
  for each row execute function public.check_same_centre();
create trigger assignments_same_centre before insert or update on public.assignments
  for each row execute function public.check_same_centre();
create trigger enrolments_same_centre before insert or update on public.enrolments
  for each row execute function public.check_same_centre();
