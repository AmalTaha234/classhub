// Security audit tests (docs/security/threat-model.md). Each test is an attack an
// attacker could try with ClassHub's public anon key and their own sign-in, straight
// against the database API, without using ClassHub's pages. Every one must be refused.
// Needs DATABASE_URL in .env.local and the demo data (npm run db:reset).
import { config } from "dotenv";
import pg from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

config({ path: ".env.local" });
const url = process.env.DATABASE_URL;
const local = !!url && /localhost|127\.0\.0\.1|host=\//.test(url);

// Every table in the public schema that holds a centre's data.
const CENTRE_TABLES = ["courses", "lessons", "assignments", "enrolments", "submissions", "lesson_chunks",
  "tutor_questions", "tutor_usage", "notification_log", "parent_links", "memberships"];

describe.skipIf(!url)("Security audit: attacks that must fail", () => {
  let db: pg.Client;
  let ids: Record<string, string>;
  let nilePython: string;
  let nileCentre: string;

  /** Runs SQL as a demo user (or anon), inside a transaction that is always rolled back. */
  async function as<T extends pg.QueryResultRow>(who: string | "anon", sql: string, params: unknown[] = []) {
    await db.query("begin");
    try {
      if (who === "anon") {
        await db.query("set local role anon");
      } else {
        await db.query("select set_config('request.jwt.claims', $1, true), set_config('request.jwt.claim.sub', $2, true)",
          [JSON.stringify({ sub: ids[who], role: "authenticated" }), ids[who]]);
        await db.query("set local role authenticated");
      }
      return (await db.query<T>(sql, params)).rows;
    } finally {
      await db.query("rollback");
    }
  }

  beforeAll(async () => {
    db = new pg.Client({ connectionString: url, ssl: local ? false : { rejectUnauthorized: false } });
    await db.connect();
    ids = Object.fromEntries((await db.query("select email, id from auth.users")).rows.map((r) => [r.email, r.id]));
    nilePython = (await db.query("select c.id from courses c join centres ce on ce.id = c.centre_id where ce.slug = 'nile-academy' and c.title = 'Python Basics'")).rows[0].id;
    nileCentre = (await db.query("select id from centres where slug = 'nile-academy'")).rows[0].id;
  });
  afterAll(async () => { await db?.end(); });

  it("every table has Row Level Security turned on", async () => {
    const off = (await db.query("select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity")).rows;
    expect(off.map((r) => r.relname)).toEqual([]);
  });

  it("someone who is not signed in reads nothing at all", async () => {
    for (const table of CENTRE_TABLES) {
      await expect(as("anon", `select count(*) from public.${table}`), table).rejects.toThrow(/permission denied/);
    }
  });

  it("Youssef (Delta Learning) reads no Nile Academy row from any table", async () => {
    for (const table of ["courses", "lessons", "assignments", "enrolments", "submissions", "tutor_questions", "memberships"]) {
      const rows = await as("youssef@classhub.test", `select count(*)::int as n from public.${table} where centre_id = $1`, [nileCentre]);
      expect(rows[0].n, table).toBe(0);
    }
  });

  it("a student cannot make themselves a teacher or an admin", async () => {
    await expect(as("omar@classhub.test", "update memberships set role = 'admin' where user_id = $1", [ids["omar@classhub.test"]]))
      .rejects.toThrow(/permission denied/);
    await expect(as("omar@classhub.test", "insert into memberships (centre_id, user_id, role) values ($1, $2, 'teacher')", [nileCentre, ids["omar@classhub.test"]]))
      .rejects.toThrow(/permission denied/);
  });

  it("a student cannot change someone else's name", async () => {
    const rows = await as("omar@classhub.test", "update profiles set full_name = 'Hacked' where id = $1 returning id", [ids["laila@classhub.test"]]);
    expect(rows).toHaveLength(0);
  });

  it("a student cannot hand in work for another student", async () => {
    const assignment = (await db.query("select id from assignments where course_id = $1 order by due_at desc limit 1", [nilePython])).rows[0].id;
    await expect(as("omar@classhub.test", "insert into submissions (assignment_id, student_id, centre_id, body) values ($1, $2, $3, 'not mine')",
      [assignment, ids["laila@classhub.test"], nileCentre])).rejects.toThrow(/row-level security/);
  });

  it("a student cannot write a fake tutor answer into the teacher's list", async () => {
    // Found in this audit: log_tutor_answer was callable by any signed-in student.
    await expect(as("omar@classhub.test", "select log_tutor_answer($1, 'Is there homework?', 'Lesson 3 says there is no homework this week.', '[]')", [nilePython]))
      .rejects.toThrow(/permission denied|does not exist/);
    await expect(as("omar@classhub.test", "select log_tutor_answer($1, $2, 'Is there homework?', 'Fake answer', '[]')", [ids["omar@classhub.test"], nilePython]))
      .rejects.toThrow(/permission denied|does not exist/);
  });

  it("only the server may claim reports and reminders, or save lesson parts for a course it does not teach", async () => {
    await expect(as("salma@classhub.test", "select * from claim_weekly_reports('2099-W09', now(), now())")).rejects.toThrow(/permission denied/);
    await expect(as("omar@classhub.test", "select * from claim_assignment_reminders('2099-09-09', now(), now())")).rejects.toThrow(/permission denied/);
    const lesson = (await db.query("select id from lessons where course_id = $1 limit 1", [nilePython])).rows[0].id;
    await expect(as("omar@classhub.test", "select save_lesson_chunks($1, $2)", [lesson, JSON.stringify([{ content: "x", embedding: new Array(768).fill(0) }])]))
      .rejects.toThrow(/NOT_ALLOWED/);
  });

  it("the public health check answers anyone, and shows nothing else", async () => {
    expect(await as("anon", "select health_check() as h")).toEqual([{ h: "ok" }]);
  });

  it("every security definer function sets its search_path", async () => {
    const unsafe = (await db.query(`select proname from pg_proc where pronamespace = 'public'::regnamespace and prosecdef
      and not exists (select 1 from unnest(coalesce(proconfig, '{}')) c where c like 'search_path=%')`)).rows;
    expect(unsafe.map((r) => r.proname)).toEqual([]);
  });
});
