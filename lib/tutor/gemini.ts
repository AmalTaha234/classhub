// The two Gemini calls the tutor makes, on the server only.
// `server-only` makes the build fail if a browser component imports this file,
// so GEMINI_API_KEY can never reach the browser.
import "server-only";
import { GoogleGenAI } from "@google/genai";
import { EMBED_DIMENSIONS, EMBED_MODEL, RESPONSE_SCHEMA, TUTOR_MODEL } from "./prompt";

export const AI_TIMEOUT_MS = 15_000;

function client() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is not set");
  return new GoogleGenAI({ apiKey });
}

async function embed(text: string, taskType: "RETRIEVAL_QUERY" | "RETRIEVAL_DOCUMENT"): Promise<number[]> {
  const response = await client().models.embedContent({
    model: EMBED_MODEL,
    contents: text,
    config: { taskType, outputDimensionality: EMBED_DIMENSIONS, abortSignal: AbortSignal.timeout(AI_TIMEOUT_MS) },
  });
  const values = response.embeddings?.[0]?.values;
  if (!values || values.length !== EMBED_DIMENSIONS) throw new Error("Unexpected embedding size");
  return values;
}

/** Turns a question into 768 numbers that capture its meaning. */
export const embedQuestion = (text: string) => embed(text, "RETRIEVAL_QUERY");

/** Turns a lesson part into 768 numbers, for the search. */
export const embedLessonPart = (text: string) => embed(text, "RETRIEVAL_DOCUMENT");

/** Asks the model for { answer, used } as JSON. */
export async function generateTutorAnswer(prompt: string): Promise<{ answer?: unknown; used?: unknown }> {
  const response = await client().models.generateContent({
    model: TUTOR_MODEL,
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: RESPONSE_SCHEMA,
      temperature: 0.3,
      abortSignal: AbortSignal.timeout(AI_TIMEOUT_MS),
    },
  });
  return JSON.parse(response.text ?? "{}");
}
