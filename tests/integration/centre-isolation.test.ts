// Integration test: the real database, the real policies. It signs in as demo
// users the way Supabase does (the user's id in the request claims, the
// "authenticated" role) and checks that each centre's data stays inside it.
// Needs DATABASE_URL in .env.local and the demo data (npm run db:reset).
import { config } from "dotenv";
import pg from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

config({ path: ".env.local" });
const url = process.env.DATABASE_URL;
const local = !!url && /localhost|127\.0\.0\.1|host=\//.test(url);

describe.skipIf(!url)("Centre isolation and roles", () => {
  let db: pg.Client;
  let nilePython: string;
  let deltaPython: string;
  let nileCentre: string;

  /** Runs one query as a demo user, inside a transaction that is rolled back. */
  async function asUser<T extends pg.QueryResultRow>(email: string, sql: string, params: unknown[] = []) {
    await db.query("begin");
    try {
      const { rows } = await db.query("select id from auth.users where email = $1", [email]);
      const id = rows[0].id as string;
      await db.query("select set_config('request.jwt.claims', $1, true), set_config('request.jwt.claim.sub', $2, true)",
        [JSON.stringify({ sub: id, role: "authenticated" }), id]);
      await db.query("set local role authenticated");
      return (await db.query<T>(sql, params)).rows;
    } finally {
      await db.query("rollback");
    }
  }

  beforeAll(async () => {
    db = new pg.Client({ connectionString: url, ssl: local ? false : { rejectUnauthorized: false } });
    await db.connect();
    const course = async (centre: string) => (await db.query(
      "select c.id from courses c join centres ce on ce.id = c.centre_id where ce.slug = $1 and c.title = 'Python Basics'",
      [centre])).rows[0].id as string;
    nilePython = await course("nile-academy");
    deltaPython = await course("delta-learning");
    nileCentre = (await db.query("select id from centres where slug = 'nile-academy'")).rows[0].id;
  });

  afterAll(async () => { await db?.end(); });

  it("Omar (Nile Academy) sees Nile's Python course and none of Delta Learning's", async () => {
    const rows = await asUser("omar@classhub.test", "select id from courses");
    expect(rows.map((r) => r.id)).toContain(nilePython);
    expect(rows.map((r) => r.id)).not.toContain(deltaPython);
  });

  it("Youssef (Delta Learning) cannot read Nile's lessons or assignments", async () => {
    const lessons = await asUser("youssef@classhub.test", "select id from lessons where course_id = $1", [nilePython]);
    const tasks = await asUser("youssef@classhub.test", "select id from assignments where course_id = $1", [nilePython]);
    expect([lessons.length, tasks.length]).toEqual([0, 0]);
  });

  it("Laila cannot read Omar's submission; Salma, their teacher, can", async () => {
    const laila = await asUser("laila@classhub.test", "select id from submissions");
    const salma = await asUser("salma@classhub.test", "select id from submissions");
    expect(laila).toHaveLength(0);
    expect(salma.length).toBeGreaterThan(0);
  });

  it("Karim, another centre's teacher, cannot add a lesson to Nile's course", async () => {
    await expect(asUser("karim@classhub.test",
      `insert into lessons (course_id, centre_id, position, title, body)
       values ($1, $2, 99, 'Injected lesson', 'This lesson should never be saved by another centre.')`,
      [nilePython, nileCentre])).rejects.toThrow(/row-level security/);
  });

  it("a student cannot give themselves a grade", async () => {
    await expect(asUser("laila@classhub.test",
      `insert into submissions (assignment_id, student_id, centre_id, body, grade)
       select a.id, auth.uid(), a.centre_id, 'my work', 100 from assignments a where a.course_id = $1 limit 1`,
      [nilePython])).rejects.toThrow(/permission denied|row-level security/);
  });
});
