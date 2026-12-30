// The status a student sees for an assignment, from its due date and their submission.
// Pure function, so it is easy to test (tests/unit/assignment-status.test.ts).
export type AssignmentStatus = "graded" | "submitted" | "late" | "missed" | "due-soon" | "upcoming";

const DAY = 86_400_000;

export function assignmentStatus(
  dueAt: string,
  submission: { submitted_at: string; grade: number | null } | null,
  now: Date = new Date(),
): AssignmentStatus {
  const due = new Date(dueAt).getTime();
  if (submission) {
    if (submission.grade !== null) return "graded";
    return new Date(submission.submitted_at).getTime() > due ? "late" : "submitted";
  }
  if (now.getTime() > due) return "missed";
  return due - now.getTime() <= 2 * DAY ? "due-soon" : "upcoming";
}
