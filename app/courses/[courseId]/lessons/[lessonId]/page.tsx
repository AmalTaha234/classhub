// One lesson, with links to the previous and next lesson.
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { requireUser } from "@/lib/auth";
import { ArrowIcon, BackIcon } from "@/components/icons";
import { Notice } from "@/components/states";
import { getCourse, getLesson } from "@/lib/data/courses";
import { paragraphs } from "@/lib/format";

type Props = { params: Promise<{ courseId: string; lessonId: string }>; searchParams: Promise<{ tutor?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { courseId, lessonId } = await params;
  await requireUser(`/courses/${courseId}/lessons/${lessonId}`);
  const data = await getLesson(courseId, lessonId);
  return { title: data?.lesson.title ?? "Lesson" };
}

export default async function LessonPage({ params, searchParams }: Props) {
  const { courseId, lessonId } = await params;
  const { tutor } = await searchParams;
  const user = await requireUser(`/courses/${courseId}/lessons/${lessonId}`);
  const [data, course, t] = await Promise.all([getLesson(courseId, lessonId), getCourse(user, courseId), getTranslations("lesson")]);
  if (!data || !course) notFound();
  const { lesson, previous, next } = data;

  const total = course.lessons.length;

  return (
    <article className="mx-auto max-w-3xl">
      <Link href={`/courses/${courseId}`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal hover:underline"><BackIcon />{course.title}</Link>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <p className="eyebrow text-teal">{t("of", { n: lesson.position, total })}</p>
        <span aria-hidden className="h-1.5 w-32 overflow-hidden rounded-full bg-line">
          <span className="block h-full rounded-full bg-teal" style={{ width: `${Math.round((lesson.position / Math.max(total, 1)) * 100)}%` }} />
        </span>
      </div>
      <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">{lesson.title}</h1>
      {course.my_role === "teacher" && tutor === "later" && (
        <div className="mt-4"><Notice tone="info">{t("tutorLater")}</Notice></div>
      )}
      {course.my_role === "teacher" && (
        <Link href={`/courses/${courseId}/lessons/${lesson.id}/edit`} className="btn btn-outline mt-4">{t("edit")}</Link>
      )}
      <div className="card prose-lesson mt-6 p-6 sm:p-10" lang="en">
        {paragraphs(lesson.body).map((p, i) => <p key={i}>{p}</p>)}
      </div>
      <nav className="mt-6 grid gap-3 sm:grid-cols-2" aria-label={t("nav")}>
        {previous ? (
          <Link href={`/courses/${courseId}/lessons/${previous.id}`} className="card card-link flex items-center gap-3 p-4">
            <BackIcon className="size-5 shrink-0 text-teal" />
            <span><span className="block text-xs font-semibold text-slate">{t("previous")}</span><span className="font-semibold">{previous.title}</span></span>
          </Link>
        ) : <span />}
        {next && (
          <Link href={`/courses/${courseId}/lessons/${next.id}`} className="card card-link flex items-center justify-end gap-3 p-4 text-end">
            <span><span className="block text-xs font-semibold text-slate">{t("next")}</span><span className="font-semibold">{next.title}</span></span>
            <ArrowIcon className="size-5 shrink-0 text-teal" />
          </Link>
        )}
      </nav>
    </article>
  );
}
