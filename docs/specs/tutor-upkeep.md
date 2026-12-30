# Spec: keep the tutor up to date

Branch: `feature/tutor-upkeep`. Built with the `new-migration` and `add-bilingual-string` Skills.

## Goal
When a teacher saves a lesson, the tutor answers from the new text straight away, and the
teacher can see what their students ask the tutor. Fixes debt items 5 and 6.

## In scope
- Migration `0004_tutor_upkeep.sql`: `save_lesson_chunks(lesson_id, chunks)`. Only the
  teacher of the lesson's course may call it; it replaces the lesson's parts in one
  transaction (at most 50 parts, each with 768 numbers).
- Saving a lesson splits it, embeds the parts with Gemini and calls the function, as the
  signed-in teacher. If Gemini is missing or fails, the lesson is still saved and the teacher
  sees "The tutor will use this version after the next update."
- A "Tutor questions" list on the course page for its teacher: the latest 20 questions with
  the student, the time, the question and the lessons cited. Students never see it.
- Bruno folder `02 Tutor`: 401, 400, 403 (Youssef on Nile's course), 200 (Omar).

## Out of scope
Deleting lessons, re-indexing a whole course from the app, answering students from the list.

## Acceptance
1. Salma adds a sentence to Lesson 3; Omar's next tutor answer can use it.
2. Karim (another centre) and Omar (a student) cannot save parts (integration tests).
3. With no Gemini key, saving a lesson still works and shows the notice.
4. Salma sees Omar's tutor questions; Omar sees no such list.
5. The Bruno folder passes; lint, type check, translations, unit and integration tests pass.
