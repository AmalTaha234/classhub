// Re-indexing a lesson after its teacher saves it, with a fake database and a fake Gemini.
import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
import { reindexLesson } from "@/lib/tutor/reindex";

const lesson = { id: "l3", title: "Loops", body: "A loop repeats code.\n\nrange(0, 10, 2) counts in twos." };
const fakeDb = (error: unknown = null) => {
  const rpc = vi.fn(async () => ({ data: 1, error }));
  return { supabase: { rpc } as unknown as SupabaseClient, rpc };
};

describe("reindexLesson", () => {
  it("sends every part with its embedding in one call", async () => {
    const { supabase, rpc } = fakeDb();
    const ok = await reindexLesson(supabase, lesson, { configured: true, embed: async () => new Array(768).fill(0.1) });
    expect(ok).toBe(true);
    expect(rpc).toHaveBeenCalledTimes(1);
    expect(rpc).toHaveBeenCalledWith("save_lesson_chunks", {
      p_lesson_id: "l3",
      p_chunks: [{ content: expect.stringContaining("range(0, 10, 2)"), embedding: expect.any(Array) }],
    });
  });

  it("says 'later' without a key, and never calls the database", async () => {
    const { supabase, rpc } = fakeDb();
    expect(await reindexLesson(supabase, lesson, { configured: false, embed: vi.fn() })).toBe(false);
    expect(rpc).not.toHaveBeenCalled();
  });

  it("says 'later' when Gemini or the database fails", async () => {
    const failingEmbed = { configured: true, embed: async () => { throw new Error("timeout"); } };
    expect(await reindexLesson(fakeDb().supabase, lesson, failingEmbed)).toBe(false);
    const refused = { configured: true, embed: async () => new Array(768).fill(0.1) };
    expect(await reindexLesson(fakeDb({ message: "NOT_ALLOWED" }).supabase, lesson, refused)).toBe(false);
  });
});
