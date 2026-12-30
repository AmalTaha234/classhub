// An assignment. The student sees their work (or the hand-in form);
// the teacher sees every submission.
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { BackIcon, ClockIcon } from "@/components/icons";
import { EmptyState } from "@/components/states";
import { StatusPill } from "@/components/status-pill";
import { SubmissionForm } from "@/components/submission-form";
import { assignmentStatus } from "@/lib/assignments";
import { requireUser } from "@/lib/auth";
import { getAssignment, getCourse } from "@/lib/data/courses";
import { formatDue } from "@/lib/format";

type Props = { params: Promise<{ courseId: string; assignmentId: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { courseId, assignmentId } = await params;
  const user = await requireUser(`/courses/${courseId}/assignments/${assignmentId}`);
  const a = await getAssignment(courseId, assignmentId, user.id);
  return { title: a?.title ?? "Assignment" };
}

export default async function AssignmentPage({ params }: Props) {
  const { courseId, assignmentId } = await params;
  const user = await requireUser(`/courses/${courseId}/assignments/${assignmentId}`);
  const [course, a, t, locale] = await Promise.all([
    getCourse(user, courseId), getAssignment(courseId, assignmentId, user.id), getTranslations("assignment"), getLocale(),
  ]);
  if (!course || !a) notFound();
  const due = formatDue(a.due_at, locale as "en" | "ar");

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link href={`/courses/${courseId}`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal hover:underline"><BackIcon />{course.title}</Link>
        <h1 className="mt-2 text-3xl font-extrabold">{a.title}</h1>
        <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-amber-soft px-3 py-1 text-sm font-semibold text-amber"><ClockIcon />{t("due", { date: due })}</p>
      </div>
      <div className="card border-s-4 border-s-teal p-6" lang="en"><p className="text-lg leading-relaxed">{a.instructions}</p></div>

      {course.my_role === "student" && (
        <section aria-labelledby="mine-title" className="space-y-3">
          <div className="flex items-center gap-3">
            <h2 id="mine-title" className="text-xl font-bold">{t("yourWork")}</h2>
            <StatusPill status={assignmentStatus(a.due_at, a.mine)} />
          </div>
          {a.mine ? (
            <div className="card space-y-3 p-6">
              <pre className="overflow-x-auto whitespace-pre-wrap rounded-lg bg-paper p-4 text-sm" lang="en">{a.mine.body}</pre>
              {a.mine.grade !== null && <p className="font-semibold">{t("grade", { grade: a.mine.grade })}</p>}
              {a.mine.feedback && <p className="text-slate">{a.mine.feedback}</p>}
            </div>
          ) : (
            <SubmissionForm assignmentId={a.id} />
          )}
        </section>
      )}

      {course.my_role !== "student" && (
        <section aria-labelledby="subs-title">
          <h2 id="subs-title" className="text-xl font-bold">{t("submissions", { count: a.submissions.length })}</h2>
          {a.submissions.length === 0 ? (
            <div className="mt-3"><EmptyState title={t("noSubmissions")} /></div>
          ) : (
            <ul className="mt-3 space-y-3">
              {a.submissions.map((s) => (
                <li key={s.id} className="card p-5">
                  <p className="font-semibold">{s.student_name}{s.grade !== null ? ` · ${t("grade", { grade: s.grade })}` : ""}</p>
                  <pre className="mt-2 overflow-x-auto whitespace-pre-wrap rounded-lg bg-paper p-4 text-sm" lang="en">{s.body}</pre>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
