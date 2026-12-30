// Edit a lesson (the course's teacher only).
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { LessonForm } from "@/components/lesson-form";
import { requireUser } from "@/lib/auth";
import { getCourse, getLesson } from "@/lib/data/courses";

export default async function EditLessonPage({ params }: { params: Promise<{ courseId: string; lessonId: string }> }) {
  const { courseId, lessonId } = await params;
  const user = await requireUser(`/courses/${courseId}/lessons/${lessonId}/edit`);
  const [course, data, t] = await Promise.all([getCourse(user, courseId), getLesson(courseId, lessonId), getTranslations("lessonForm")]);
  if (!course || !data || course.my_role !== "teacher") notFound();
  return (
    <div className="mx-auto max-w-3xl">
      <Link href={`/courses/${courseId}/lessons/${lessonId}`} className="text-sm font-semibold text-teal"><span aria-hidden className="inline-block rtl:rotate-180">←</span> {data.lesson.title}</Link>
      <h1 className="mt-2 text-3xl font-extrabold">{t("editTitle")}</h1>
      <LessonForm courseId={courseId} lesson={data.lesson} />
    </div>
  );
}
