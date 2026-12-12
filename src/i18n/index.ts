/**
 * Translation layer (hard rule 19). All UI text comes from a message file per language.
 * English is the default. Arabic or Dutch is used when the browser prefers it, and the viewer can switch on the first screen.
 * The Arabic texts come from content/translations/ar.json (scripts/i18n/import.mjs).
 */
import en from "./messages/en.json";
import nl from "./messages/nl.json";
import ar from "./messages/ar.json";

export const MESSAGES = { en, ar, nl } as const;
export type Language = keyof typeof MESSAGES;
export const LANGUAGES = Object.keys(MESSAGES) as Language[];
export const DEFAULT_LANGUAGE: Language = "en";

/** Text direction per language. */
export const DIRECTION: Record<Language, "ltr" | "rtl"> = { en: "ltr", ar: "rtl", nl: "ltr" };

/** The name of each language in that language, for the language switch. */
export const LANGUAGE_NAMES: Record<Language, string> = { en: "English", ar: "العربية", nl: "Nederlands" };

export function isLanguage(value: unknown): value is Language {
  return typeof value === "string" && (LANGUAGES as string[]).includes(value);
}

/**
 * Translate a key, filling {placeholders} from `values`. Throws on a missing key, so gaps surface in tests.
 *
 * A text can also pick a word by the size of a number, for languages where the noun changes with the count:
 * `[seconds: few=ثوانٍ | other=ثانية]` gives the `few` word when `seconds` is 3 to 10 in Arabic. The categories are
 * those of the language (zero, one, two, few, many, other); `other` is the fallback and must be present.
 */
export function t(key: string, values: Record<string, string | number> = {}, language: Language = DEFAULT_LANGUAGE): string {
  const text = key
    .split(".")
    .reduce<unknown>((node, part) => (node && typeof node === "object" ? (node as Record<string, unknown>)[part] : undefined), MESSAGES[language]);
  if (typeof text !== "string") throw new Error(`Missing translation: ${language}:${key}`);
  const rules = new Intl.PluralRules(language);
  return text
    .replace(/\[(\w+):([^\]]+)\]/g, (_, name: string, forms: string) => {
      const options = Object.fromEntries(forms.split("|").map((f) => f.split("=").map((x) => x.trim()) as [string, string]));
      return options[rules.select(Number(values[name]))] ?? options.other ?? "";
    })
    .replace(/\{(\w+)\}/g, (_, name: string) => String(values[name] ?? `{${name}}`));
}

/**
 * Pick the language from the browser's preferences, in order of preference: the first preferred language we support wins,
 * otherwise English. Accepts an Accept-Language header ("nl-NL,nl;q=0.9,en;q=0.8") or a list like navigator.languages.
 */
export function detectLanguage(preferences: string | readonly string[] | null | undefined): Language {
  const list =
    typeof preferences === "string"
      ? preferences
          .split(",")
          .map((part, index) => {
            const [tag, ...params] = part.trim().split(";");
            const q = params.map((p) => p.trim()).find((p) => p.startsWith("q="));
            return { tag: tag.trim(), q: q ? Number(q.slice(2)) : 1, index };
          })
          .filter((x) => x.tag && x.tag !== "*" && Number.isFinite(x.q) && x.q > 0)
          .sort((a, b) => b.q - a.q || a.index - b.index)
          .map((x) => x.tag)
      : [...(preferences ?? [])];
  for (const tag of list) {
    const primary = tag.toLowerCase().split("-")[0];
    if (isLanguage(primary)) return primary;
  }
  return DEFAULT_LANGUAGE;
}
