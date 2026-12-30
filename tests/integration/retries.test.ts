// Integration test for migration 0008: failed emails are claimed again, at most 3 times,
// a sent one never, and two runs at the same moment never retry the same report.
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

describe.skipIf(!url)("Retrying failed emails", () => {
  let db: pg.Client;
  const claim = async (c: pg.Client, period: string) => {
    await c.query("begin");
    await c.query("set local role service_role");
    const rows = (await c.query(`select log_id from claim_weekly_reports($1, ${window[0]}, ${window[1]})`, [period])).rows;
    await c.query("commit");
    return rows.map((r) => r.log_id as string);
  };
  const finish = async (id: string, status: "sent" | "failed") => {
    await db.query("begin");
    await db.query("set local role service_role");
    await db.query("select finish_weekly_report($1, $2, 'test')", [id, status]);
    await db.query("commit");
  };
  const attempts = async (id: string) => (await db.query("select attempts, status from notification_log where id = $1", [id])).rows[0];

  beforeAll(async () => { db = await connect(); });
  afterAll(async () => {
    await db?.query("delete from notification_log where period like '2098-%'");
    await db?.end();
  });

  it("a failed report is claimed again, up to 3 attempts, then left failed", async () => {
    const [id] = await claim(db, "2098-W01");
    await finish(id, "failed");
    expect(await claim(db, "2098-W01")).toEqual([id]);
    expect(await attempts(id)).toEqual({ attempts: 2, status: "claimed" });
    await finish(id, "failed");
    expect(await claim(db, "2098-W01")).toEqual([id]);
    await finish(id, "failed");
    expect(await claim(db, "2098-W01")).toEqual([]);
    expect(await attempts(id)).toEqual({ attempts: 3, status: "failed" });
  });

  it("a sent report is never claimed again", async () => {
    const [id] = await claim(db, "2098-W02");
    await finish(id, "sent");
    expect(await claim(db, "2098-W02")).toEqual([]);
  });

  it("two runs at the same moment never retry the same failed report", async () => {
    const [id] = await claim(db, "2098-W03");
    await finish(id, "failed");
    const a = await connect();
    const b = await connect();
    try {
      for (const c of [a, b]) { await c.query("begin"); await c.query("set local role service_role"); }
      const sql = `select log_id from claim_weekly_reports('2098-W03', ${window[0]}, ${window[1]})`;
      const first = a.query(sql);
      await new Promise((r) => setTimeout(r, 100));
      const second = b.query(sql);
      const firstRows = (await first).rows;
      await a.query("commit");
      const secondRows = (await second).rows;
      await b.query("commit");
      expect(firstRows.length + secondRows.length).toBe(1);
      expect((await attempts(id)).attempts).toBe(2);
    } finally {
      await Promise.all([a.end(), b.end()]);
    }
  });
});
