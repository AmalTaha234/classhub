// Prepares the lessons for the AI tutor: splits every lesson into parts, gets
// an embedding for each part from Gemini, and saves them in lesson_chunks.
// Each lesson is replaced in one transaction, so the tutor never sees half a lesson.
// Safe to run again. A human runs it, because it uses DATABASE_URL and GEMINI_API_KEY.
//
// Usage: npm run tutor:index                (every lesson)
//        npm run tutor:index -- <course id> (one course)
import { GoogleGenAI } from "@google/genai";
import { connect, requireEnv } from "./db";
import { chunkLesson } from "../lib/tutor/chunk";
import { EMBED_DIMENSIONS, EMBED_MODEL } from "../lib/tutor/prompt";

const ai = new GoogleGenAI({ apiKey: requireEnv("GEMINI_API_KEY") });

async function embedDocument(text: string): Promise<number[]> {
  const response = await ai.models.embedContent({
    model: EMBED_MODEL,
    contents: text,
    config: { taskType: "RETRIEVAL_DOCUMENT", outputDimensionality: EMBED_DIMENSIONS },
  });
  const values = response.embeddings?.[0]?.values;
  if (!values || values.length !== EMBED_DIMENSIONS) throw new Error("Unexpected embedding size");
  return values;
}

async function main() {
  const courseId = process.argv[2];
  const db = await connect();
  const { rows: lessons } = await db.query(
    `select l.id, l.course_id, l.centre_id, l.title, l.body from public.lessons l
     where $1::uuid is null or l.course_id = $1::uuid order by l.course_id, l.position`,
    [courseId ?? null]);

  let parts = 0;
  for (const lesson of lessons) {
    const chunks = chunkLesson(lesson.title, lesson.body);
    const embeddings: number[][] = [];
    for (const chunk of chunks) embeddings.push(await embedDocument(chunk)); // one at a time: gentle on the free limits

    await db.query("begin");
    try {
      await db.query("delete from public.lesson_chunks where lesson_id = $1", [lesson.id]);
      for (const [i, chunk] of chunks.entries()) {
        await db.query(
          `insert into public.lesson_chunks (lesson_id, course_id, centre_id, chunk_index, content, embedding)
           values ($1, $2, $3, $4, $5, $6)`,
          [lesson.id, lesson.course_id, lesson.centre_id, i, chunk, JSON.stringify(embeddings[i])]);
      }
      await db.query("commit");
    } catch (error) {
      await db.query("rollback");
      throw error;
    }
    parts += chunks.length;
    console.log(`Indexed "${lesson.title}" (${chunks.length} part${chunks.length === 1 ? "" : "s"})`);
  }
  console.log(`Done: ${lessons.length} lessons, ${parts} parts.`);
  await db.end();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
