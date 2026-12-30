// GET /api/courses: the courses the caller can open (Row Level Security decides).
// Used by Bruno; the pages read the same data on the server.
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { errors, getCaller } from "@/lib/api";

export async function GET(request: NextRequest) {
  const caller = await getCaller(request);
  if (!caller) return errors.unauthorized();
  const { data, error } = await caller.supabase
    .from("courses").select("id, title, centre_id, centres(name)").order("title");
  if (error) return errors.server();
  return NextResponse.json({ courses: data });
}
