// New lesson (the course's teacher only).
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { LessonForm } from "@/components/lesson-form";
import { requireUser } from "@/lib/auth";
import { getCourse } from "@/lib/data/courses";

export default async function NewLessonPage({ params }: { params: Promise<{ courseId: string }> }) {
  const { courseId } = await params;
  const user = await requireUser(`/courses/${courseId}/lessons/new`);
  const [course, t] = await Promise.all([getCourse(user, courseId), getTranslations("lessonForm")]);
  if (!course || course.my_role !== "teacher") notFound();
  return (
    <div className="mx-auto max-w-3xl">
      <Link href={`/courses/${courseId}`} className="text-sm font-semibold text-teal"><span aria-hidden className="inline-block rtl:rotate-180">←</span> {course.title}</Link>
      <h1 className="mt-2 text-3xl font-extrabold">{t("newTitle")}</h1>
      <LessonForm courseId={courseId} />
    </div>
  );
}
