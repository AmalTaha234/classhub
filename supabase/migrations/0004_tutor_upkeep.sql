-- ClassHub, migration 0004: keep the tutor up to date. From docs/specs/tutor-upkeep.md.
-- When a teacher saves a lesson, the app sends the lesson's new parts here.
-- The old parts are replaced in ONE transaction (one function call), so the
-- tutor never sees half old and half new parts.

create function public.save_lesson_chunks(p_lesson_id uuid, p_chunks jsonb) returns integer
language plpgsql security definer set search_path = public, extensions as $$
declare
  v_lesson record;
  v_count integer;
begin
  select l.id, l.course_id, l.centre_id into v_lesson from public.lessons l where l.id = p_lesson_id;
  if v_lesson.id is null or not public.teaches(v_lesson.course_id) then
    raise exception 'NOT_ALLOWED';
  end if;
  if jsonb_typeof(p_chunks) <> 'array' or jsonb_array_length(p_chunks) not between 1 and 50 then
    raise exception 'INVALID_CHUNKS';
  end if;

  delete from public.lesson_chunks where lesson_id = p_lesson_id;
  insert into public.lesson_chunks (lesson_id, course_id, centre_id, chunk_index, content, embedding)
  select p_lesson_id, v_lesson.course_id, v_lesson.centre_id, (c.ordinality - 1)::integer,
         c.value ->> 'content', (c.value -> 'embedding')::text::extensions.vector(768)
    from jsonb_array_elements(p_chunks) with ordinality as c;
  get diagnostics v_count = row_count;
  return v_count;
end $$;

revoke execute on function public.save_lesson_chunks(uuid, jsonb) from public, anon;
grant execute on function public.save_lesson_chunks(uuid, jsonb) to authenticated;
