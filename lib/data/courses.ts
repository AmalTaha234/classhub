// Database reads for courses, lessons and assignments. Every query runs as the
// signed-in user, so Row Level Security decides what comes back.
import "server-only";
import { createClient } from "../supabase/server";
import type { CurrentUser } from "../auth";
import type { Assignment, CourseSummary, Lesson, Submission } from "../types";

type CourseRow = {
  id: string; title: string; description: string; centre_id: string; teacher_id: string;
  centres: { name: string; tutor_daily_limit?: number } | null; teacher: { full_name: string } | null; lessons: { count: number }[];
};

const COURSE_FIELDS = "id, title, description, centre_id, teacher_id, centres(name, tutor_daily_limit), teacher:profiles!courses_teacher_id_fkey(full_name), lessons(count)";

function roleIn(user: CurrentUser, row: { teacher_id: string; centre_id: string }): CourseSummary["my_role"] {
  if (row.teacher_id === user.id) return "teacher";
  const admin = user.memberships.some((m) => m.centre_id === row.centre_id && m.role === "admin");
  return admin ? "admin" : "student";
}

function toSummary(user: CurrentUser, row: CourseRow): CourseSummary {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    centre_name: row.centres?.name ?? "",
    teacher_name: row.teacher?.full_name ?? "",
    lesson_count: row.lessons?.[0]?.count ?? 0,
    my_role: roleIn(user, row),
  };
}

/** Every course this user can open, in any of their centres. */
export async function getMyCourses(user: CurrentUser): Promise<CourseSummary[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("courses").select(COURSE_FIELDS).order("title");
  if (error) throw error;
  return ((data ?? []) as unknown as CourseRow[]).map((row) => toSummary(user, row));
}

export type CourseDetail = CourseSummary & {
  centre_id: string;
  tutor_daily_limit: number;
  lessons: Pick<Lesson, "id" | "position" | "title">[];
  assignments: (Assignment & { submission: Pick<Submission, "submitted_at" | "grade"> | null })[];
};

/** One course with its lessons, assignments and (for a student) their own submissions. Null if not allowed. */
export async function getCourse(user: CurrentUser, courseId: string): Promise<CourseDetail | null> {
  const supabase = await createClient();
  const { data: row } = await supabase.from("courses").select(COURSE_FIELDS).eq("id", courseId).maybeSingle();
  if (!row) return null;

  const [{ data: lessons }, { data: assignments }, { data: mine }] = await Promise.all([
    supabase.from("lessons").select("id, position, title").eq("course_id", courseId).order("position"),
    supabase.from("assignments").select("id, course_id, title, instructions, due_at").eq("course_id", courseId).order("due_at"),
    supabase.from("submissions").select("assignment_id, submitted_at, grade").eq("student_id", user.id),
  ]);
  const byAssignment = new Map((mine ?? []).map((s) => [s.assignment_id, s]));

  return {
    ...toSummary(user, row as unknown as CourseRow),
    centre_id: (row as unknown as CourseRow).centre_id,
    tutor_daily_limit: (row as unknown as CourseRow).centres?.tutor_daily_limit ?? 10,
    lessons: lessons ?? [],
    assignments: (assignments ?? []).map((a) => ({ ...a, submission: byAssignment.get(a.id) ?? null })),
  };
}

/** One lesson, with the previous and next lesson for navigation. Null if not allowed. */
export async function getLesson(courseId: string, lessonId: string) {
  const supabase = await createClient();
  const { data: lesson } = await supabase.from("lessons")
    .select("id, course_id, position, title, body, updated_at").eq("id", lessonId).eq("course_id", courseId).maybeSingle();
  if (!lesson) return null;
  const { data: all } = await supabase.from("lessons").select("id, position, title").eq("course_id", courseId).order("position");
  const list = all ?? [];
  const i = list.findIndex((l) => l.id === lessonId);
  return { lesson: lesson as Lesson, previous: list[i - 1] ?? null, next: list[i + 1] ?? null };
}

export type AssignmentDetail = Assignment & {
  mine: Submission | null;
  submissions: (Submission & { student_name: string })[];
};

/** One assignment: the student's own submission, or every submission for its teacher. */
export async function getAssignment(courseId: string, assignmentId: string, userId: string): Promise<AssignmentDetail | null> {
  const supabase = await createClient();
  const { data: a } = await supabase.from("assignments")
    .select("id, course_id, title, instructions, due_at").eq("id", assignmentId).eq("course_id", courseId).maybeSingle();
  if (!a) return null;
  const { data: subs } = await supabase.from("submissions")
    .select("id, assignment_id, student_id, body, submitted_at, grade, feedback, student:profiles!submissions_student_id_fkey(full_name)")
    .eq("assignment_id", assignmentId).order("submitted_at");
  const list = ((subs ?? []) as unknown as (Submission & { student: { full_name: string } | null })[])
    .map(({ student, ...s }) => ({ ...s, student_name: student?.full_name ?? "" }));
  return { ...(a as Assignment), mine: list.find((s) => s.student_id === userId) ?? null, submissions: list };
}
