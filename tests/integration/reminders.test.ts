// Integration test for assignment reminders (migration 0006): who gets a reminder, and
// that nobody gets the same reminder twice, even when two runs claim at the same moment.
// Needs DATABASE_URL and the demo data.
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
// "Tomorrow" for the test: the window around "Times table with a loop" (due in 2 days).
const window = ["now() + interval '1 day'", "now() + interval '3 days'"];

describe.skipIf(!url)("Assignment reminders in the database", () => {
  let db: pg.Client;

  async function claimAsServer(c: pg.Client, day: string) {
    await c.query("begin");
    await c.query("set local role service_role");
    const rows = (await c.query(`select * from claim_assignment_reminders($1, ${window[0]}, ${window[1]})`, [day])).rows;
    await c.query("commit");
    return rows;
  }
  const clear = () => db.query("delete from notification_log where kind = 'reminder' and period like '2099-%'");

  beforeAll(async () => { db = await connect(); await clear(); });
  afterAll(async () => { await clear(); await db?.end(); });

  it("claims one reminder for each enrolled student who has not handed in", async () => {
    const rows = await claimAsServer(db, "2099-01-01");
    // Nile Academy's Python Basics (Omar and Laila) and Delta Learning's (Youssef).
    expect(rows.map((r) => [r.student_email, r.assignment_title, r.centre_name]).sort()).toEqual([
      ["laila@classhub.test", "Times table with a loop", "Nile Academy"],
      ["omar@classhub.test", "Times table with a loop", "Nile Academy"],
      ["youssef@classhub.test", "Shopping list", "Delta Learning"],
    ]);
  });

  it("a second claim returns nothing, even on another day", async () => {
    expect(await claimAsServer(db, "2099-01-02")).toHaveLength(0);
  });

  it("two claims at the same moment never return the same reminder", async () => {
    await clear();
    const a = await connect();
    const b = await connect();
    try {
      for (const c of [a, b]) { await c.query("begin"); await c.query("set local role service_role"); }
      const sql = `select log_id from claim_assignment_reminders('2099-01-03', ${window[0]}, ${window[1]})`;
      const first = a.query(sql);
      await new Promise((r) => setTimeout(r, 100));
      const second = b.query(sql);
      const firstRows = (await first).rows;
      await a.query("commit");
      const secondRows = (await second).rows;
      await b.query("commit");
      expect(firstRows.length + secondRows.length).toBe(3);
      const ids = [...firstRows, ...secondRows].map((r) => r.log_id);
      expect(new Set(ids).size).toBe(3);
    } finally {
      await Promise.all([a.end(), b.end()]);
    }
  });

  it("a signed-in person cannot claim reminders", async () => {
    await db.query("begin");
    try {
      const id = (await db.query("select id from auth.users where email = 'omar@classhub.test'")).rows[0].id;
      await db.query("select set_config('request.jwt.claim.sub', $1, true)", [id]);
      await db.query("set local role authenticated");
      await expect(db.query(`select * from claim_assignment_reminders('2099-01-04', ${window[0]}, ${window[1]})`)).rejects.toThrow(/permission denied/);
    } finally {
      await db.query("rollback");
    }
  });

  it("the log refuses a reminder without an assignment", async () => {
    await expect(db.query(`insert into notification_log (kind, period, centre_id, recipient_id, student_id)
      select 'reminder', '2099-01-05', m.centre_id, m.user_id, m.user_id from memberships m join profiles p on p.id = m.user_id where p.full_name = 'Omar Tarek'`)).rejects.toThrow(/check constraint/);
  });
});
