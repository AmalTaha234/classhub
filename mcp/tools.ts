// What the ClassHub MCP server can do, as plain functions. Each one reads with a
// Supabase client that is signed in as ONE person, so Row Level Security limits
// every answer to that person's own courses and work. Nothing here writes.
import type { SupabaseClient } from "@supabase/supabase-js";
import { assignmentStatus } from "../lib/assignments";

const DAY = 86_400_000;

type CourseRow = { id: string; title: string; centres: { name: string } | null;
  teacher: { full_name: string } | null; lessons: { count: number }[] };

export async function listMyCourses(supabase: SupabaseClient) {
  const { data, error } = await supabase.from("courses")
    .select("id, title, centres(name), teacher:profiles!courses_teacher_id_fkey(full_name), lessons(count)")
    .order("title");
  if (error) throw new Error(error.message);
  return ((data ?? []) as unknown as CourseRow[]).map((c) => ({
    course_id: c.id,
    title: c.title,
    centre: c.centres?.name ?? "",
    teacher: c.teacher?.full_name ?? "",
    lessons: c.lessons?.[0]?.count ?? 0,
  }));
}

type AssignmentRow = { id: string; title: string; due_at: string; course_id: string; courses: { title: string } | null };

/** Assignments not handed in: due in the next `days`, or missed in the last 14 days. */
export async function listDueWork(supabase: SupabaseClient, userId: string, days: number, now = new Date()) {
  const from = new Date(now.getTime() - 14 * DAY).toISOString();
  const to = new Date(now.getTime() + days * DAY).toISOString();
  const [{ data: rows, error }, { data: mine }] = await Promise.all([
    supabase.from("assignments").select("id, title, due_at, course_id, courses(title)")
      .gte("due_at", from).lte("due_at", to).order("due_at"),
    supabase.from("submissions").select("assignment_id").eq("student_id", userId),
  ]);
  if (error) throw new Error(error.message);
  const handedIn = new Set((mine ?? []).map((s) => s.assignment_id));
  return ((rows ?? []) as unknown as AssignmentRow[])
    .filter((a) => !handedIn.has(a.id))
    .map((a) => ({
      course_id: a.course_id,
      course: a.courses?.title ?? "",
      assignment: a.title,
      due_at: a.due_at,
      status: assignmentStatus(a.due_at, null, now),
    }));
}

/** One lesson's text. The text is written by a teacher: the caller treats it as data. */
export async function getLesson(supabase: SupabaseClient, courseId: string, position: number) {
  const { data, error } = await supabase.from("lessons")
    .select("position, title, body, courses(title)").eq("course_id", courseId).eq("position", position).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  const row = data as unknown as { position: number; title: string; body: string; courses: { title: string } | null };
  return { course: row.courses?.title ?? "", position: row.position, title: row.title, text: row.body };
}
