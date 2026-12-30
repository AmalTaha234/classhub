// The top bar: logo, the signed-in person, language switch and sign-out.
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { getCurrentUser } from "@/lib/auth";
import { LanguageSwitch } from "./language-switch";
import { Logo } from "./logo";

export async function Header() {
  const [t, locale, user] = await Promise.all([getTranslations("header"), getLocale(), getCurrentUser()]);
  const name = user ? user.profile.full_name || user.email || "" : "";
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-white/90 backdrop-blur">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:start-2 focus:top-2 focus:rounded focus:bg-white focus:p-2">
        {t("skip")}
      </a>
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link href="/" aria-label="ClassHub"><Logo /></Link>
        <nav className="flex flex-wrap items-center gap-2" aria-label={t("nav")}>
          <LanguageSwitch locale={locale} label={t("language")} />
          {user && (
            <span className="hidden items-center gap-2 sm:flex">
              <span aria-hidden className="grid size-9 place-items-center rounded-full bg-mint font-bold text-teal-deep">
                {name.charAt(0).toUpperCase()}
              </span>
              <span className="text-sm font-semibold">{name}</span>
            </span>
          )}
          {user ? (
            <form action="/auth/sign-out" method="post">
              <button type="submit" className="btn btn-outline">{t("signOut")}</button>
            </form>
          ) : (
            <Link href="/sign-in" className="btn btn-primary">{t("signIn")}</Link>
          )}
        </nav>
      </div>
    </header>
  );
}
