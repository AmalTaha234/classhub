import Link from "next/link";
import { getTranslations } from "next-intl/server";

export default async function NotFound() {
  const t = await getTranslations("notFound");
  return (
    <div className="py-16 text-center">
      <h1 className="text-3xl font-extrabold">{t("title")}</h1>
      <p className="mt-2 text-slate">{t("body")}</p>
      <Link href="/" className="btn btn-primary mt-6">{t("home")}</Link>
    </div>
  );
}
