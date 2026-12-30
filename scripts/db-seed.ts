// Seeds ClassHub with two fictional centres, their people, courses, lessons and
// assignments. Safe to run again: it clears the app tables and re-inserts them.
// Demo users are created (or their password reset) through Supabase Auth.
//
// Usage: npm run db:seed      (npm run db:reset runs migrate + seed)
import { createClient } from "@supabase/supabase-js";
import { connect, requireEnv } from "./db";
import { seedData } from "./seed-core";
import { DEMO_PASSWORD, users } from "./seed-data";

/** Creates each demo user, or resets the password if the user already exists. */
async function ensureUsers(): Promise<Map<string, string>> {
  const supabase = createClient(requireEnv("NEXT_PUBLIC_SUPABASE_URL"), requireEnv("SUPABASE_SERVICE_ROLE_KEY"), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const ids = new Map<string, string>();
  const { data: existing, error } = await supabase.auth.admin.listUsers({ perPage: 1000 });
  if (error) throw error;

  for (const u of users) {
    const found = existing.users.find((x) => x.email === u.email);
    if (found) {
      await supabase.auth.admin.updateUserById(found.id, { password: DEMO_PASSWORD, user_metadata: { full_name: u.name } });
      ids.set(u.email, found.id);
    } else {
      const { data, error: createError } = await supabase.auth.admin.createUser({
        email: u.email, password: DEMO_PASSWORD, email_confirm: true, user_metadata: { full_name: u.name },
      });
      if (createError) throw createError;
      ids.set(u.email, data.user.id);
    }
  }
  return ids;
}

async function main() {
  // Demo data has a public password: never in production (finding S4).
  if (process.env.APP_ENV === "production" || process.env.VERCEL_ENV === "production") {
    throw new Error("db:seed refuses to run with APP_ENV=production: demo users have a public password.");
  }
  const ids = await ensureUsers();
  const db = await connect();
  try {
    await seedData(db, ids);
  } finally {
    await db.end();
  }
  console.log(`Seeded 2 centres and ${ids.size} demo users. Password for all: ${DEMO_PASSWORD}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
