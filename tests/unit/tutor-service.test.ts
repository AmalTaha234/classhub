// The tutor's steps, with a fake database and a fake Gemini.
import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
import { askTutor, type TutorDeps } from "@/lib/tutor/service";

const COURSE = "6f1c2a7e-3b0d-4c55-9a1e-2f4b8c9d0e11";
const chunks = [
  { lesson_id: "l3", lesson_title: "Loops", lesson_position: 3, content: "range(1, 11)…", similarity: 0.8 },
  { lesson_id: "l1", lesson_title: "Variables", lesson_position: 1, content: "score = 10…", similarity: 0.5 },
];

function fakeDb(opts: { reserveError?: string; chunks?: typeof chunks; course?: boolean } = {}) {
  const rpc = vi.fn(async (name: string) => {
    if (name === "reserve_tutor_question") return opts.reserveError ? { data: null, error: { message: opts.reserveError } } : { data: 7, error: null };
    if (name === "match_lesson_chunks") return { data: opts.chunks ?? chunks, error: null };
    return { data: "log-id", error: null };
  });
  const maybeSingle = vi.fn(async () => ({ data: opts.course === false ? null : { id: COURSE, title: "Python Basics" } }));
  const supabase = { rpc, from: () => ({ select: () => ({ eq: () => ({ maybeSingle }) }) }) } as unknown as SupabaseClient;
  return { supabase, rpc };
}

const deps = (over: Partial<TutorDeps> = {}): TutorDeps => ({
  configured: true,
  embed: vi.fn(async () => new Array(768).fill(0.01)),
  generate: vi.fn(async () => ({ answer: "range(1, 11) gives 1 to 10.", used: [1, 1, 9] })),
  log: vi.fn(async () => {}),
  ...over,
});

const input = { courseId: COURSE, question: "What does range(1, 11) give?", locale: "en" as const };

describe("askTutor", () => {
  it("answers with sources it really sent, once each, and saves the answer", async () => {
    const { supabase, rpc } = fakeDb();
    const d = deps();
    const result = await askTutor(supabase, input, d);
    expect(result).toEqual({ ok: true, answer: "range(1, 11) gives 1 to 10.", remaining: 7,
      sources: [{ lessonId: "l3", title: "Loops", position: 3 }] });
    expect(d.log).toHaveBeenCalledWith(expect.objectContaining({ courseId: COURSE, answer: "range(1, 11) gives 1 to 10." }));
    expect(rpc).not.toHaveBeenCalledWith("log_tutor_answer", expect.anything());
  });

  it("says 503 before counting anything when there is no key", async () => {
    const { supabase, rpc } = fakeDb();
    const result = await askTutor(supabase, input, deps({ configured: false }));
    expect(result).toMatchObject({ ok: false, status: 503, reason: "not_configured" });
    expect(rpc).not.toHaveBeenCalled();
  });

  it("turns the database's limit into 429 and never calls Gemini", async () => {
    const d = deps();
    const result = await askTutor(fakeDb({ reserveError: "DAILY_LIMIT_REACHED" }).supabase, input, d);
    expect(result).toMatchObject({ ok: false, status: 429, reason: "daily_limit" });
    expect(d.embed).not.toHaveBeenCalled();
  });

  it("is 403 for a course the student cannot open", async () => {
    const result = await askTutor(fakeDb({ course: false }).supabase, input, deps());
    expect(result).toMatchObject({ ok: false, status: 403 });
  });

  it("is 503 when the lessons are not indexed yet", async () => {
    const result = await askTutor(fakeDb({ chunks: [] }).supabase, input, deps());
    expect(result).toMatchObject({ ok: false, status: 503, reason: "not_indexed" });
  });

  it("is 502 when Gemini fails or returns no answer", async () => {
    const failing = deps({ generate: vi.fn(async () => { throw new Error("timeout"); }) });
    expect(await askTutor(fakeDb().supabase, input, failing)).toMatchObject({ status: 502 });
    const empty = deps({ generate: vi.fn(async () => ({ used: [1] })) });
    expect(await askTutor(fakeDb().supabase, input, empty)).toMatchObject({ status: 502 });
  });
});
