// The MCP server's tools, with a fake database client.
import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
import { getLesson, listDueWork, listMyCourses } from "@/mcp/tools";

const now = new Date("2026-12-29T10:00:00Z");
const inDays = (d: number) => new Date(now.getTime() + d * 86_400_000).toISOString();

/** A tiny stand-in for the Supabase query builder: every call returns `this`, awaiting gives the table's rows. */
function fakeClient(tables: Record<string, unknown[]>) {
  const calls: { table: string; filters: unknown[][] }[] = [];
  const from = (table: string) => {
    const call = { table, filters: [] as unknown[][] };
    calls.push(call);
    const builder: Record<string, unknown> = {};
    for (const m of ["select", "order", "gte", "lte", "eq"]) builder[m] = (...args: unknown[]) => { call.filters.push([m, ...args]); return builder; };
    builder.maybeSingle = async () => ({ data: tables[table][0] ?? null, error: null });
    builder.then = (resolve: (v: unknown) => unknown) => resolve({ data: tables[table], error: null });
    return builder;
  };
  return { client: { from } as unknown as SupabaseClient, calls };
}

describe("list_my_courses", () => {
  it("returns plain course facts", async () => {
    const { client } = fakeClient({ courses: [{ id: "c1", title: "Python Basics", centres: { name: "Nile Academy" },
      teacher: { full_name: "Salma Nabil" }, lessons: [{ count: 4 }] }] });
    expect(await listMyCourses(client)).toEqual([{ course_id: "c1", title: "Python Basics", centre: "Nile Academy", teacher: "Salma Nabil", lessons: 4 }]);
  });
});

describe("list_due_work", () => {
  it("leaves out handed-in work and gives each item a status", async () => {
    const { client, calls } = fakeClient({
      assignments: [
        { id: "a1", title: "Variables check", due_at: inDays(-3), course_id: "c1", courses: { title: "Python Basics" } },
        { id: "a2", title: "Times table with a loop", due_at: inDays(1), course_id: "c1", courses: { title: "Python Basics" } },
        { id: "a3", title: "Area calculator function", due_at: inDays(5), course_id: "c1", courses: { title: "Python Basics" } },
      ],
      submissions: [{ assignment_id: "a1" }],
    });
    const work = await listDueWork(client, "omar", 7, now);
    expect(work.map((w) => [w.assignment, w.status])).toEqual([["Times table with a loop", "due-soon"], ["Area calculator function", "upcoming"]]);
    expect(calls.find((c) => c.table === "submissions")!.filters).toContainEqual(["eq", "student_id", "omar"]);
  });
});

describe("get_lesson", () => {
  it("returns the lesson, or null when there is none the person can open", async () => {
    const found = fakeClient({ lessons: [{ position: 3, title: "Loops", body: "A loop repeats code.", courses: { title: "Python Basics" } }] });
    expect(await getLesson(found.client, "c1", 3)).toEqual({ course: "Python Basics", position: 3, title: "Loops", text: "A loop repeats code." });
    expect(await getLesson(fakeClient({ lessons: [] }).client, "c1", 9)).toBeNull();
  });
});
