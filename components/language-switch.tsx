"use client";
// "العربية" / "English" button. Saves the choice in a cookie, then re-renders
// the page on the server in the new language (and direction).
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { setLocale } from "@/app/actions/preferences";

export function LanguageSwitch({ locale, label }: { locale: string; label: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const next = locale === "ar" ? "en" : "ar";
  return (
    <button
      type="button"
      lang={next}
      disabled={pending}
      onClick={() => startTransition(async () => { await setLocale(next); router.refresh(); })}
      className="btn btn-ghost"
    >
      {label}
    </button>
  );
}
