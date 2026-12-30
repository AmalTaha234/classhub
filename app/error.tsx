"use client";
// Shown when a page fails to load (for example the database is unreachable).
import { useTranslations } from "next-intl";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  const t = useTranslations("errorPage");
  return (
    <div className="py-16 text-center">
      <h1 className="text-3xl font-extrabold">{t("title")}</h1>
      <p className="mt-2 text-slate">{t("body")}</p>
      <button type="button" onClick={reset} className="btn btn-primary mt-6">{t("retry")}</button>
    </div>
  );
}
