import { describe, expect, it } from "vitest";
import { lessonInput, submissionInput } from "@/lib/validation";

const id = "6f1c2a7e-3b0d-4c55-9a1e-2f4b8c9d0e11";

describe("lessonInput", () => {
  it("accepts a title and lesson text, trimmed", () => {
    const r = lessonInput.parse({ courseId: id, title: "  Loops  ", body: "A loop repeats a block of code." });
    expect(r.title).toBe("Loops");
  });
  it("refuses a short title or text, and a course id that is not a UUID", () => {
    expect(lessonInput.safeParse({ courseId: id, title: "Lo", body: "A loop repeats a block of code." }).success).toBe(false);
    expect(lessonInput.safeParse({ courseId: id, title: "Loops", body: "too short" }).success).toBe(false);
    expect(lessonInput.safeParse({ courseId: "1", title: "Loops", body: "A loop repeats a block of code." }).success).toBe(false);
  });
});

describe("submissionInput", () => {
  it("refuses an empty answer", () => {
    expect(submissionInput.safeParse({ assignmentId: id, body: "   " }).success).toBe(false);
  });
});
