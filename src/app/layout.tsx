import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { DIRECTION, detectLanguage, t } from "@/i18n";
import { LanguageProvider } from "@/i18n/context";
import "@fontsource/cardo/400.css";
import "@fontsource/cardo/700.css";
import "./globals.css";

/** The page language follows the browser: Dutch if the browser prefers Dutch, otherwise English (hard rule 19). */
async function requestLanguage() {
  return detectLanguage((await headers()).get("accept-language"));
}

export async function generateMetadata(): Promise<Metadata> {
  const language = await requestLanguage();
  return { title: t("app.name", {}, language), description: t("app.description", {}, language) };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F2F2F2" },
    { media: "(prefers-color-scheme: dark)", color: "#1B1917" },
  ],
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const language = await requestLanguage();
  return (
    <html lang={language} dir={DIRECTION[language]}>
      <body>
        <LanguageProvider language={language}>{children}</LanguageProvider>
      </body>
    </html>
  );
}
