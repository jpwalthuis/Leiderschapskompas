/**
 * Translation layer (hard rule 19). All UI text comes from a message file per language.
 * English is the default; Dutch is used when the browser prefers Dutch.
 */
import en from "./messages/en.json";
import nl from "./messages/nl.json";

export const MESSAGES = { en, nl } as const;
export type Language = keyof typeof MESSAGES;
export const LANGUAGES = Object.keys(MESSAGES) as Language[];
export const DEFAULT_LANGUAGE: Language = "en";

/** Text direction per language. */
export const DIRECTION: Record<Language, "ltr" | "rtl"> = { en: "ltr", nl: "ltr" };

export function isLanguage(value: unknown): value is Language {
  return typeof value === "string" && (LANGUAGES as string[]).includes(value);
}

/** Translate a key, filling {placeholders} from `values`. Throws on a missing key, so gaps surface in tests. */
export function t(key: string, values: Record<string, string | number> = {}, language: Language = DEFAULT_LANGUAGE): string {
  const text = key
    .split(".")
    .reduce<unknown>((node, part) => (node && typeof node === "object" ? (node as Record<string, unknown>)[part] : undefined), MESSAGES[language]);
  if (typeof text !== "string") throw new Error(`Missing translation: ${language}:${key}`);
  return text.replace(/\{(\w+)\}/g, (_, name: string) => String(values[name] ?? `{${name}}`));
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
