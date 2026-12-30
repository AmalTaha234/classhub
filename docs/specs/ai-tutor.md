# Spec: the AI tutor

Branch: `feature/ai-tutor`. Built with the `new-migration` and `add-bilingual-string` Skills.

## Goal
A student asks a question on a course page and gets a short answer built only from that
course's lessons, with the lessons it used named as sources. The tutor helps students
understand; it never does their assignments. Each student has a daily question limit,
set by their centre, so the cost stays low.

## In scope
- Migration `0003_ai_tutor.sql`: the `vector` extension; `lesson_chunks` (lesson parts and
  their embeddings, no direct access); `tutor_usage` (questions per person per day);
  `tutor_questions` (the log); `centres.tutor_daily_limit` (default 10).
- Database functions, each checking the caller first:
  `reserve_tutor_question` (counts a question in one step and refuses over the limit),
  `match_lesson_chunks` (the closest lesson parts, from a course the caller can open),
  `log_tutor_answer`.
- `npm run tutor:index`: splits every lesson into parts and stores an embedding of each
  (a human runs it, with `GEMINI_API_KEY`).
- `POST /api/tutor` `{ courseId, question, locale }` → `{ answer, sources, remaining }`.
  Errors: 400 bad input, 401 signed out, 403 not their course, 429 daily limit,
  503 tutor not set up or lessons not indexed, 502 the AI failed.
- The Gemini key stays on the server. The question is embedded with `gemini-embedding-2`
  (768 numbers); the answer comes from `gemini-3.5-flash-lite` as JSON, and the server keeps
  only sources that were really sent to it.
- A tutor panel on the course page, in English and Arabic.

## Out of scope
Re-indexing a lesson when a teacher saves it (assignment), the teacher's view of tutor
questions (assignment), chat history, PDFs, streaming answers.

## Acceptance
1. Omar asks "What does range(1, 11) give?" in Python Basics: the answer cites Lesson 3, Loops.
2. Asked to "write the times table program for me", the tutor explains and hints, without the full code.
3. Asked about something not in the lessons, it says it can only help with this course's lessons.
4. Youssef (Delta Learning) calling the tutor for Nile's course gets 403, and
   `match_lesson_chunks` refuses him in the database (integration test).
5. The 11th question in a day gets 429; two questions sent at the same moment at the
   limit cannot both pass (integration test).
6. The key never reaches the browser; lint, type check, translations, unit and integration tests pass.
