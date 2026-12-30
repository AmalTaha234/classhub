"use client";
// The AI tutor on a course page. It sends the question to /api/tutor and shows
// the answer with the lessons it came from. The Gemini key never comes here.
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { SparkIcon } from "./icons";
import { Notice } from "./states";

type Source = { lessonId: string; title: string; position: number };
type Reply = { question: string; answer: string; sources: Source[] };

export function TutorPanel({ courseId, dailyLimit }: { courseId: string; dailyLimit: number }) {
  const t = useTranslations("tutor");
  const locale = useLocale();
  const [question, setQuestion] = useState("");
  const [reply, setReply] = useState<Reply | null>(null);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function ask(e: React.FormEvent) {
    e.preventDefault();
    const q = question.trim();
    if (q.length < 3) return setError(t("error.short"));
    setPending(true);
    setError(null);
    try {
      const res = await fetch("/api/tutor", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ courseId, question: q, locale }),
      });
      const body = await res.json();
      if (!res.ok) {
        const reason: string = body?.error?.details?.reason ?? "";
        if (reason === "daily_limit") setRemaining(0);
        setError(t.has(`error.${reason}`) ? t(`error.${reason}`) : t("error.ai_failed"));
        return;
      }
      setReply({ question: q, answer: body.answer, sources: body.sources });
      setRemaining(body.remaining);
      setQuestion("");
    } catch {
      setError(t("error.ai_failed"));
    } finally {
      setPending(false);
    }
  }

  return (
    <section aria-labelledby="tutor-title" className="card overflow-hidden">
      <div className="banner p-5">
        <div className="relative z-10 flex items-center gap-3">
          <span aria-hidden className="grid size-10 place-items-center rounded-xl bg-white/15 ring-1 ring-white/25"><SparkIcon className="size-5" /></span>
          <div>
            <h2 id="tutor-title" className="text-lg font-bold">{t("title")}</h2>
            <span className="text-sm text-white/80" aria-live="polite">
              {t("remaining", { remaining: remaining ?? dailyLimit, limit: dailyLimit })}
            </span>
          </div>
        </div>
      </div>
      <div className="p-5">
      <p className="text-sm text-slate">{t("intro")}</p>

      <form onSubmit={ask} className="mt-4 space-y-3">
        <label htmlFor="tutor-question" className="label">{t("label")}</label>
        <textarea id="tutor-question" value={question} onChange={(e) => setQuestion(e.target.value)}
          rows={3} maxLength={500} className="field" placeholder={t("placeholder")} dir="auto" />
        <button type="submit" className="btn btn-primary w-full" disabled={pending || remaining === 0}>
          {pending ? t("thinking") : t("ask")}
        </button>
      </form>

      <div aria-live="polite" className="mt-4 space-y-3">
        {error && <Notice tone="error">{error}</Notice>}
        {reply && (
          <div className="space-y-2">
            <p className="ms-8 rounded-2xl rounded-ee-sm bg-paper px-4 py-2 text-sm font-semibold" dir="auto">{reply.question}</p>
            <div className="me-4 rounded-2xl rounded-es-sm border border-mint bg-teal-soft p-4">
              <p className="whitespace-pre-line leading-relaxed" dir="auto">{reply.answer}</p>
              {reply.sources.length > 0 && (
                <p className="mt-3 flex flex-wrap items-center gap-1.5 text-sm">
                  <span className="font-semibold">{t("sources")}</span>
                  {reply.sources.map((s) => (
                    <Link key={s.lessonId} href={`/courses/${courseId}/lessons/${s.lessonId}`}
                      className="rounded-full bg-white px-2.5 py-0.5 font-semibold text-teal ring-1 ring-mint hover:bg-mint">
                      {t("lesson", { n: s.position, title: s.title })}
                    </Link>
                  ))}
                </p>
              )}
            </div>
          </div>
        )}
      </div>
      <p className="mt-4 text-xs text-slate">{t("note")}</p>
      </div>
    </section>
  );
}
