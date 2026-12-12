import { expect, type Page } from "@playwright/test";
import { t, type Language } from "../src/i18n";

/** Browser locales the app is tested in: English (default), Arabic and Dutch (hard rule 19). */
export const LOCALES: { locale: string; language: Language }[] = [
  { locale: "en-US", language: "en" },
  { locale: "ar-SA", language: "ar" },
  { locale: "nl-NL", language: "nl" },
];

/** Translator bound to one language, plus a helper for the fixed start of a text with placeholders. */
export function messages(language: Language) {
  const m = (key: string, values: Record<string, string | number> = {}) => t(key, values, language);
  /** The text up to the first placeholder that was not filled in. */
  const prefix = (key: string, values: Record<string, string | number> = {}) => m(key, values).split("{")[0];
  return { m, prefix };
}

/** The page must never scroll horizontally (hard rule 18). */
export async function noHorizontalScroll(page: Page) {
  const wide = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  expect(wide, "page scrolls horizontally").toBe(false);
}

export const STORAGE_PREFIX = "lk.session.";
