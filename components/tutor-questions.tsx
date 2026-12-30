// The teacher's view of what students ask the tutor in this course.
import { getLocale, getTranslations } from "next-intl/server";
import { getRecentTutorQuestions } from "@/lib/data/tutor";
import { formatDue } from "@/lib/format";
import { SparkIcon } from "./icons";
import { EmptyState } from "./states";

export async function TutorQuestions({ courseId }: { courseId: string }) {
  const [t, locale, rows] = await Promise.all([getTranslations("tutorQuestions"), getLocale(), getRecentTutorQuestions(courseId)]);
  return (
    <section aria-labelledby="tq-title">
      <h2 id="tq-title" className="flex items-center gap-2 text-xl font-bold"><SparkIcon className="size-5 text-teal" />{t("title")}</h2>
      <p className="mt-1 text-sm text-slate">{t("intro")}</p>
      {rows.length === 0 ? (
        <div className="mt-3"><EmptyState title={t("empty")} /></div>
      ) : (
        <ul className="card mt-3 divide-y divide-line">
          {rows.map((q) => (
            <li key={q.id} className="flex gap-3 p-4">
              <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-mint font-bold text-teal-deep">{q.student_name.charAt(0)}</span>
              <div>
              <p className="text-sm text-slate">{q.student_name} · {formatDue(q.created_at, locale as "en" | "ar")}</p>
              <p className="mt-1 font-semibold" dir="auto">{q.question}</p>
              {q.sources.length > 0 && (
                <p className="mt-1 text-sm text-slate">
                  {t("cited", { lessons: q.sources.map((s) => s.position).join(", ") })}
                </p>
              )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
