// GET /api/health  (public, for monitoring and the release smoke test)
// { status: "ok" | "down", version, commit, environment, database, time }
// 200 when ClassHub and its database answer, 503 when the database does not.
// It never shows a key, an error message from the database or anyone's data.
import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { appEnv } from "@/lib/env";
import { version } from "@/package.json";

export const dynamic = "force-dynamic";

async function databaseAnswers(): Promise<boolean> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return false;
  try {
    const supabase = createClient(url, key, { auth: { persistSession: false } });
    const { data, error } = await Promise.race([
      supabase.rpc("health_check"),
      new Promise<{ data: null; error: Error }>((resolve) => setTimeout(() => resolve({ data: null, error: new Error("timeout") }), 3000)),
    ]);
    return !error && data === "ok";
  } catch {
    return false;
  }
}

export async function GET() {
  const database = (await databaseAnswers()) ? "ok" : "down";
  const body = {
    status: database === "ok" ? "ok" : "down",
    version,
    commit: (process.env.VERCEL_GIT_COMMIT_SHA ?? "local").slice(0, 7),
    environment: appEnv(),
    database,
    time: new Date().toISOString(),
  };
  return NextResponse.json(body, { status: database === "ok" ? 200 : 503, headers: { "Cache-Control": "no-store" } });
}
