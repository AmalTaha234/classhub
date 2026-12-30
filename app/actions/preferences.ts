"use server";
// Saves the interface language in a cookie, and on the profile when signed in.
import { cookies } from "next/headers";
import { LOCALE_COOKIE } from "@/i18n/request";
import { createClient } from "@/lib/supabase/server";

export async function setLocale(locale: "en" | "ar") {
  const value = locale === "ar" ? "ar" : "en";
  (await cookies()).set(LOCALE_COOKIE, value, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (user) await supabase.from("profiles").update({ locale: value }).eq("id", user.id);
}
