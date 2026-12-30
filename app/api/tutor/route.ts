// POST /api/tutor  { courseId, question, locale } → { answer, sources, remaining }
// The question is answered from the course's lessons only (lib/tutor/service.ts).
// Errors: 400 bad input, 401 signed out, 403 not their course, 429 daily limit,
// 502 the AI failed, 503 the tutor is not set up or the lessons are not indexed.
import { NextResponse, type NextRequest } from "next/server";
import { apiError, errors, getCaller, parseBody } from "@/lib/api";
import { embedQuestion, generateTutorAnswer } from "@/lib/tutor/gemini";
import { askTutor } from "@/lib/tutor/service";
import { createAdminClient } from "@/lib/supabase/admin";
import { tutorInput } from "@/lib/validation";
import { log } from "@/lib/log";

const MESSAGES: Record<string, string> = {
  not_configured: "The tutor is not set up yet.",
  not_your_course: "You can only ask about your own courses.",
  daily_limit: "You have used today's tutor questions. Try again tomorrow.",
  not_indexed: "This course's lessons are not ready for the tutor yet.",
  ai_failed: "The tutor could not answer just now. Please try again.",
};

export async function POST(request: NextRequest) {
  const caller = await getCaller(request);
  if (!caller) return errors.unauthorized();
  const { data, response } = await parseBody(request, tutorInput);
  if (response) return response;

  try {
    const result = await askTutor(caller.supabase, data, {
      embed: embedQuestion,
      generate: generateTutorAnswer,
      configured: Boolean(process.env.GEMINI_API_KEY),
      // Only the server may write the log (finding S1): the caller is already checked above.
      log: async (entry) => {
        const { error } = await createAdminClient().rpc("log_tutor_answer", {
          p_user_id: caller.userId, p_course_id: entry.courseId, p_question: entry.question,
          p_answer: entry.answer, p_sources: entry.sources,
        });
        if (error) log.error("tutor.log_failed", error, { course: entry.courseId });
      },
    });
    if (!result.ok) return apiError(result.status, result.code, MESSAGES[result.reason], { reason: result.reason });
    return NextResponse.json({ answer: result.answer, sources: result.sources, remaining: result.remaining });
  } catch (error) {
    log.error("tutor.failed", error, { course: data.courseId });
    return errors.server();
  }
}
