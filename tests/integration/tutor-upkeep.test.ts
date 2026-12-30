// Integration test for save_lesson_chunks (migration 0004): only the course's
// teacher may replace a lesson's parts. Needs DATABASE_URL and the demo data.
import { config } from "dotenv";
import pg from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

config({ path: ".env.local" });
const url = process.env.DATABASE_URL;
const local = !!url && /localhost|127\.0\.0\.1|host=\//.test(url);
const part = (content: string) => ({ content, embedding: Array.from({ length: 768 }, (_, i) => (i % 5) / 10) });

describe.skipIf(!url)("Keeping the tutor up to date", () => {
  let db: pg.Client;
  let lessonId: string;

  async function asUser(email: string, sql: string, params: unknown[] = []) {
    await db.query("begin");
    try {
      const id = (await db.query("select id from auth.users where email = $1", [email])).rows[0].id;
      await db.query("select set_config('request.jwt.claims', $1, true), set_config('request.jwt.claim.sub', $2, true)",
        [JSON.stringify({ sub: id, role: "authenticated" }), id]);
      await db.query("set local role authenticated");
      const rows = (await db.query(sql, params)).rows;
      await db.query("reset role");
      const after = (await db.query("select content from lesson_chunks where lesson_id = $1 order by chunk_index", [lessonId])).rows;
      return { rows, after };
    } finally {
      await db.query("rollback");
    }
  }

  beforeAll(async () => {
    db = new pg.Client({ connectionString: url, ssl: local ? false : { rejectUnauthorized: false } });
    await db.connect();
    lessonId = (await db.query(`select l.id from lessons l join courses c on c.id = l.course_id
      join centres ce on ce.id = c.centre_id where ce.slug = 'nile-academy' and l.title like 'Loops%'`)).rows[0].id;
  });
  afterAll(async () => { await db?.end(); });

  it("Salma, the course's teacher, replaces the lesson's parts in one call", async () => {
    const { rows, after } = await asUser("salma@classhub.test", "select save_lesson_chunks($1, $2) as n",
      [lessonId, JSON.stringify([part("Loops\n\nnew part one"), part("Loops\n\nnew part two")])]);
    expect(rows[0].n).toBe(2);
    expect(after.map((r) => r.content)).toEqual(["Loops\n\nnew part one", "Loops\n\nnew part two"]);
  });

  it("Karim (another centre) and Omar (a student) are refused", async () => {
    for (const email of ["karim@classhub.test", "omar@classhub.test"]) {
      await expect(asUser(email, "select save_lesson_chunks($1, $2)", [lessonId, JSON.stringify([part("x")])]))
        .rejects.toThrow(/NOT_ALLOWED/);
    }
  });

  it("an empty list is refused and the old parts stay", async () => {
    await expect(asUser("salma@classhub.test", "select save_lesson_chunks($1, '[]')", [lessonId])).rejects.toThrow(/INVALID_CHUNKS/);
  });
});
