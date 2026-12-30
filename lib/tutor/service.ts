// The AI tutor, end to end. Every step that touches the database runs as the
// signed-in user, so the database decides what they may do.
//  1. count the question (reserve_tutor_question: refuses over the daily limit)
//  2. embed the question (Gemini)
//  3. find the closest lesson parts of THIS course (match_lesson_chunks)
//  4. ask Gemini to answer from those parts only, as JSON
//  5. keep only sources we really sent; the server saves the answer in the log
import type { SupabaseClient } from "@supabase/supabase-js";
import { buildTutorPrompt, type Excerpt } from "./prompt";

export type TutorInput = { courseId: string; question: string; locale: "en" | "ar" };
export type TutorSource = { lessonId: string; title: string; position: number };
export type TutorResult =
  | { ok: true; answer: string; sources: TutorSource[]; remaining: number }
  | { ok: false; status: 403 | 429 | 502 | 503; code: "forbidden" | "rate_limited" | "upstream_error"; reason: string };

export type TutorDeps = {
  embed: (text: string) => Promise<number[]>;
  generate: (prompt: string) => Promise<{ answer?: unknown; used?: unknown }>;
  configured: boolean;
  /** Saves the answer in the log. The server does this with the service role (finding S1). */
  log: (entry: { courseId: string; question: string; answer: string; sources: TutorSource[] }) => Promise<void>;
};

type ChunkRow = { lesson_id: string; lesson_title: string; lesson_position: number; content: string; similarity: number };

const fail = (status: 403 | 429 | 502 | 503, code: "forbidden" | "rate_limited" | "upstream_error", reason: string): TutorResult =>
  ({ ok: false, status, code, reason });

export async function askTutor(supabase: SupabaseClient, input: TutorInput, deps: TutorDeps): Promise<TutorResult> {
  // No key: say so before counting the question.
  if (!deps.configured) return fail(503, "upstream_error", "not_configured");

  const { data: course } = await supabase.from("courses").select("id, title").eq("id", input.courseId).maybeSingle();
  if (!course) return fail(403, "forbidden", "not_your_course");

  const reserved = await supabase.rpc("reserve_tutor_question", { p_course_id: input.courseId });
  if (reserved.error) {
    if (reserved.error.message.includes("DAILY_LIMIT_REACHED")) return fail(429, "rate_limited", "daily_limit");
    if (reserved.error.message.includes("NOT_ALLOWED")) return fail(403, "forbidden", "not_your_course");
    throw reserved.error;
  }
  const remaining = reserved.data as number;

  let embedding: number[];
  try {
    embedding = await deps.embed(input.question);
  } catch {
    return fail(502, "upstream_error", "ai_failed");
  }

  const matched = await supabase.rpc("match_lesson_chunks", {
    p_course_id: input.courseId,
    p_embedding: JSON.stringify(embedding),
    p_count: 5,
  });
  if (matched.error) throw matched.error;
  const rows = (matched.data ?? []) as ChunkRow[];
  if (rows.length === 0) return fail(503, "upstream_error", "not_indexed");

  const excerpts: Excerpt[] = rows.map((r, i) => ({
    n: i + 1, lessonTitle: r.lesson_title, lessonPosition: r.lesson_position, content: r.content,
  }));

  let reply: { answer?: unknown; used?: unknown };
  try {
    reply = await deps.generate(buildTutorPrompt({ courseTitle: course.title, question: input.question, excerpts, locale: input.locale }));
  } catch {
    return fail(502, "upstream_error", "ai_failed");
  }
  const answer = typeof reply.answer === "string" ? reply.answer.trim().slice(0, 4000) : "";
  if (!answer) return fail(502, "upstream_error", "ai_failed");

  // Keep only excerpt numbers we sent, and name each lesson once.
  const used = Array.isArray(reply.used) ? reply.used.filter((n): n is number => Number.isInteger(n)) : [];
  const sources: TutorSource[] = [];
  for (const n of used) {
    const row = rows[n - 1];
    if (row && !sources.some((s) => s.lessonId === row.lesson_id)) {
      sources.push({ lessonId: row.lesson_id, title: row.lesson_title, position: row.lesson_position });
    }
  }
  sources.sort((a, b) => a.position - b.position);

  await deps.log({ courseId: input.courseId, question: input.question, answer, sources });

  return { ok: true, answer, sources, remaining };
}
