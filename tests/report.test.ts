import { describe, expect, it } from "vitest";
import register from "../content/item-register.json";
import type { ItemRegister } from "@/content/itemRegister";
import { score, type ScoreProfile } from "@/scoring";
import { LANGUAGES, t as translate } from "@/i18n";
import { sampleSession } from "@/sample";
import {
  BAND_HIGH,
  BAND_LOW,
  band,
  makeReport,
  REFLEX_DEVIATION,
  translateText,
  type Block,
  type Report,
  type Section,
  type Text,
} from "@/report";

const reg = register as unknown as ItemRegister;
type Opts = Parameters<typeof sampleSession>[1];
const profile = (opts: Opts = {}) => score(sampleSession(reg, opts), reg);
const report = (opts: Opts = {}) => makeReport(profile(opts), reg);

/** All texts in a list of sections, including in tables, lists, notices and nested values. */
function texts(sections: Section[]): Text[] {
  const out: Text[] = [];
  const isText = (x: unknown): x is Text => !!x && typeof x === "object" && "key" in (x as object);
  const walk = (x: unknown) => {
    if (isText(x)) out.push(x);
    if (Array.isArray(x)) x.forEach(walk);
    else if (x && typeof x === "object") Object.values(x).forEach(walk);
  };
  walk(sections);
  return out;
}
const keys = (s: Section[]) => texts(s).map((t) => t.key);
const section = (r: Report, side: "participant" | "coach", id: string) => r[side].find((s) => s.id === id)!;
const blocks = <K extends Block["kind"]>(s: Section, kind: K) => s.blocks.filter((b): b is Extract<Block, { kind: K }> => b.kind === kind);
const everything = (r: Report) => [...r.participant, ...r.coach];
const en = (x: Text) => translateText(x, "en");
const nl = (x: Text) => translateText(x, "nl");

describe("bands", () => {
  it.each([
    [0, "low"], [BAND_LOW - 1, "low"], [BAND_LOW, "middle"], [BAND_HIGH, "middle"], [BAND_HIGH + 1, "high"], [100, "high"], [null, null],
  ])("%s → %s", (v, b) => {
    expect(band(v as number | null)).toBe(b);
  });
});

describe("structure", () => {
  const r = report();

  it("contains the agreed participant sections, in a fixed order", () => {
    expect(r.participant.map((s) => s.id)).toEqual([
      "summary", "orientation", "energy", "thinking", "drivers", "conflict", "judgment", "archetypes", "doesNotSay",
    ]);
  });

  it("contains for the coach key figures, quality, debrief questions and evidence levels as well", () => {
    expect(r.coach.map((s) => s.id)).toEqual([
      "readingGuide", "keyFigures", "quality", "debriefQuestions", "needs", "compass", "pressure", "values", "judgment", "cards", "evidence", "rules", "provenance",
    ]);
  });

  it.each(LANGUAGES)("every text exists in the %s message file (rule 19)", (language) => {
    for (const t of texts(everything(r))) expect(() => translateText(t, language), t.key).not.toThrow();
  });

  it.each(LANGUAGES)("also without time limits and without cards (%s)", (language) => {
    const z = report({ timeLimits: false, withoutCards: true });
    for (const t of texts(everything(z))) expect(() => translateText(t, language), t.key).not.toThrow();
  });

  it("records scoring version and itemset (rule 10)", () => {
    const p = profile();
    expect(r.meta).toMatchObject({ scoringVersion: p.scoringVersion, itemsetVersion: p.itemsetVersion, timeLimits: true });
  });

  it("the report content does not depend on the session language", () => {
    expect(report({ language: "nl" }).participant).toEqual(report({ language: "en" }).participant);
  });
});

describe("rule 6: scores are positions on the response scale", () => {
  it("every component with a scale view notes that 0 to 100 is the position on the response scale", () => {
    const scaleBlocks = ["bars", "position", "axis", "balance", "compass", "keyFigures", "table"] as const;
    for (const s of everything(report())) {
      const hasScores = s.kind === "measurement" && s.blocks.some((b) => (scaleBlocks as readonly string[]).includes(b.kind));
      const hasChart = s.blocks.some((b) => ["bars", "position", "axis", "balance", "compass"].includes(b.kind));
      if (hasChart || (hasScores && s.id !== "pressure" && s.id !== "values")) expect(keys([s]), s.id).toContain("report.scaleNote");
    }
  });

  it("all values in the compass, position, axis and balance lie between 0 and 100", () => {
    const within = (v: number | null) => v === null || (v >= 0 && v <= 100);
    for (const s of everything(report())) for (const b of s.blocks) {
      if (b.kind === "compass") b.parts.forEach((d) => expect(within(d.value)).toBe(true));
      if (b.kind === "position") expect(within(b.agency) && within(b.communion)).toBe(true);
      if (b.kind === "axis") expect(within(b.value)).toBe(true);
      if (b.kind === "balance") b.rows.forEach((r) => expect(within(r.satisfied) && within(r.frustrated)).toBe(true));
    }
  });

  it("names no percentiles or norm scores as an outcome, in either language", () => {
    const all = texts(everything(report()));
    const english = all.map(en).join(" ");
    const dutch = all.map(nl).join(" ");
    expect(english).not.toMatch(/percentile|above average|compared (?:with|to) (?:others|colleagues)/i);
    expect(dutch).not.toMatch(/percentiel/i);
    expect(dutch).not.toMatch(/\bboven(?:gemiddeld)?\s+(?:het\s+)?gemiddelde\b|vergeleken met (?:andere|collega)/i);
  });

  it("all bar values lie between 0 and 100", () => {
    for (const s of everything(report())) for (const b of blocks(s, "bars")) for (const x of b.bars) {
      if (x.value !== null) expect(x.value).toBeGreaterThanOrEqual(0);
      if (x.value !== null) expect(x.value).toBeLessThanOrEqual(100);
    }
  });
});

describe("rule 4: agency and communion independent of gender", () => {
  it("explains in both languages that it has nothing to do with gender", () => {
    expect(keys([section(report(), "participant", "orientation")])).toContain("report.orientation.note");
    expect(translate("report.orientation.note", {}, "en")).toMatch(/gender/);
    expect(translate("report.orientation.note", {}, "nl")).toMatch(/geslacht/);
  });
});

describe("rule 5: reflex only next to the self-image", () => {
  it("shows the reflex indication in the same block as agency, marked experimental", () => {
    const s = section(report(), "participant", "orientation");
    const b = blocks(s, "bars").find((x) => x.bars.some((y) => y.series === "reflex"))!;
    expect(b.bars.some((y) => y.series === "selfImage" && y.label.key === "report.label.agency")).toBe(true);
    expect(b.bars.find((y) => y.series === "reflex")!.experimental).toBe(true);
  });

  it("shows the reflex only in the same block as the self-rated agency", () => {
    let found = 0;
    for (const s of everything(report())) for (const b of blocks(s, "bars")) {
      if (!b.bars.some((y) => y.series === "reflex")) continue;
      found++;
      expect(b.bars.some((y) => y.series === "selfImage" && y.label.key === "report.label.agency"), s.id).toBe(true);
    }
    expect(found).toBeGreaterThan(0);
  });

  it("without time limits: no reflex bar and no pressure choices, but the not-available notice", () => {
    const r = report({ timeLimits: false });
    const o = section(r, "participant", "orientation");
    expect(blocks(o, "bars").flatMap((b) => b.bars).some((y) => y.series === "reflex")).toBe(false);
    expect(keys([o])).toContain("report.reflex.notAvailable");
    expect(keys([section(r, "participant", "conflict")])).toContain("report.pressure.notAvailable");
    expect(blocks(section(r, "coach", "pressure"), "table")).toHaveLength(0);
    expect(keys([section(r, "coach", "pressure")])).toContain("report.pressure.notAvailable");
    expect(keys(r.participant)).toContain("report.doesNotSay.noTime");
  });

  it("with too few valid reflex choices: no bar but insufficient data", () => {
    const r = report({ override: { R1: null, R2: null, R3: null } });
    const o = section(r, "participant", "orientation");
    expect(blocks(o, "bars").flatMap((b) => b.bars).some((y) => y.series === "reflex")).toBe(false);
    expect(keys([o])).toContain("report.reflex.insufficient");
  });

  it.each([
    [{ R2: "agentic" }, "report.reflex.moreAgency"], // 100% agentic against self-image 75
    [{ R1: "communal", R3: "communal", R4: "communal" }, "report.reflex.moreCommunion"],
    [{}, "report.reflex.inLine"], // 80% against 75
  ])("compares reflex and self-image with a margin of 20 points: %j", (override, key) => {
    expect(REFLEX_DEVIATION).toBe(20);
    expect(keys([section(report({ override }), "participant", "orientation")])).toContain(key);
  });
});

describe("rule 7: values only as a rank order", () => {
  it("shows values as a rank order within the person, without bars", () => {
    const s = section(report(), "participant", "drivers");
    expect(blocks(s, "bars")).toHaveLength(0);
    const rank = blocks(s, "ranking")[0];
    expect(rank.items.map((i) => i.label.key)).toEqual([
      "report.value.OC.name", "report.value.SE.name", "report.value.ST.name", "report.value.CO.name",
    ]);
    expect(rank.items.map((i) => i.place)).toEqual([1, 2, 3, 4]);
    expect(keys([s])).toContain("report.drivers.ipsative");
  });
});

describe("rule 3: archetypes as interpretation, not measurement", () => {
  it("the archetypes sit in a section marked as interpretation, without numbers or bars", () => {
    const s = section(report(), "participant", "archetypes");
    expect(s.kind).toBe("interpretation");
    expect(s.label?.key).toBe("report.interpretation");
    expect(blocks(s, "bars")).toHaveLength(0);
    expect(blocks(s, "keyFigures")).toHaveLength(0);
  });

  it("shows the participant's card choices in their own order", () => {
    const c = blocks(section(report(), "participant", "archetypes"), "cards")[0];
    expect(c.prefer.map((x) => x.id)).toEqual(["elder", "guide"]);
    expect(c.reject.map((x) => x.id)).toEqual(["host", "poet"]);
  });

  it("names the cards of that pool for the measured balance, in the reader's language", () => {
    const s = section(report(), "participant", "archetypes");
    const t = texts([s]).find((x) => x.key.startsWith("report.archetypes.balance."))!;
    expect(t.key).toBe("report.archetypes.balance.agentic");
    expect(en(t)).toContain("Falconer, Caravan leader, Desert guide and Pearl diver");
    expect(nl(t)).toContain("Valkenier, Karavaanleider, Woestijngids en Parelduiker");
  });

  it("without the card exercise: only the balance, and the notice that the exercise was not done", () => {
    const r = report({ withoutCards: true });
    expect(blocks(section(r, "participant", "archetypes"), "cards")).toHaveLength(0);
    expect(keys([section(r, "coach", "cards")])).toContain("report.cards.notDone");
  });

  it("the coach section on the cards is interpretation as well", () => {
    expect(section(report(), "coach", "cards").kind).toBe("interpretation");
  });
});

describe("evidence levels in the coach report", () => {
  const rows = () => blocks(section(report(), "coach", "evidence"), "evidence")[0].rows;
  const row = (id: string) => rows().find((r) => r.component.key === `report.component.${id}`)!;

  it("has one row per component", () => {
    expect(rows().map((r) => r.component.key.split(".").at(-1))).toEqual([
      "agency", "communion", "extraversion", "needs", "conflictAtRest", "ratio", "feeling", "intuition", "realism", "values", "careOnFailure",
      "trustInAutomation", "learningOrientation", "empowering", "reflex", "underPressure", "reflection", "aiCheck", "cards",
    ]);
  });

  it("takes the weakest level from the register per component", () => {
    expect(row("agency")).toMatchObject({ construct: "strong", method: "strong", item: "new", use: "measurement" });
    expect(row("reflex")).toMatchObject({ method: "experimental", use: "indication" });
    expect(row("values")).toMatchObject({ method: "moderate", use: "measurement" });
    expect(row("cards")).toMatchObject({ construct: "experimental", use: "interpretation" });
    expect(row("realism")).toMatchObject({ construct: "moderate", use: "measurement" });
    expect(row("intuition")).toMatchObject({ construct: "strong", use: "measurement" });
  });

  it("names the number of items per component", () => {
    expect(row("conflictAtRest").count).toBe(15);
    expect(row("cards").count).toBe(1);
  });
});

describe("quality of the session", () => {
  it("reports a time-out", () => {
    const m = blocks(section(report(), "coach", "quality"), "notice")[0];
    expect(m.tone).toBe("attention");
    expect(m.items.map((t) => t.key)).toContain("report.quality.timeOuts");
  });

  it("reports no deviations for a clean session", () => {
    const m = blocks(section(report({ override: { R6: "agentic" } }), "coach", "quality"), "notice")[0];
    expect(m.tone).toBe("ok");
    expect(m.items.map((t) => t.key)).toEqual(["report.quality.none"]);
  });

  it("reports a session without time limits", () => {
    const m = blocks(section(report({ timeLimits: false }), "coach", "quality"), "notice")[0];
    expect(m.items.map((t) => t.key)).toContain("report.quality.noTime");
  });

  it("reports straight-lining", () => {
    const allThree = Object.fromEntries(reg.items.filter((i) => i.format === "likert").map((i) => [i.id, "3"]));
    const m = blocks(section(report({ override: allThree }), "coach", "quality"), "notice")[0];
    expect(m.items.map((t) => t.key)).toContain("report.quality.straightLining");
  });
});

describe("debrief questions for the coach", () => {
  const questions = (opts: Opts = {}) => blocks(section(report(opts), "coach", "debriefQuestions"), "list")[0].items.map((t) => t.key);

  it("asks about a need with frustration above the threshold", () => {
    expect(questions()).toContain("report.question.frustration");
  });

  it("asks about a shift from rest to highest pressure", () => {
    // At rest: problem-solving. At highest pressure: forcing.
    expect(questions()).toContain("report.question.pressureShift");
  });

  it("asks about opposite answers on care on failure", () => {
    expect(questions()).toContain("report.question.careOpposed");
  });

  it("always follows up on the cards if they were chosen", () => {
    expect(questions()).toContain("report.question.cards");
    expect(questions({ withoutCards: true })).not.toContain("report.question.cards");
  });

  it("names the chosen cards in the reader's language", () => {
    const q = texts([section(report(), "coach", "debriefQuestions")]).find((x) => x.key === "report.question.cards")!;
    expect(en(q)).toContain("Elder");
    expect(nl(q)).toContain("Oudste");
  });

  it("asks about a large difference between reflex and self-image", () => {
    expect(questions({ override: { R1: "communal", R3: "communal", R4: "communal" } })).toContain("report.question.reflex");
    expect(questions()).not.toContain("report.question.reflex");
  });

  it("asks about a large difference between parts of the compass", () => {
    expect(questions()).toContain("report.question.compass"); // 75 against 25
  });

  it("asks about clashing values at the top and bottom", () => {
    expect(questions()).toContain("report.question.values"); // freedom at the top, security at the bottom
  });

  it("asks no pressure question without time limits", () => {
    expect(questions({ timeLimits: false })).not.toContain("report.question.pressureShift");
  });
});

describe("participant summary and interpretation", () => {
  const s = (opts: Opts = {}) => keys([section(report(opts), "participant", "summary")]);

  it("follows the measured balance and the energy profile", () => {
    expect(s()).toEqual(expect.arrayContaining(["report.summary.balance.agentic", "report.summary.energy.high", "report.summary.value"]));
  });

  it("names the energy source and the energy leak for the needs, in both languages", () => {
    const t = texts([section(report(), "participant", "energy")]);
    const source = t.find((x) => x.key === "report.energy.sources")!;
    const leak = t.find((x) => x.key === "report.energy.leaks")!;
    expect(en(source)).toMatch(/autonomy and competence/);
    expect(en(leak)).toMatch(/autonomy/);
    expect(nl(source)).toMatch(/autonomie en competentie/);
    expect(nl(leak)).toMatch(/autonomie/);
  });

  it("explains for thinking and perceiving that ratio and feeling are not opposites", () => {
    expect(keys([section(report(), "participant", "thinking")])).toContain("report.thinking.note");
  });

  it("states in 'what this report does not say' that there is no comparison with others", () => {
    expect(keys([section(report(), "participant", "doesNotSay")])).toEqual(
      expect.arrayContaining(["report.doesNotSay.verdict", "report.doesNotSay.noNorm", "report.doesNotSay.reflex", "report.doesNotSay.archetypes"]),
    );
  });

  it("gives no value when the scale is missing", () => {
    const empty = Object.fromEntries(reg.items.filter((i) => i.subscale === "extraversion").map((i) => [i.id, null]));
    const r = report({ override: empty });
    expect(blocks(section(r, "participant", "energy"), "axis")[0].value).toBeNull();
    expect(keys([section(r, "participant", "summary")])).not.toContain("report.summary.energy.high");
  });
});

describe("pure (rule 20)", () => {
  it("always gives the same report for the same profile", () => {
    const p: ScoreProfile = profile();
    expect(makeReport(p, reg)).toEqual(makeReport(structuredClone(p), reg));
  });
});

describe("compass: ratio, feeling, intuition and realism", () => {
  const compass = (opts: Opts = {}) => blocks(section(report(opts), "participant", "thinking"), "compass")[0];

  it("shows the four parts in a fixed order, clockwise from the top", () => {
    expect(compass().parts.map((d) => d.part)).toEqual(["ratio", "intuition", "feeling", "realism"]);
  });

  it("uses the scores from the scoring, unchanged", () => {
    const p = profile();
    const w = Object.fromEntries(compass().parts.map((d) => [d.part, d.value]));
    expect(w).toEqual({ ratio: p.measurements.thinking.ratio.value, feeling: p.measurements.thinking.feeling.value, intuition: p.measurements.perceiving.intuition.value, realism: p.measurements.perceiving.realism.value });
    expect(w).toEqual({ ratio: 75, feeling: 50, intuition: 75, realism: 25 });
  });

  it("names the strongest and weakest parts", () => {
    const s = keys([section(report(), "participant", "thinking")]);
    expect(s).toEqual(expect.arrayContaining(["report.meaning.compass.strong.ratio", "report.meaning.compass.strong.intuition", "report.meaning.compass.weak.realism"]));
  });

  it("calls a profile balanced when all parts lie close together", () => {
    const three = Object.fromEntries(reg.items.filter((i) => ["rational", "experiential", "intuition", "realism"].includes(i.subscale ?? "")).map((i) => [i.id, "3"]));
    const s = keys([section(report({ override: three }), "participant", "thinking")]);
    expect(s).toContain("report.meaning.compass.balanced");
    expect(s.some((x) => x.startsWith("report.meaning.compass.strong."))).toBe(false);
  });
});

describe("charts in the participant report", () => {
  const r = report();

  it("agency and communion as a position in a plane, with the balance margin", () => {
    const b = blocks(section(r, "participant", "orientation"), "position")[0];
    expect(b).toMatchObject({ agency: 75, communion: 50, margin: 12 });
  });

  it("extraversion as an axis between rest and contact", () => {
    expect(blocks(section(r, "participant", "energy"), "axis")[0]).toMatchObject({ value: 75, left: { key: "report.axis.rest" }, right: { key: "report.axis.contact" } });
  });

  it("basic needs as a balance of satisfied and frustrated", () => {
    const b = blocks(section(r, "participant", "energy"), "balance")[0];
    expect(b.rows.map((x) => [x.satisfied, x.frustrated])).toEqual([[75, 75], [75, 25], [50, 25]]);
  });

  it("rule 7: the value circle contains only places, no strength", () => {
    const b = blocks(section(r, "participant", "drivers"), "valueCircle")[0];
    expect(b.values.map((w) => w.code)).toEqual(["OC", "SE", "CO", "ST"]);
    expect(b.values.map((w) => w.place)).toEqual([1, 2, 4, 3]);
    for (const w of b.values) expect(Object.keys(w).sort()).toEqual(["code", "label", "place"]);
  });

  it("conflict under pressure as a course over four levels, with the options still available", () => {
    const b = blocks(section(r, "participant", "conflict"), "pressureCourse")[0];
    expect(b.columns.map((c) => [c.most, c.least, c.options.length])).toEqual([["prob", "avoid", 5], ["prob", "forc", 5], ["forc", "avoid", 4], ["forc", "yield", 3]]);
  });

  it("no pressure course without time limits", () => {
    expect(blocks(section(report({ timeLimits: false }), "participant", "conflict"), "pressureCourse")).toHaveLength(0);
  });

  it("the reflex is not in the position (rule 5)", () => {
    expect(Object.keys(blocks(section(r, "participant", "orientation"), "position")[0]).sort()).toEqual(["agency", "communion", "kind", "margin"]);
  });
});

describe("what this could mean", () => {
  it("every measurement for the participant has an interpretation in words with a question", () => {
    for (const s of report().participant.filter((x) => x.kind === "measurement")) {
      const b = blocks(s, "meaning");
      expect(b.length, s.id).toBe(1);
      expect(b[0].paragraphs.length, s.id).toBeGreaterThan(0);
      expect(b[0].question, s.id).toBeTruthy();
    }
  });

  it("the cards get an interpretation per chosen card", () => {
    const b = blocks(section(report(), "participant", "archetypes"), "meaning")[0];
    expect(b.paragraphs.map((x) => x.key)).toEqual([
      "report.meaning.card.elder.prefer", "report.meaning.card.guide.prefer",
      "report.meaning.card.host.reject", "report.meaning.card.poet.reject", "report.meaning.card.shadow",
    ]);
  });

  it("names clashing values when the top and bottom sit opposite each other", () => {
    expect(keys([section(report(), "participant", "drivers")])).toContain("report.meaning.values.opposites");
  });

  it.each(LANGUAGES)("every card has an interpretation for preference and rejection (%s)", (language) => {
    for (const c of reg.items.find((i) => i.format === "card_sort")!.cards!) {
      expect(() => translate(`report.meaning.card.${c.id}.prefer`, {}, language)).not.toThrow();
      expect(() => translate(`report.meaning.card.${c.id}.reject`, {}, language)).not.toThrow();
    }
  });
});

describe("explanation for the coach", () => {
  const r = report();

  it("starts with a reading guide", () => {
    expect(r.coach[0].id).toBe("readingGuide");
  });

  it.each(LANGUAGES)("every coach report component has an explanation (%s)", (language) => {
    for (const s of r.coach.slice(1)) {
      expect(s.explanation, s.id).toBeTruthy();
      expect(translateText(s.explanation!, language).length, s.id).toBeGreaterThan(150);
    }
  });
});

describe("charts in the coach report as well", () => {
  const charts = ["position", "axis", "balance", "compass", "valueCircle", "pressureCourse", "bars"];

  it("every component with scores starts with a chart, the table sits below it", () => {
    for (const id of ["keyFigures", "needs", "compass", "pressure", "values", "judgment"]) {
      const s = section(report(), "coach", id);
      const first = s.blocks.findIndex((b) => charts.includes(b.kind));
      expect(first, id).toBeGreaterThanOrEqual(0);
      const table = s.blocks.findIndex((b) => b.kind === "table" || b.kind === "keyFigures");
      if (table >= 0) expect(first, id).toBeLessThan(table);
    }
  });

  it("shows conflict at rest and under pressure together", () => {
    const s = section(report(), "coach", "pressure");
    expect(blocks(s, "bars")).toHaveLength(1);
    expect(blocks(s, "pressureCourse")).toHaveLength(1);
  });

  it("without time limits: conflict at rest, but no pressure course", () => {
    const s = section(report({ timeLimits: false }), "coach", "pressure");
    expect(blocks(s, "bars")).toHaveLength(1);
    expect(blocks(s, "pressureCourse")).toHaveLength(0);
  });
});

describe("judgment module in the reports", () => {
  const participant = (opts: Opts = {}) => section(report(opts), "participant", "judgment");
  const coach = (opts: Opts = {}) => section(report(opts), "coach", "judgment");
  const tasks = reg.items.filter((i) => i.format === "judgment");
  const skipAll = { skip: tasks.map((i) => i.id) };

  it("shows the three scales as bars, with the note that 0 to 100 is the position on the response scale (rule 6)", () => {
    const b = blocks(participant(), "bars")[0];
    expect(b.bars.map((x) => [x.label.key, x.value])).toEqual([
      ["report.label.trustInAutomation", 75], ["report.label.learningOrientation", 75], ["report.label.empowering", 25],
    ]);
    expect(keys([participant()])).toContain("report.scaleNote");
  });

  it("flags the tasks as experimental and few, and repeats that under what the report does not say", () => {
    expect(keys([participant()])).toContain("report.judgment.note");
    expect(keys([section(report(), "participant", "doesNotSay")])).toContain("report.doesNotSay.judgment");
  });

  it("gives the task outcome as counts, never as a scale score or bar", () => {
    const list = blocks(participant(), "list")[0].items;
    expect(list.map((x) => x.key)).toEqual([
      "report.judgment.reflection", "report.judgment.aiCheck", "report.judgment.accepted", "report.judgment.calibration.overconfident",
    ]);
    expect(en(list[0])).toBe("Problems to think through: 2 of 3 right.");
    expect(nl(list[1])).toBe("AI-samenvattingen controleren: 2 van de 4 goed.");
    expect(en(list[3])).toMatch(/86% sure.*57% of your answers/);
    expect(blocks(participant(), "bars").flatMap((b) => b.bars)).toHaveLength(3);
  });

  it("does not tell the participant which tasks were right", () => {
    const all = texts([participant()]).map(en).join(" ");
    for (const i of tasks) expect(all).not.toContain(i.id);
    expect(blocks(participant(), "table")).toHaveLength(0);
  });

  it("with too few answered tasks: no outcome and no calibration, but the scales stay", () => {
    const s = participant(skipAll);
    expect(keys([s])).toContain("report.judgment.insufficient");
    expect(keys([s]).some((k) => k.startsWith("report.judgment.calibration."))).toBe(false);
    expect(blocks(s, "bars")[0].bars).toHaveLength(3);
    expect(blocks(coach(skipAll), "keyFigures")[0].items.slice(3).map((x) => x.value)).toEqual([null, null, null, null, null, null]);
  });

  it("names accepted errors only when there were any", () => {
    const right = Object.fromEntries(tasks.map((i) => [i.id, i.correct!]));
    const s = participant({ override: right });
    expect(keys([s])).toContain("report.judgment.acceptedNone");
    expect(keys([s])).not.toContain("report.meaning.judgment.accepted");
  });

  it("coach: the chart first, then key figures and a row per task", () => {
    const s = coach();
    expect(s.blocks[0].kind).toBe("bars");
    expect(blocks(s, "keyFigures")[0].items.map((x) => x.value)).toEqual([75, 75, 25, 2, 2, 2, 57, 86, 29]);
    const table = blocks(s, "table")[0];
    expect(table.rows.map((r) => r[0])).toEqual(tasks.map((i) => i.id));
    expect(table.rows.map((r) => (r[2] as Text).key.split(".").at(-1))).toEqual(["right", "wrong", "right", "right", "wrong", "right", "wrong"]);
  });

  it("coach: three dilemmas for the conversation, marked as not measured", () => {
    expect(keys([coach()])).toEqual(expect.arrayContaining([
      "report.coach.judgment.dilemmasTitle", "report.coach.judgment.dilemma.outcomes", "report.coach.judgment.dilemma.priorities", "report.coach.judgment.dilemma.deal",
    ]));
    expect(en({ key: "report.coach.judgment.dilemmasTitle" })).toMatch(/not measured/);
  });

  it("debrief questions: overestimation, accepted errors and keeping approval", () => {
    const q = (opts: Opts = {}) => blocks(section(report(opts), "coach", "debriefQuestions"), "list")[0].items.map((x) => x.key);
    expect(q()).toEqual(expect.arrayContaining(["report.question.overconfident", "report.question.acceptedFlawed", "report.question.approval"]));
    const right = Object.fromEntries(tasks.map((i) => [i.id, i.correct!]));
    const calm = q({ override: { ...right, G1: "4", G2: "4", G3: "4", G4: "2" }, confidence: Object.fromEntries(tasks.map((i) => [i.id, 100])) });
    for (const k of ["report.question.overconfident", "report.question.underconfident", "report.question.acceptedFlawed", "report.question.approval"]) expect(calm).not.toContain(k);
    expect(q({ override: right, confidence: Object.fromEntries(tasks.map((i) => [i.id, 25])) })).toContain("report.question.underconfident");
  });

  it("evidence: the tasks count as an indication, the scales as a measurement", () => {
    const rows = blocks(section(report(), "coach", "evidence"), "evidence")[0].rows;
    const row = (id: string) => rows.find((r) => r.component.key === `report.component.${id}`)!;
    expect(row("aiCheck")).toMatchObject({ construct: "moderate", method: "experimental", use: "indication", count: 4 });
    expect(row("reflection")).toMatchObject({ method: "experimental", use: "indication", count: 3 });
    expect(row("learningOrientation")).toMatchObject({ construct: "strong", use: "measurement", count: 4 });
    expect(row("empowering")).toMatchObject({ method: "moderate", use: "measurement" });
  });
});

describe("lists in the reader's language", () => {
  const t = texts([section(report(), "participant", "archetypes")]).find((x) => x.key === "report.archetypes.balance.agentic")!;

  it("English and Dutch: commas and a separate last word", () => {
    expect(en(t)).toContain("Falconer, Caravan leader, Desert guide and Pearl diver");
    expect(nl(t)).toContain("Valkenier, Karavaanleider, Woestijngids en Parelduiker");
  });

  it("Arabic: the Arabic comma, and و joined to the last item without a space", () => {
    expect(translateText(t, "ar")).toContain("الصقّار، قائد القافلة، دليل الصحراء وغوّاص اللؤلؤ");
  });
});
