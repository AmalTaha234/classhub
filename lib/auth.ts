// Who is signed in, and in which centres? Used by Server Components and Actions.
import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { createClient } from "./supabase/server";
import type { Membership, Profile } from "./types";

export type CurrentUser = { id: string; email: string | null; profile: Profile; memberships: Membership[] };

type MembershipRow = { centre_id: string; role: Membership["role"]; centres: { name: string; slug: string } | null };

/** The signed-in user with their profile and centre memberships, or null. Cached per request. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const [{ data: profile }, { data: rows }] = await Promise.all([
    supabase.from("profiles").select("id, full_name, locale").eq("id", user.id).single(),
    supabase.from("memberships").select("centre_id, role, centres(name, slug)").eq("user_id", user.id),
  ]);

  const memberships = ((rows ?? []) as unknown as MembershipRow[]).map((m) => ({
    centre_id: m.centre_id,
    role: m.role,
    centre_name: m.centres?.name ?? "",
    centre_slug: m.centres?.slug ?? "",
  }));

  return {
    id: user.id,
    email: user.email ?? null,
    profile: (profile as Profile) ?? { id: user.id, full_name: "", locale: "en" },
    memberships,
  };
});

/** Sends visitors to sign in (and back here afterwards) when they are signed out. */
export async function requireUser(next: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/sign-in?next=${encodeURIComponent(next)}`);
  return user;
}
