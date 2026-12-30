// Shared helpers for the /api route handlers:
//  - one consistent error shape: { "error": { "code", "message" } }
//  - reading the caller from a session cookie or a Bearer token (for Bruno)
//  - validating request bodies with Zod
import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { ZodType } from "zod";
import { createClient, createClientWithToken } from "./supabase/server";

export type ErrorCode =
  | "bad_request" | "unauthorized" | "forbidden" | "not_found"
  | "conflict" | "rate_limited" | "upstream_error" | "server_error";

export function apiError(status: number, code: ErrorCode, message: string, details?: unknown) {
  return NextResponse.json({ error: { code, message, ...(details ? { details } : {}) } }, { status });
}

export const errors = {
  badRequest: (message = "The request is not valid.", details?: unknown) => apiError(400, "bad_request", message, details),
  unauthorized: () => apiError(401, "unauthorized", "Please sign in first."),
  forbidden: (message = "You are not allowed to do this.") => apiError(403, "forbidden", message),
  notFound: (what = "Resource") => apiError(404, "not_found", `${what} not found.`),
  server: (message = "Something went wrong on our side.") => apiError(500, "server_error", message),
};

export type Caller = { supabase: SupabaseClient; userId: string };

/**
 * Identifies the caller from the browser session cookie, or from an
 * `Authorization: Bearer <access token>` header (Bruno). Null when signed out.
 * The client acts as that user, so Row Level Security applies to every query.
 */
export async function getCaller(request: NextRequest): Promise<Caller | null> {
  const header = request.headers.get("authorization");
  const token = header?.toLowerCase().startsWith("bearer ") ? header.slice(7).trim() : null;
  const supabase = token ? createClientWithToken(token) : await createClient();
  const { data: { user } } = token ? await supabase.auth.getUser(token) : await supabase.auth.getUser();
  return user ? { supabase, userId: user.id } : null;
}

/** Parses a JSON body with a Zod schema; returns the data or a ready 400 response. */
export async function parseBody<T>(request: NextRequest, schema: ZodType<T>):
  Promise<{ data: T; response?: undefined } | { data?: undefined; response: NextResponse }> {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return { response: errors.badRequest("The body must be JSON.") };
  }
  const result = schema.safeParse(json);
  if (!result.success) return { response: errors.badRequest("Some fields are not valid.", result.error.issues) };
  return { data: result.data };
}
