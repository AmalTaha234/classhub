// Applies every SQL file in supabase/migrations that has not run yet, in
// filename order. Each file runs inside its own transaction, so a failing
// migration leaves the database unchanged.
//
// Usage: npm run db:migrate
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { connect } from "./db";

const dir = path.join(process.cwd(), "supabase", "migrations");

async function main() {
  const db = await connect();
  // Bookkeeping lives in a private schema that the public API cannot reach.
  await db.query(`
    create schema if not exists private;
    create table if not exists private.schema_migrations (
      name text primary key,
      applied_at timestamptz not null default now()
    );
  `);

  const applied = new Set(
    (await db.query("select name from private.schema_migrations")).rows.map((r) => r.name),
  );
  const files = readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();

  for (const file of files) {
    if (applied.has(file)) continue;
    const sql = readFileSync(path.join(dir, file), "utf8");
    process.stdout.write(`Applying ${file} ... `);
    try {
      await db.query("begin");
      await db.query(sql);
      await db.query("insert into private.schema_migrations (name) values ($1)", [file]);
      await db.query("commit");
      console.log("done");
    } catch (error) {
      await db.query("rollback");
      console.log("failed");
      throw error;
    }
  }

  console.log("Database is up to date.");
  await db.end();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
