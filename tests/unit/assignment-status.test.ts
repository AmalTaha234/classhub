import { describe, expect, it } from "vitest";
import { assignmentStatus } from "@/lib/assignments";

const now = new Date("2026-12-20T10:00:00Z");
const inDays = (d: number) => new Date(now.getTime() + d * 86_400_000).toISOString();

describe("assignmentStatus", () => {
  it("is upcoming when the due date is more than 2 days away", () => {
    expect(assignmentStatus(inDays(5), null, now)).toBe("upcoming");
  });
  it("is due soon within 2 days", () => {
    expect(assignmentStatus(inDays(1.5), null, now)).toBe("due-soon");
  });
  it("is missed after the due date with no submission", () => {
    expect(assignmentStatus(inDays(-1), null, now)).toBe("missed");
  });
  it("is handed in, or handed in late, by the submission time", () => {
    expect(assignmentStatus(inDays(1), { submitted_at: inDays(-1), grade: null }, now)).toBe("submitted");
    expect(assignmentStatus(inDays(-2), { submitted_at: inDays(-1), grade: null }, now)).toBe("late");
  });
  it("is graded once there is a grade, even if late", () => {
    expect(assignmentStatus(inDays(-2), { submitted_at: inDays(-1), grade: 70 }, now)).toBe("graded");
  });
});
