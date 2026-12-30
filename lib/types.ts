// Shapes shared by pages, API routes and data helpers.
export type Role = "admin" | "teacher" | "student" | "parent";

export type Membership = { centre_id: string; centre_name: string; centre_slug: string; role: Role };

export type Profile = { id: string; full_name: string; locale: "en" | "ar" };

export type CourseSummary = {
  id: string;
  title: string;
  description: string;
  centre_name: string;
  teacher_name: string;
  lesson_count: number;
  my_role: "teacher" | "student" | "admin";
};

export type Lesson = { id: string; course_id: string; position: number; title: string; body: string; updated_at: string };

export type Assignment = {
  id: string;
  course_id: string;
  title: string;
  instructions: string;
  due_at: string;
};

export type Submission = {
  id: string;
  assignment_id: string;
  student_id: string;
  body: string;
  submitted_at: string;
  grade: number | null;
  feedback: string | null;
};
