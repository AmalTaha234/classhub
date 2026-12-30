"use client";
// Email and password sign-in with Supabase Auth, in the browser.
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Notice } from "@/components/states";
import { createClient } from "@/lib/supabase/client";

type Demo = { accounts: { email: string; label: string }[]; password: string } | null;

export function SignInForm({ next, demo }: { next: string; demo: Demo }) {
  const t = useTranslations("signIn");
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function signIn(email: string, password: string) {
    setPending(true);
    setError(null);
    const { error: authError } = await createClient().auth.signInWithPassword({ email, password });
    setPending(false);
    if (authError) return setError(t("failed"));
    router.replace(next);
    router.refresh();
  }

  return (
    <div className="mt-6 space-y-6">
      <form
        className="card space-y-4 p-6"
        onSubmit={(e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          signIn(String(form.get("email")), String(form.get("password")));
        }}
      >
        {error && <Notice tone="error">{error}</Notice>}
        <div>
          <label className="label" htmlFor="email">{t("email")}</label>
          <input id="email" name="email" type="email" autoComplete="username" required className="field" />
        </div>
        <div>
          <label className="label" htmlFor="password">{t("password")}</label>
          <input id="password" name="password" type="password" autoComplete="current-password" required className="field" />
        </div>
        <button type="submit" className="btn btn-primary w-full" disabled={pending}>
          {pending ? t("signingIn") : t("submit")}
        </button>
      </form>

      {demo && demo.accounts.length > 0 && (
        <section className="card p-6" aria-labelledby="demo-title">
          <h2 id="demo-title" className="font-bold">{t("demoTitle")}</h2>
          <p className="mt-1 text-sm text-slate">{t("demoIntro")}</p>
          <ul className="mt-3 grid gap-2">
            {demo.accounts.map((a) => (
              <li key={a.email}>
                <button type="button" className="btn btn-outline w-full justify-start gap-3 hover:border-teal hover:bg-teal-soft" lang="en" disabled={pending}
                  onClick={() => signIn(a.email, demo.password)}>
                  <span aria-hidden className="grid size-7 place-items-center rounded-full bg-mint text-xs font-bold text-teal-deep">{a.label.charAt(0)}</span>
                  {a.label}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
