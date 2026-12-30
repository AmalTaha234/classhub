// The latest tutor questions of a course. Row Level Security returns rows only
// to the course's teacher (and each student's own); the page shows this list to the teacher.
import "server-only";
import { createClient } from "../supabase/server";

export type TutorQuestionRow = {
  id: string;
  question: string;
  created_at: string;
  student_name: string;
  sources: { lessonId: string; title: string; position: number }[];
};

export async function getRecentTutorQuestions(courseId: string, limit = 20): Promise<TutorQuestionRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("tutor_questions")
    .select("id, question, created_at, sources, student:profiles!tutor_questions_user_id_fkey(full_name)")
    .eq("course_id", courseId).order("created_at", { ascending: false }).limit(limit);
  if (error) throw error;
  return ((data ?? []) as unknown as (Omit<TutorQuestionRow, "student_name"> & { student: { full_name: string } | null })[])
    .map(({ student, ...row }) => ({ ...row, student_name: student?.full_name ?? "" }));
}
