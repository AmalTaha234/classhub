"use server";
// Handing in an assignment. Row Level Security checks the student is enrolled,
// and the unique constraint allows one submission per student per assignment.
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { submissionInput } from "@/lib/validation";

export type SubmissionState = { ok?: boolean; error?: "invalid" | "already" | "forbidden" | "server" };

export async function submitAssignment(_prev: SubmissionState, form: FormData): Promise<SubmissionState> {
  const parsed = submissionInput.safeParse({ assignmentId: form.get("assignmentId"), body: form.get("body") });
  if (!parsed.success) return { error: "invalid" };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "forbidden" };

  const { data: assignment } = await supabase.from("assignments")
    .select("id, course_id, centre_id").eq("id", parsed.data.assignmentId).maybeSingle();
  if (!assignment) return { error: "forbidden" };

  const { error } = await supabase.from("submissions").insert({
    assignment_id: assignment.id, student_id: user.id, centre_id: assignment.centre_id, body: parsed.data.body,
  });
  if (error) {
    if (error.code === "23505") return { error: "already" }; // unique (assignment_id, student_id)
    if (error.code === "42501") return { error: "forbidden" }; // refused by a policy
    return { error: "server" };
  }
  revalidatePath(`/courses/${assignment.course_id}`);
  revalidatePath(`/courses/${assignment.course_id}/assignments/${assignment.id}`);
  return { ok: true };
}
