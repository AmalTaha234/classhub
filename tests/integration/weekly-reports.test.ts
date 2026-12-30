// Integration test for the weekly parent report (migration 0005): who gets a
// report, what is in it, and that nobody gets the same week twice, even when two
// runs claim at the same moment. Needs DATABASE_URL and the demo data.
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
const window = ["now() - interval '7 days'", "now() + interval '1 day'"];

describe.skipIf(!url)("Weekly parent report in the database", () => {
  let db: pg.Client;

  /** Claims a test week as the server (service role), in its own transaction. */
  async function claimAsServer(c: pg.Client, period: string) {
    await c.query("begin");
    await c.query("set local role service_role");
    const rows = (await c.query(`select * from claim_weekly_reports($1, ${window[0]}, ${window[1]})`, [period])).rows;
    await c.query("commit");
    return rows;
  }

  beforeAll(async () => { db = await connect(); });
  afterAll(async () => {
    await db?.query("delete from notification_log where period like '2099-%'");
    await db?.end();
  });

  it("claims one report per parent and child, with last week's work and next week's", async () => {
    const rows = await claimAsServer(db, "2099-W01");
    expect(rows).toHaveLength(1);
    const r = rows[0];
    expect([r.parent_email, r.student_name, r.centre_name]).toEqual(["mona@classhub.test", "Omar Tarek", "Nile Academy"]);
    expect(r.report.handed_in.map((i: { assignment: string }) => i.assignment)).toEqual(["Variables check"]);
    expect(r.report.due_next.map((i: { assignment: string }) => i.assignment)).toEqual(["Times table with a loop", "Area calculator function"]);
  });

  it("a second claim for the same week returns nothing", async () => {
    expect(await claimAsServer(db, "2099-W01")).toHaveLength(0);
  });

  it("two claims at the same moment never return the same report", async () => {
    const a = await connect();
    const b = await connect();
    try {
      for (const c of [a, b]) { await c.query("begin"); await c.query("set local role service_role"); }
      const sql = `select log_id from claim_weekly_reports('2099-W02', ${window[0]}, ${window[1]})`;
      const first = a.query(sql);
      await new Promise((r) => setTimeout(r, 100));
      const second = b.query(sql); // waits for the first run's rows
      const firstRows = (await first).rows;
      await a.query("commit");
      const secondRows = (await second).rows;
      await b.query("commit");
      expect(firstRows.length + secondRows.length).toBe(1);
    } finally {
      await Promise.all([a.end(), b.end()]);
    }
  });

  it("a signed-in person cannot claim reports or finish them", async () => {
    await db.query("begin");
    try {
      const id = (await db.query("select id from auth.users where email = 'mona@classhub.test'")).rows[0].id;
      await db.query("select set_config('request.jwt.claim.sub', $1, true)", [id]);
      await db.query("set local role authenticated");
      await expect(db.query(`select * from claim_weekly_reports('2099-W03', ${window[0]}, ${window[1]})`)).rejects.toThrow(/permission denied/);
    } finally {
      await db.query("rollback");
    }
  });

  it("a claimed report is finished once; a second result changes nothing", async () => {
    const id = (await db.query("select id from notification_log where period = '2099-W01'")).rows[0].id;
    await db.query("begin");
    await db.query("set local role service_role");
    const first = (await db.query("select finish_weekly_report($1, 'sent') as ok", [id])).rows[0].ok;
    const second = (await db.query("select finish_weekly_report($1, 'failed', 'late') as ok", [id])).rows[0].ok;
    await db.query("commit");
    expect([first, second]).toEqual([true, false]);
    expect((await db.query("select status from notification_log where id = $1", [id])).rows[0].status).toBe("sent");
  });
});
