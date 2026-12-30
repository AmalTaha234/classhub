-- ClassHub, migration 0003: the AI tutor. From docs/specs/ai-tutor.md.
-- Lessons are split into short parts, and each part is stored with an embedding
-- (768 numbers that capture its meaning). A question is turned into an embedding
-- too, and the closest parts are the ones the tutor may answer from.

create schema if not exists extensions;
create extension if not exists vector with schema extensions;
-- Supabase already allows this; it lets signed-in users pass an embedding to the functions below.
grant usage on schema extensions to authenticated;

-- Each centre chooses how many tutor questions a person may ask per day.
alter table public.centres
  add column tutor_daily_limit integer not null default 10 check (tutor_daily_limit between 1 and 100);

-- Lesson parts and their embeddings. No policies: nobody reads this table
-- directly; match_lesson_chunks checks access first.
create table public.lesson_chunks (
  id bigint generated always as identity primary key,
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  course_id uuid not null references public.courses (id) on delete cascade,
  centre_id uuid not null references public.centres (id) on delete cascade,
  chunk_index integer not null check (chunk_index >= 0),
  content text not null check (length(content) between 1 and 4000),
  embedding extensions.vector(768) not null,
  unique (lesson_id, chunk_index)
);
create index on public.lesson_chunks (course_id);
create index on public.lesson_chunks using hnsw (embedding extensions.vector_cosine_ops);

-- How many questions each person asked on each day (Cairo time).
-- The check is the last line of defence: the count can never go over 100.
create table public.tutor_usage (
  user_id uuid not null references public.profiles (id) on delete cascade,
  day date not null,
  questions integer not null check (questions between 0 and 100),
  primary key (user_id, day)
);

-- Every answered question, for the student's history and the teacher's view later.
create table public.tutor_questions (
  id uuid primary key default gen_random_uuid(),
  centre_id uuid not null references public.centres (id) on delete cascade,
  course_id uuid not null references public.courses (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  question text not null check (length(question) between 3 and 500),
  answer text not null check (length(answer) <= 4000),
  sources jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);
create index on public.tutor_questions (course_id, created_at desc);

alter table public.lesson_chunks enable row level security;
alter table public.tutor_usage enable row level security;
alter table public.tutor_questions enable row level security;
revoke all on public.lesson_chunks, public.tutor_usage, public.tutor_questions from anon, authenticated;
grant select on public.tutor_usage, public.tutor_questions to authenticated;

create policy "read own usage" on public.tutor_usage for select to authenticated using (user_id = auth.uid());
create policy "read own questions" on public.tutor_questions for select to authenticated using (user_id = auth.uid());
create policy "teacher reads course questions" on public.tutor_questions for select to authenticated
  using (public.teaches(course_id));

-- Counts one question for the caller, today, in ONE statement. Two questions sent
-- at the same moment queue on the same row, so the limit can never be passed.
-- Returns how many questions are left today.
create function public.reserve_tutor_question(p_course_id uuid) returns integer
language plpgsql security definer set search_path = public as $$
declare
  v_limit integer;
  v_used integer;
begin
  if auth.uid() is null or not public.can_open_course(p_course_id) then
    raise exception 'NOT_ALLOWED';
  end if;
  select ce.tutor_daily_limit into v_limit
    from public.courses c join public.centres ce on ce.id = c.centre_id where c.id = p_course_id;

  insert into public.tutor_usage as u (user_id, day, questions)
  values (auth.uid(), (now() at time zone 'Africa/Cairo')::date, 1)
  on conflict (user_id, day) do update set questions = u.questions + 1
    where u.questions < v_limit
  returning questions into v_used;

  if v_used is null then raise exception 'DAILY_LIMIT_REACHED'; end if;
  return v_limit - v_used;
end $$;

-- The closest lesson parts to a question, from ONE course the caller can open.
create function public.match_lesson_chunks(p_course_id uuid, p_embedding extensions.vector(768), p_count integer default 5)
returns table (lesson_id uuid, lesson_title text, lesson_position integer, content text, similarity double precision)
language plpgsql stable security definer set search_path = public, extensions as $$
begin
  if auth.uid() is null or not public.can_open_course(p_course_id) then
    raise exception 'NOT_ALLOWED';
  end if;
  return query
    select c.lesson_id, l.title, l.position, c.content, 1 - (c.embedding <=> p_embedding)
      from public.lesson_chunks c join public.lessons l on l.id = c.lesson_id
     where c.course_id = p_course_id
     order by c.embedding <=> p_embedding
     limit least(greatest(p_count, 1), 8);
end $$;

-- Saves an answered question in the log.
create function public.log_tutor_answer(p_course_id uuid, p_question text, p_answer text, p_sources jsonb)
returns uuid
language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if auth.uid() is null or not public.can_open_course(p_course_id) then
    raise exception 'NOT_ALLOWED';
  end if;
  insert into public.tutor_questions (centre_id, course_id, user_id, question, answer, sources)
  select c.centre_id, c.id, auth.uid(), p_question, left(p_answer, 4000), coalesce(p_sources, '[]'::jsonb)
    from public.courses c where c.id = p_course_id
  returning id into v_id;
  return v_id;
end $$;

revoke execute on function public.reserve_tutor_question(uuid),
  public.match_lesson_chunks(uuid, extensions.vector, integer),
  public.log_tutor_answer(uuid, text, text, jsonb) from public, anon;
grant execute on function public.reserve_tutor_question(uuid),
  public.match_lesson_chunks(uuid, extensions.vector, integer),
  public.log_tutor_answer(uuid, text, text, jsonb) to authenticated;
