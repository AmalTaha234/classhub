// Supabase client with the SERVICE ROLE key. It bypasses Row Level Security,
// so it must only be used on the server, after the code has already checked
// who the user is and what they are allowed to do.
//
// `server-only` makes the build fail if a browser component ever imports this.
import "server-only";
import { createClient } from "@supabase/supabase-js";

export function createAdminClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("SUPABASE_SERVICE_ROLE_KEY is not set");
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
