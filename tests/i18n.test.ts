import { describe, expect, it } from "vitest";
import register from "../content/item-register.json";
import en from "@/i18n/messages/en.json";
import nl from "@/i18n/messages/nl.json";
import { DEFAULT_LANGUAGE, LANGUAGES, detectLanguage, t } from "@/i18n";
import { forbiddenTerm } from "@/content/itemRegister";

/** All strings in a message file, by dotted key. */
function flatten(x: unknown, prefix = ""): Record<string, string> {
  if (typeof x === "string") return { [prefix]: x };
  return Object.entries(x as Record<string, unknown>).reduce(
    (acc, [k, v]) => ({ ...acc, ...flatten(v, prefix ? `${prefix}.${k}` : k) }),
    {} as Record<string, string>,
  );
}
const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe("translation layer", () => {
  it("English is the default language", () => {
    expect(DEFAULT_LANGUAGE).toBe("en");
    expect(t("app.owner")).toBe("xlrAID");
  });

  it("returns the text in the requested language", () => {
    expect(t("start.itemsLoaded", { count: 39 }, "en")).toMatch(/^39 questions/);
    expect(t("start.itemsLoaded", { count: 39 }, "nl")).toMatch(/^39 vragen/);
  });

  it("fails loudly on a missing key", () => {
    expect(() => t("does.not.exist")).toThrow(/Missing translation/);
  });
});

describe("rule 19: every key in both languages", () => {
  const flat = { en: flatten(en), nl: flatten(nl) };

  it("English and Dutch have exactly the same keys", () => {
    expect(Object.keys(flat.en).sort()).toEqual(Object.keys(flat.nl).sort());
  });

  it("every translation has the same placeholders as the other language", () => {
    for (const key of Object.keys(flat.nl)) expect(placeholders(flat.en[key] ?? ""), key).toEqual(placeholders(flat.nl[key]));
  });

  it("no translation is empty unless it is empty in both languages", () => {
    for (const key of Object.keys(flat.nl)) expect(flat.en[key] === "", key).toBe(flat.nl[key] === "");
  });

  it("the item register declares the same languages as the app", () => {
    expect([...register.languages].sort()).toEqual([...LANGUAGES].sort());
  });
});

describe("the language follows the browser", () => {
  it.each([
    ["nl-NL,nl;q=0.9,en-US;q=0.8,en;q=0.7", "nl"],
    ["en-GB,en;q=0.9", "en"],
    ["nl", "nl"],
    ["NL-be", "nl"],
    ["de-DE,de;q=0.9,nl;q=0.8,en;q=0.5", "nl"],
    ["de-DE,de;q=0.9", "en"],
    ["ar-SA,ar;q=0.9,en;q=0.8", "en"],
    ["en;q=0.5,nl;q=0.9", "nl"],
    ["nl;q=0", "en"],
    ["*", "en"],
    ["", "en"],
  ])("Accept-Language %j → %s", (header, expected) => {
    expect(detectLanguage(header)).toBe(expected);
  });

  it("also takes a list like navigator.languages", () => {
    expect(detectLanguage(["nl-NL", "en-US"])).toBe("nl");
    expect(detectLanguage(["fr-FR", "en-US", "nl"])).toBe("en");
    expect(detectLanguage([])).toBe("en");
    expect(detectLanguage(null)).toBe("en");
  });
});

describe("texts follow the item register", () => {
  it("names the reflex time limit from the register, in both languages", () => {
    const s = register.items.find((i) => i.format === "image_choice")!.time_limit_s!;
    expect(t("session.welcome.phase1", { seconds: s }, "en")).toContain(`${s} seconds`);
    expect(t("session.intro.1.text", { seconds: s }, "en")).toContain(`${s} seconds`);
    expect(t("session.welcome.phase1", { seconds: s }, "nl")).toContain(`${s} seconden`);
    expect(t("session.intro.1.text", { seconds: s }, "nl")).toContain(`${s} seconden`);
  });
});

describe("rule 8 in every text, in every language", () => {
  it.each([["en", en], ["nl", nl]])("no %s translation names an existing instrument", (_l, messages) => {
    expect(Object.values(flatten(messages)).map(forbiddenTerm).filter(Boolean)).toEqual([]);
  });
});
