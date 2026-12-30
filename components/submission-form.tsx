"use client";
// The student's hand-in form. One submission per assignment.
import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { submitAssignment, type SubmissionState } from "@/app/actions/submissions";
import { Notice } from "./states";

export function SubmissionForm({ assignmentId }: { assignmentId: string }) {
  const t = useTranslations("assignment");
  const [state, action, pending] = useActionState<SubmissionState, FormData>(submitAssignment, {});
  if (state.ok) return <Notice tone="success">{t("handedIn")}</Notice>;
  return (
    <form action={action} className="card space-y-4 p-6">
      {state.error && <Notice tone="error">{t(`error.${state.error}`)}</Notice>}
      <input type="hidden" name="assignmentId" value={assignmentId} />
      <div>
        <label className="label" htmlFor="body">{t("yourWork")}</label>
        <textarea id="body" name="body" required maxLength={8000} rows={10} className="field font-mono text-sm" />
      </div>
      <button type="submit" className="btn btn-primary" disabled={pending}>{pending ? t("sending") : t("handIn")}</button>
    </form>
  );
}
