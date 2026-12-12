import { describe, expect, it } from "vitest";
import register from "../content/item-register.json";
import { isMeasurable, validateItemRegister, type Item, type ItemRegister } from "@/content/itemRegister";

const real = register as unknown as ItemRegister;

/** Copy of the register with one changed item, for negative tests. */
function withItem(change: (item: Item) => void, index = 0): ItemRegister {
  const copy = structuredClone(real);
  change(copy.items[index]);
  return copy;
}
const rules = (r: ItemRegister) => validateItemRegister(r).map((e) => e.rule);
const likert = () => real.items.findIndex((i) => i.format === "likert");

describe("item register in content/", () => {
  it("meets every rule", () => {
    expect(validateItemRegister(real)).toEqual([]);
  });

  it("has items in all five phases", () => {
    expect(new Set(real.items.map((i) => i.phase))).toEqual(new Set([1, 2, 3, 4, 5]));
  });

  it("gives the image choice 5 seconds (owner's choice)", () => {
    real.items.filter((i) => i.format === "image_choice").forEach((i) => expect(i.time_limit_s).toBe(5));
  });

  it("marks the reflex measurement as an experimental method (rule 5)", () => {
    const reflex = real.items.filter((i) => i.format === "image_choice");
    expect(reflex.length).toBeGreaterThan(0);
    reflex.forEach((i) => expect(i.evidence.method).toBe("experimental"));
  });

  it("archetypes only appear in non-measurable items (rule 3)", () => {
    const archetype = real.items.filter((i) => /archetyp/i.test(`${i.construct} ${i.framework}`));
    expect(archetype.length).toBeGreaterThan(0);
    archetype.forEach((i) => {
      expect(isMeasurable(i)).toBe(false);
      expect(i.format).toBe("card_sort");
    });
  });

  it("vignettes have pressure levels 1 to 4 in order", () => {
    expect(real.items.filter((i) => i.format === "vignette").map((i) => i.pressure_level)).toEqual([1, 2, 3, 4]);
  });
});

describe("rule 1: required rationale", () => {
  it.each([
    ["construct", (i: Item) => { i.construct = ""; }],
    ["framework", (i: Item) => { i.framework = " "; }],
    ["empty sources", (i: Item) => { i.sources = []; }],
    ["unknown source", (i: Item) => { i.sources = ["does-not-exist"]; }],
    ["evidence construct", (i: Item) => { delete (i.evidence as Partial<Item["evidence"]>).construct; }],
    ["invalid evidence method", (i: Item) => { (i.evidence as unknown as Record<string, string>).method = "proven"; }],
    ["evidence item", (i: Item) => { delete (i.evidence as Partial<Item["evidence"]>).item; }],
  ])("fails without %s", (_name, change) => {
    expect(rules(withItem(change))).toContain("1");
  });
});

describe("rule 8: no names of existing instruments", () => {
  it.each(["TKI", "Thomas-Kilmann", "thomas kilmann", "PMAI", "MBTI", "Myers-Briggs", "DUTCH"])(
    "fails when a participant text names %s",
    (term) => {
      expect(rules(withItem((i) => { i.text = { ...i.text!, en: `According to the ${term} I do this.` }; }, likert()))).toContain("8");
      expect(rules(withItem((i) => { i.text = { ...i.text!, nl: `Volgens de ${term} doe ik dit.` }; }, likert()))).toContain("8");
    },
  );

  it("leaves the English word Dutch as a language alone", () => {
    expect(rules(withItem((i) => { i.text = { ...i.text!, en: "I enjoy working with my Dutch colleagues." }; }, likert()))).not.toContain("8");
  });
});

describe("rule 19: every participant text in every language", () => {
  it.each([
    ["English statement", (i: Item) => { i.text = { ...i.text!, en: "" }; }, likert],
    ["Dutch statement", (i: Item) => { delete (i.text as Partial<Item["text"]> & object).nl; }, likert],
    ["English vignette option", (i: Item) => { i.options!.forc = { ...i.options!.forc, en: " " }; }, () => real.items.findIndex((x) => x.format === "vignette")],
    ["English card name", (i: Item) => { i.cards![0].name = { ...i.cards![0].name, en: "" }; }, () => real.items.findIndex((x) => x.format === "card_sort")],
    ["Dutch dilemma option", (i: Item) => { i.option_b!.text = { ...i.option_b!.text, nl: "" }; }, () => real.items.findIndex((x) => x.format === "dilemma")],
  ])("fails when the %s is missing", (_name, change, index) => {
    expect(rules(withItem(change, index()))).toContain("19");
  });
});

describe("rule 9: versions", () => {
  it("fails on a duplicate combination of id and version", () => {
    const copy = structuredClone(real);
    copy.items.push(structuredClone(copy.items[0]));
    expect(rules(copy)).toContain("9");
  });

  it("allows a new version of the same item", () => {
    const copy = structuredClone(real);
    const next = structuredClone(copy.items[0]);
    next.version = copy.items[0].version + 1;
    copy.items.push(next);
    expect(validateItemRegister(copy)).toEqual([]);
  });

  it("fails on a missing or invalid version", () => {
    expect(rules(withItem((i) => { i.version = 0; }))).toContain("9");
  });
});

describe("rule 2: only supported constructs are measurable", () => {
  it("rejects an item with an experimental construct", () => {
    const item = structuredClone(real.items[0]);
    item.evidence.construct = "experimental";
    expect(isMeasurable(item)).toBe(false);
  });

  it("all current items outside the card exercise have a measurable construct", () => {
    real.items.filter((i) => i.format !== "card_sort").forEach((i) => expect(isMeasurable(i)).toBe(true));
  });

  it("the card exercise is never measurable", () => {
    real.items.filter((i) => i.format === "card_sort").forEach((i) => expect(isMeasurable(i)).toBe(false));
  });
});

describe("card sort", () => {
  const k = () => real.items.findIndex((i) => i.format === "card_sort");

  it("has eight cards with unique id, name, image and two qualities", () => {
    const cards = real.items[k()].cards!;
    expect(cards).toHaveLength(8);
    expect(new Set(cards.map((c) => c.id)).size).toBe(8);
    expect(new Set(cards.map((c) => c.image)).size).toBe(8);
    cards.forEach((c) => {
      expect(c.name.en && c.inner.en && c.outer.en && c.name.nl).toBeTruthy();
      expect(["agentic", "communal", "integrated"]).toContain(c.pool);
    });
  });

  it("fails when the construct is given as strong or moderate (rules 2 and 3)", () => {
    expect(rules(withItem((i) => { i.evidence.construct = "moderate"; }, k()))).toContain("3");
  });

  it("fails with too few cards", () => {
    expect(rules(withItem((i) => { i.cards = i.cards!.slice(0, 3); }, k()))).toContain("format");
  });

  it("fails with duplicate card ids", () => {
    expect(rules(withItem((i) => { i.cards![1].id = i.cards![0].id; }, k()))).toContain("format");
  });

  it("fails when a card names a brand (rule 8)", () => {
    expect(rules(withItem((i) => { i.cards![0].outer = { ...i.cards![0].outer, en: "MBTI type" }; }, k()))).toContain("8");
  });

  it("has no time limit", () => {
    const i = real.items[k()];
    expect(i.time_limit_s).toBeUndefined();
    expect(i.timing).toBeUndefined();
  });
});

describe("rule 9: a changed text is a new version and the earlier text is kept", () => {
  const reg = register as unknown as ItemRegister;
  const history = reg.history ?? [];

  it("every change points at an existing item, at a version above 1 and not above the current one", () => {
    expect(history.length).toBeGreaterThan(0);
    for (const h of history) {
      const item = reg.items.find((i) => i.id === h.id);
      expect(item, h.id).toBeTruthy();
      expect(h.version, h.id).toBeGreaterThan(1);
      expect(h.version, h.id).toBeLessThanOrEqual(item!.version);
      expect(h.previous.length, h.id).toBeGreaterThan(0);
      expect(h.reason.length, h.id).toBeGreaterThan(0);
    }
  });

  it("the earlier text is no longer the current text", () => {
    const current = JSON.stringify(reg.items);
    for (const h of history) expect(current.includes(JSON.stringify(h.previous)), h.id).toBe(false);
  });
});

describe("card exercise: heritage roles for Saudi Arabia", () => {
  const cards = (register as unknown as ItemRegister).items.find((i) => i.format === "card_sort")!.cards!;

  it("has eight cards, with agentic, communal and integrated roles", () => {
    expect(cards).toHaveLength(8);
    const count = (pool: string) => cards.filter((c) => c.pool === pool).length;
    expect([count("agentic"), count("communal"), count("integrated")]).toEqual([4, 2, 2]);
  });

  it("rule 13: no card is religious, so a choice cannot be read as a statement of belief", () => {
    const text = JSON.stringify(cards).toLowerCase();
    for (const word of ["islam", "muslim", "relig", "faith", "prayer", "mosque", "imam", "sheikh", "quran", "prophet", "geloof", "gebed", "moskee"]) {
      expect(text, word).not.toContain(word);
    }
  });
});
