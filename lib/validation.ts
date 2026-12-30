// Zod schemas: what the server accepts. The database checks the same limits.
import { z } from "zod";

export const uuid = z.uuid();

export const lessonInput = z.object({
  courseId: uuid,
  lessonId: uuid.optional(),
  title: z.string().trim().min(3).max(120),
  body: z.string().trim().min(20).max(20000),
});

export const submissionInput = z.object({
  assignmentId: uuid,
  body: z.string().trim().min(1).max(8000),
});

export const signInInput = z.object({
  email: z.email(),
  password: z.string().min(6).max(72),
});

export const tutorInput = z.object({
  courseId: uuid,
  question: z.string().trim().min(3).max(500),
  locale: z.enum(["en", "ar"]).default("en"),
});

export const reportResultInput = z.object({
  id: uuid,
  status: z.enum(["sent", "failed"]),
  error: z.string().max(500).optional(),
});
