// Root layout: language and direction, the header, and translations.
// <html dir="rtl"> flips the layout for Arabic; components use logical
// properties (ms-/me-/ps-/pe-/start-/end-) so they mirror automatically.
import type { Metadata } from "next";
import { IBM_Plex_Sans_Arabic, Inter } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import { Header } from "@/components/header";
import "./globals.css";

// Inter for English, IBM Plex Sans Arabic for Arabic. next/font serves them from our own site.
const inter = Inter({ variable: "--font-inter", subsets: ["latin"], display: "swap" });
const plexArabic = IBM_Plex_Sans_Arabic({ variable: "--font-plex-arabic", subsets: ["arabic"], weight: ["400", "500", "600", "700"], display: "swap" });

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  return { title: { default: t("default"), template: "%s · ClassHub" }, description: t("description") };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  return (
    <html lang={locale} dir={locale === "ar" ? "rtl" : "ltr"} className={`${inter.variable} ${plexArabic.variable}`}>
      <body className="min-h-dvh">
        <NextIntlClientProvider>
          <Header />
          <main id="main" className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">{children}</main>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
