// Integration test for the tutor's database functions: the real policies,
// signed in as demo users. Needs DATABASE_URL and the demo data (npm run db:reset).
import { config } from "dotenv";
import pg from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

config({ path: ".env.local" });
const url = process.env.DATABASE_URL;
const local = !!url && /localhost|127\.0\.0\.1|host=\//.test(url);
const connect = async () => {
  const c = new pg.Client({ connectionString: url, ssl: local ? false : { rejectUnauthorized: false } });
  await c.connect();
  return c;
};
const vector = JSON.stringify(Array.from({ length: 768 }, (_, i) => (i % 7) / 10));

describe.skipIf(!url)("AI tutor in the database", () => {
  let db: pg.Client;
  let nilePython: string;
  let ids: Record<string, string>;

  /** Signs a connection in as a demo user for the current transaction. */
  async function signIn(c: pg.Client, email: string) {
    await c.query("select set_config('request.jwt.claims', $1, true), set_config('request.jwt.claim.sub', $2, true)",
      [JSON.stringify({ sub: ids[email], role: "authenticated" }), ids[email]]);
    await c.query("set local role authenticated");
  }

  /** Runs one query as a demo user, inside a transaction that is rolled back. */
  async function asUser(email: string, sql: string, params: unknown[] = []) {
    await db.query("begin");
    try {
      await signIn(db, email);
      return (await db.query(sql, params)).rows;
    } finally {
      await db.query("rollback");
    }
  }

  beforeAll(async () => {
    db = await connect();
    ids = Object.fromEntries((await db.query("select email, id from auth.users")).rows.map((r) => [r.email, r.id]));
    nilePython = (await db.query(
      "select c.id from courses c join centres ce on ce.id = c.centre_id where ce.slug = 'nile-academy' and c.title = 'Python Basics'")).rows[0].id;
    // A lesson part to search, in case the lessons are not indexed on this database.
    await db.query(`insert into lesson_chunks (lesson_id, course_id, centre_id, chunk_index, content, embedding)
      select l.id, l.course_id, l.centre_id, 900, 'Integration test part', $1 from lessons l where l.course_id = $2 limit 1
      on conflict do nothing`, [vector, nilePython]);
  });

  afterAll(async () => {
    await db?.query("delete from lesson_chunks where chunk_index = 900");
    await db?.end();
  });

  it("Omar can search his course's lesson parts", async () => {
    const rows = await asUser("omar@classhub.test", "select * from match_lesson_chunks($1, $2, 3)", [nilePython, vector]);
    expect(rows.length).toBeGreaterThan(0);
  });

  it("Youssef (Delta Learning) is refused, and cannot read the parts table at all", async () => {
    await expect(asUser("youssef@classhub.test", "select * from match_lesson_chunks($1, $2, 3)", [nilePython, vector]))
      .rejects.toThrow(/NOT_ALLOWED/);
    await expect(asUser("youssef@classhub.test", "select * from lesson_chunks")).rejects.toThrow(/permission denied/);
  });

  it("the question after the daily limit is refused", async () => {
    const limit = (await db.query("select tutor_daily_limit from centres where slug = 'nile-academy'")).rows[0].tutor_daily_limit;
    await db.query("begin");
    try {
      await signIn(db, "laila@classhub.test");
      for (let i = 0; i < limit; i++) await db.query("select reserve_tutor_question($1)", [nilePython]);
      await expect(db.query("select reserve_tutor_question($1)", [nilePython])).rejects.toThrow(/DAILY_LIMIT_REACHED/);
    } finally {
      await db.query("rollback");
    }
  });

  it("two questions sent at the same moment at the limit cannot both pass", async () => {
    const owner = await connect();
    const a = await connect();
    const b = await connect();
    const day = "(now() at time zone 'Africa/Cairo')::date";
    try {
      const limit = (await owner.query("select tutor_daily_limit from centres where slug = 'nile-academy'")).rows[0].tutor_daily_limit;
      // Omar has one question left today.
      await owner.query(`insert into tutor_usage (user_id, day, questions) values ($1, ${day}, $2)
        on conflict (user_id, day) do update set questions = excluded.questions`, [ids["omar@classhub.test"], limit - 1]);
      for (const c of [a, b]) { await c.query("begin"); await signIn(c, "omar@classhub.test"); }

      const first = a.query("select reserve_tutor_question($1) as left", [nilePython]);
      await new Promise((r) => setTimeout(r, 100));
      const second = b.query("select reserve_tutor_question($1) as left", [nilePython]).then(() => "passed", (e: Error) => e.message);
      await first;
      await a.query("commit"); // the second waits for this row, then sees the limit
      expect(await second).toMatch(/DAILY_LIMIT_REACHED/);
      await b.query("rollback");
      const used = (await owner.query(`select questions from tutor_usage where user_id = $1 and day = ${day}`, [ids["omar@classhub.test"]])).rows[0].questions;
      expect(used).toBe(limit);
    } finally {
      await owner.query(`delete from tutor_usage where user_id = $1`, [ids["omar@classhub.test"]]);
      await Promise.all([owner.end(), a.end(), b.end()]);
    }
  });

  it("Omar's log is his own; Salma, the teacher, reads her course's questions", async () => {
    await db.query("begin");
    try {
      await db.query("set local role service_role"); // the server saves Omar's answer
      await db.query("select log_tutor_answer($1, $2, 'What is a loop?', 'A loop repeats code.', '[]')", [ids["omar@classhub.test"], nilePython]);
      await db.query("reset role");
      await signIn(db, "laila@classhub.test");
      const laila = await db.query("select id from tutor_questions where question = 'What is a loop?'");
      await db.query("reset role");
      await signIn(db, "salma@classhub.test");
      const salma = await db.query("select id from tutor_questions where question = 'What is a loop?'");
      expect([laila.rowCount, salma.rowCount]).toEqual([0, 1]);
    } finally {
      await db.query("rollback");
    }
  });
});
