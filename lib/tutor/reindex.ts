// Prepares one lesson for the tutor after its teacher saves it: split it into
// parts, embed each part, and replace the old parts in one database call.
// Runs as the signed-in teacher, so save_lesson_chunks checks they teach the course.
import type { SupabaseClient } from "@supabase/supabase-js";
import { chunkLesson } from "./chunk";

export type ReindexDeps = { embed: (text: string) => Promise<number[]>; configured: boolean };

/** Returns true when the tutor now uses the new text, false when it will update later. */
export async function reindexLesson(
  supabase: SupabaseClient,
  lesson: { id: string; title: string; body: string },
  deps: ReindexDeps,
): Promise<boolean> {
  if (!deps.configured) return false;
  try {
    const parts = chunkLesson(lesson.title, lesson.body);
    const chunks: { content: string; embedding: number[] }[] = [];
    for (const content of parts) chunks.push({ content, embedding: await deps.embed(content) });
    const { error } = await supabase.rpc("save_lesson_chunks", { p_lesson_id: lesson.id, p_chunks: chunks });
    if (error) throw error;
    return true;
  } catch (error) {
    console.warn("[tutor] re-index failed, the lesson is saved:", (error as Error).message);
    return false;
  }
}
