-- ClassHub, migration 0007: fixes from the security audit (docs/security/threat-model.md).
--
-- Finding S1 (high): log_tutor_answer could be called by any signed-in student through the
-- database API, so a student could write a fake question and answer into their teacher's
-- "Tutor questions" list without asking the tutor. Now only the server may save an answer,
-- after the tutor route has checked who is asking and has really answered.

drop function public.log_tutor_answer(uuid, text, text, jsonb);

create function public.log_tutor_answer(p_user_id uuid, p_course_id uuid, p_question text, p_answer text, p_sources jsonb)
returns uuid
language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  -- The server passes the signed-in user's id. Check they can still open the course.
  if not exists (select 1 from public.enrolments where course_id = p_course_id and student_id = p_user_id)
     and not exists (select 1 from public.courses where id = p_course_id and teacher_id = p_user_id) then
    raise exception 'NOT_ALLOWED';
  end if;
  if jsonb_typeof(coalesce(p_sources, '[]'::jsonb)) <> 'array' then raise exception 'INVALID_SOURCES'; end if;
  insert into public.tutor_questions (centre_id, course_id, user_id, question, answer, sources)
  select c.centre_id, c.id, p_user_id, p_question, left(p_answer, 4000), coalesce(p_sources, '[]'::jsonb)
    from public.courses c where c.id = p_course_id
  returning id into v_id;
  return v_id;
end $$;

revoke execute on function public.log_tutor_answer(uuid, uuid, text, text, jsonb) from public, anon, authenticated;
grant execute on function public.log_tutor_answer(uuid, uuid, text, text, jsonb) to service_role;
