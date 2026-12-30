"use client";
// The teacher's form for a new lesson or an edit. Paragraphs are separated by a blank line.
import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { saveLesson, type LessonFormState } from "@/app/actions/lessons";
import { Notice } from "./states";

export function LessonForm({ courseId, lesson }: { courseId: string; lesson?: { id: string; title: string; body: string } }) {
  const t = useTranslations("lessonForm");
  const [state, action, pending] = useActionState<LessonFormState, FormData>(saveLesson, {});
  return (
    <form action={action} className="card mt-6 space-y-4 p-6">
      {state.error && <Notice tone="error">{t(`error.${state.error}`)}</Notice>}
      <input type="hidden" name="courseId" value={courseId} />
      {lesson && <input type="hidden" name="lessonId" value={lesson.id} />}
      <div>
        <label className="label" htmlFor="title">{t("title")}</label>
        <input id="title" name="title" required minLength={3} maxLength={120} defaultValue={lesson?.title} className="field" />
      </div>
      <div>
        <label className="label" htmlFor="body">{t("body")}</label>
        <p id="body-hint" className="mb-2 text-sm text-slate">{t("bodyHint")}</p>
        <textarea id="body" name="body" required minLength={20} maxLength={20000} rows={16}
          aria-describedby="body-hint" defaultValue={lesson?.body} className="field leading-relaxed" />
      </div>
      <button type="submit" className="btn btn-primary" disabled={pending}>{pending ? t("saving") : t("save")}</button>
    </form>
  );
}
