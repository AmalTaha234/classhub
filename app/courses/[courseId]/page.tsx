// A course: its lessons and assignments. Students see their status on each
// assignment; the teacher can add a lesson.
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { ArrowIcon, BackIcon, BookIcon, PinIcon, TaskIcon, UserIcon } from "@/components/icons";
import { EmptyState } from "@/components/states";
import { StatusPill } from "@/components/status-pill";
import { TutorPanel } from "@/components/tutor-panel";
import { TutorQuestions } from "@/components/tutor-questions";
import { assignmentStatus } from "@/lib/assignments";
import { requireUser } from "@/lib/auth";
import { getCourse } from "@/lib/data/courses";
import { formatDue } from "@/lib/format";

type Props = { params: Promise<{ courseId: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { courseId } = await params;
  const user = await requireUser(`/courses/${courseId}`);
  const course = await getCourse(user, courseId);
  return { title: course?.title ?? "Course" };
}

export default async function CoursePage({ params }: Props) {
  const { courseId } = await params;
  const user = await requireUser(`/courses/${courseId}`);
  const [course, t, locale] = await Promise.all([getCourse(user, courseId), getTranslations("course"), getLocale()]);
  if (!course) notFound();
  const isTeacher = course.my_role === "teacher";

  const hasTutor = course.my_role !== "admin";

  const lessons = (
    <section aria-labelledby="lessons-title">
      <div className="flex items-center justify-between gap-3">
        <h2 id="lessons-title" className="flex items-center gap-2 text-xl font-bold"><BookIcon className="size-5 text-teal" />{t("lessons")}</h2>
        {isTeacher && <Link href={`/courses/${course.id}/lessons/new`} className="btn btn-primary">{t("addLesson")}</Link>}
      </div>
      {course.lessons.length === 0 ? (
        <div className="mt-3"><EmptyState title={t("noLessons")} /></div>
      ) : (
        <ol className="card mt-3 divide-y divide-line overflow-hidden">
          {course.lessons.map((l) => (
            <li key={l.id}>
              <Link href={`/courses/${course.id}/lessons/${l.id}`} className="group flex items-center gap-4 p-4 transition-colors hover:bg-teal-soft">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-teal-soft font-bold text-teal-hover transition-colors group-hover:bg-teal group-hover:text-white">{l.position}</span>
                <span className="flex-1 font-semibold">{l.title}</span>
                <ArrowIcon className="size-4 text-slate opacity-0 transition-opacity group-hover:opacity-100" />
              </Link>
            </li>
          ))}
        </ol>
      )}
    </section>
  );

  const assignments = (
    <section aria-labelledby="assignments-title">
      <h2 id="assignments-title" className="flex items-center gap-2 text-xl font-bold"><TaskIcon className="size-5 text-teal" />{t("assignments")}</h2>
      {course.assignments.length === 0 ? (
        <div className="mt-3"><EmptyState title={t("noAssignments")} /></div>
      ) : (
        <ul className="card mt-3 divide-y divide-line overflow-hidden">
          {course.assignments.map((a) => (
            <li key={a.id}>
              <Link href={`/courses/${course.id}/assignments/${a.id}`} className="flex flex-wrap items-center justify-between gap-3 p-4 transition-colors hover:bg-teal-soft">
                <span>
                  <span className="block font-semibold">{a.title}</span>
                  <span className="text-sm text-slate">{t("due", { date: formatDue(a.due_at, locale as "en" | "ar") })}</span>
                </span>
                {course.my_role === "student" && <StatusPill status={assignmentStatus(a.due_at, a.submission)} />}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );

  return (
    <div className="space-y-8">
      <div>
        <Link href="/" className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal hover:underline"><BackIcon />{t("back")}</Link>
        <div className="banner mt-3 rounded-3xl p-6 sm:p-8">
          <div className="relative z-10">
            <h1 className="text-3xl font-extrabold sm:text-4xl">{course.title}</h1>
            <p className="mt-2 max-w-2xl text-white/85" dir="auto">{course.description}</p>
            <p className="mt-5 flex flex-wrap gap-2 text-sm font-semibold">
              <span className="flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1"><UserIcon />{course.teacher_name}</span>
              <span className="flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1"><PinIcon />{course.centre_name}</span>
              <span className="flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1"><BookIcon className="size-4" />{t("lessonCount", { count: course.lessons.length })}</span>
              <span className="flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1"><TaskIcon className="size-4" />{t("assignmentCount", { count: course.assignments.length })}</span>
            </p>
          </div>
        </div>
      </div>

      <div className={hasTutor ? "grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_380px]" : "space-y-8"}>
        <div className="space-y-8">
          {lessons}
          {assignments}
          {isTeacher && <TutorQuestions courseId={course.id} />}
        </div>
        {hasTutor && (
          <aside className="lg:sticky lg:top-24">
            <TutorPanel courseId={course.id} dailyLimit={course.tutor_daily_limit} />
          </aside>
        )}
      </div>
    </div>
  );
}
