// Shared helpers for the database scripts (migrate and seed).
// These scripts run on your machine or in CI, never in the browser.
import { config } from "dotenv";
import pg from "pg";

config({ path: ".env.local" });
config(); // also read .env if present (CI)

export function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    console.error(`Missing ${name}. Add it to .env.local (see .env.example).`);
    process.exit(1);
  }
  return value;
}

export async function connect(): Promise<pg.Client> {
  const url = requireEnv("DATABASE_URL");
  // Supabase needs SSL; a database on your own machine does not.
  const local = /localhost|127\.0\.0\.1|host=\//.test(url);
  const client = new pg.Client({ connectionString: url, ssl: local ? false : { rejectUnauthorized: false } });
  await client.connect();
  return client;
}
