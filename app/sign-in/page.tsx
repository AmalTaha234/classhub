// Sign-in page. Accounts are created by a centre (no public sign-up in the MVP).
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { getCurrentUser } from "@/lib/auth";
import { DEMO_ACCOUNTS, DEMO_PASSWORD, demoEnabled } from "@/lib/demo";
import { safeNext } from "@/lib/safe-next";
import { BookIcon, SparkIcon, TaskIcon } from "@/components/icons";
import { SignInForm } from "./sign-in-form";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("signIn"))("title") };
}

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next) ?? "/";
  if (await getCurrentUser()) redirect(next);
  const t = await getTranslations("signIn");
  return (
    <div className="mx-auto grid max-w-5xl items-start gap-8 lg:grid-cols-2">
      <section className="banner hidden rounded-3xl p-10 lg:block">
        <div className="relative z-10">
          <h2 className="text-3xl font-extrabold leading-tight">{t("sideTitle")}</h2>
          <p className="mt-3 text-lg text-white/85">{t("sideBody")}</p>
          <ul aria-hidden className="mt-10 space-y-3">
            {[BookIcon, TaskIcon, SparkIcon].map((Icon, i) => (
              <li key={i} className="flex items-center gap-3 rounded-2xl bg-white/10 p-3 ring-1 ring-white/15">
                <span className="grid size-10 place-items-center rounded-xl bg-white/15"><Icon /></span>
                <span className="h-2.5 rounded-full bg-white/30" style={{ width: `${60 - i * 12}%` }} />
              </li>
            ))}
          </ul>
        </div>
      </section>
      <div className="w-full">
        <h1 className="text-3xl font-extrabold">{t("title")}</h1>
        <p className="mt-2 text-slate">{t("intro")}</p>
        {/* The demo password reaches the browser only when demo mode is on (never in production). */}
        <SignInForm next={next} demo={demoEnabled() ? { accounts: DEMO_ACCOUNTS, password: DEMO_PASSWORD } : null} />
      </div>
    </div>
  );
}
