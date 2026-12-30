"use server";
// Saving a lesson. Only the course's teacher can: Row Level Security refuses
// anyone else, so an empty result means "not allowed".
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { embedLessonPart } from "@/lib/tutor/gemini";
import { reindexLesson } from "@/lib/tutor/reindex";
import { lessonInput } from "@/lib/validation";

export type LessonFormState = { error?: "invalid" | "forbidden" | "server" };

export async function saveLesson(_prev: LessonFormState, form: FormData): Promise<LessonFormState> {
  const parsed = lessonInput.safeParse({
    courseId: form.get("courseId"),
    lessonId: form.get("lessonId") || undefined,
    title: form.get("title"),
    body: form.get("body"),
  });
  if (!parsed.success) return { error: "invalid" };
  const { courseId, lessonId, title, body } = parsed.data;
  const supabase = await createClient();

  let savedId: string | undefined;
  if (lessonId) {
    const { data, error } = await supabase.from("lessons")
      .update({ title, body, updated_at: new Date().toISOString() })
      .eq("id", lessonId).eq("course_id", courseId).select("id");
    if (error) return { error: "server" };
    savedId = data?.[0]?.id;
  } else {
    // The new lesson goes after the last one. The course row gives its centre.
    const [{ data: course }, { data: last }] = await Promise.all([
      supabase.from("courses").select("centre_id").eq("id", courseId).maybeSingle(),
      supabase.from("lessons").select("position").eq("course_id", courseId).order("position", { ascending: false }).limit(1),
    ]);
    if (!course) return { error: "forbidden" };
    const { data, error } = await supabase.from("lessons")
      .insert({ course_id: courseId, centre_id: course.centre_id, position: (last?.[0]?.position ?? 0) + 1, title, body })
      .select("id");
    if (error) return { error: error.code === "42501" ? "forbidden" : "server" };
    savedId = data?.[0]?.id;
  }

  if (!savedId) return { error: "forbidden" };

  // Keep the tutor up to date. The lesson is saved either way.
  const tutorUpdated = await reindexLesson(supabase, { id: savedId, title, body }, {
    embed: embedLessonPart,
    configured: Boolean(process.env.GEMINI_API_KEY),
  });
  redirect(`/courses/${courseId}/lessons/${savedId}${tutorUpdated ? "" : "?tutor=later"}`);
}
