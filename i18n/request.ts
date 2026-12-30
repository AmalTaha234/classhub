// next-intl configuration: decides the language for each request.
// We do not put the language in the URL; it lives in the NEXT_LOCALE cookie,
// which the language switch in the header sets (see app/actions/preferences.ts).
import { cookies } from "next/headers";
import { getRequestConfig } from "next-intl/server";

export const LOCALES = ["en", "ar"] as const;
export type AppLocale = (typeof LOCALES)[number];
export const LOCALE_COOKIE = "NEXT_LOCALE";

export default getRequestConfig(async () => {
  const value = (await cookies()).get(LOCALE_COOKIE)?.value;
  const locale: AppLocale = value === "ar" ? "ar" : "en";
  return {
    locale,
    messages: (await import(`../messages/${locale}.json`)).default,
    timeZone: "Africa/Cairo",
  };
});
