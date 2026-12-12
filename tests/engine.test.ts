import { describe, expect, it } from "vitest";
import register from "../content/item-register.json";
import { localize, type ItemRegister } from "@/content/itemRegister";
import {
  SCORING_VERSION,
  buildSteps,
  checkAnswer,
  complete,
  currentAnswer,
  itemsetVersion,
  makeAnswer,
  newSession,
  optionOrder,
  READING_SPEED_WPM,
  readingTimeLimitS,
  record,
  timeLimitMs,
  validAnswers,
  type Session,
} from "@/engine";
import { LANGUAGES, type Language } from "@/i18n";

const reg = register as unknown as ItemRegister;
const NOW = "2026-10-25T10:00:00.000Z";
const item = (id: string) => reg.items.find((i) => i.id === id)!;
const session = (language: Language = "en"): Session => newSession(reg, { id: "A-1", seed: 42, now: NOW, language });

describe("steps", () => {
  const steps = buildSteps(reg, 42);

  it("starts with the phase 1 intro and a practice round, and ends with the end", () => {
    expect(steps[0]).toEqual({ kind: "intro", phase: 1 });
    expect(steps[1]).toEqual({ kind: "practice" });
    expect(steps.at(-1)).toEqual({ kind: "end" });
  });

  const ids = (st: typeof steps) => st.flatMap((s) => (s.kind === "item" ? [s.item.id] : []));

  it("contains every item exactly once", () => {
    expect([...ids(steps)].sort()).toEqual(reg.items.map((i) => i.id).sort());
  });

  it("keeps timed items in register order and puts statements before the dilemmas", () => {
    const timed = ids(steps).filter((id) => item(id).format !== "likert");
    expect(timed).toEqual(reg.items.filter((i) => i.format !== "likert").map((i) => i.id));
    const lastStatement = Math.max(...ids(steps).map((id, k) => (item(id).format === "likert" ? k : -1)));
    const firstDilemma = ids(steps).findIndex((id) => item(id).format === "dilemma");
    expect(lastStatement).toBeLessThan(firstDilemma);
  });

  it("mixes the statements: never two statements of the same scale in a row", () => {
    for (const seed of [1, 2, 3, 42, 99]) {
      const sub = buildSteps(reg, seed).flatMap((s) => (s.kind === "item" && s.item.format === "likert" ? [s.item.subscale] : []));
      for (let k = 1; k < sub.length; k++) expect(sub[k], `seed ${seed}, position ${k}`).not.toBe(sub[k - 1]);
    }
  });

  it("also mixes a tight distribution (3 + 2 statements)", () => {
    const base = reg.items.find((i) => i.format === "likert")!;
    const tight = {
      ...reg,
      items: ["a", "a", "a", "b", "b"].map((sub, k) => ({ ...structuredClone(base), id: `K${k}`, subscale: sub })),
    };
    for (let seed = 0; seed < 50; seed++) {
      const sub = buildSteps(tight, seed).flatMap((s) => (s.kind === "item" ? [s.item.subscale] : []));
      expect(sub, `seed ${seed}`).toEqual(["a", "b", "a", "b", "a"]);
    }
  });

  it("mixes without a fixed pattern (no fixed order of scales)", () => {
    const starts = new Set(
      Array.from({ length: 30 }, (_, seed) =>
        buildSteps(reg, seed).flatMap((s) => (s.kind === "item" && s.item.format === "likert" ? [s.item.subscale] : [])).slice(0, 3).join(","),
      ),
    );
    expect(starts.size).toBeGreaterThan(15);
    // Within one session: the first six statements are not a repeat of three scales.
    const six = buildSteps(reg, 42).flatMap((s) => (s.kind === "item" && s.item.format === "likert" ? [s.item.subscale] : [])).slice(0, 6);
    expect(six.slice(0, 3).join()).not.toBe(six.slice(3, 6).join());
  });

  it("mixes reproducibly per session and differently between sessions", () => {
    expect(ids(buildSteps(reg, 42))).toEqual(ids(steps));
    expect(ids(buildSteps(reg, 43))).not.toEqual(ids(steps));
  });

  it("puts an intro before every phase", () => {
    const intros = steps.filter((s) => s.kind === "intro").map((s) => (s.kind === "intro" ? s.phase : 0));
    expect(intros).toEqual([1, 2, 3, 4, 5]);
  });
});

describe("option order", () => {
  it("is reproducible from the session seed", () => {
    expect(optionOrder(item("D1"), 42)).toEqual(optionOrder(item("D1"), 42));
  });

  it("differs between sessions", () => {
    const orders = new Set(Array.from({ length: 30 }, (_, s) => optionOrder(item("D1"), s).join(",")));
    expect(orders.size).toBeGreaterThan(1);
  });

  it("contains exactly the two poles for an image choice", () => {
    expect([...optionOrder(item("R1"), 7)].sort()).toEqual(["agentic", "communal"]);
  });

  it("keeps the statement scale at 1 to 5", () => {
    expect(optionOrder(item("Z1"), 7)).toEqual(["1", "2", "3", "4", "5"]);
  });

  it("contains all options of the item for a vignette", () => {
    expect([...optionOrder(item("D4"), 7)].sort()).toEqual(Object.keys(item("D4").options!).sort());
  });
});

describe("itemset version", () => {
  it("is stable", () => {
    expect(itemsetVersion(reg)).toBe(itemsetVersion(structuredClone(reg)));
  });

  it("changes when an item gets a new version", () => {
    const copy = structuredClone(reg);
    copy.items[0].version += 1;
    expect(itemsetVersion(copy)).not.toBe(itemsetVersion(reg));
  });
});

describe("rule 10: every answer is complete", () => {
  it("records all required fields", () => {
    const a = makeAnswer(session(), item("R1"), { value: "communal", response_time_ms: 640, order: ["agentic", "communal"], now: NOW });
    expect(a).toMatchObject({
      session_id: "A-1",
      item_id: "R1",
      item_version: item("R1").version,
      value: "communal",
      response_time_ms: 640,
      shown_order: ["agentic", "communal"],
      chosen_position: 1,
      time_limit_ms: 5000,
      timed_out: false,
      scoring_version: SCORING_VERSION,
    });
    expect(checkAnswer(a)).toEqual([]);
  });

  it("records a time-out without value and without response time", () => {
    const a = makeAnswer(session(), item("R1"), { value: null, response_time_ms: null, order: ["communal", "agentic"], now: NOW });
    expect(a.timed_out).toBe(true);
    expect(a.chosen_position).toBeNull();
    expect(checkAnswer(a)).toEqual([]);
  });

  it("refuses a value that was not shown", () => {
    expect(() => makeAnswer(session(), item("R1"), { value: "something else", response_time_ms: 500, order: ["agentic", "communal"], now: NOW })).toThrow();
  });

  it("refuses a negative response time", () => {
    expect(() => makeAnswer(session(), item("Z1"), { value: "3", response_time_ms: -1, order: ["1", "2", "3", "4", "5"], now: NOW })).toThrow();
  });

  it("checkAnswer reports missing fields", () => {
    const a = makeAnswer(session(), item("Z1"), { value: "4", response_time_ms: 900, order: ["1", "2", "3", "4", "5"], now: NOW });
    const broken = { ...a, item_version: undefined, scoring_version: "" } as unknown as typeof a;
    expect(checkAnswer(broken).length).toBeGreaterThanOrEqual(2);
  });
});

describe("session", () => {
  it("records itemset version, scoring version, seed and language at the start", () => {
    const s = session("nl");
    expect(s).toMatchObject({ id: "A-1", seed: 42, started_at: NOW, completed_at: null, status: "in_progress", scoring_version: SCORING_VERSION, language: "nl" });
    expect(s.itemset_version).toBe(itemsetVersion(reg));
  });

  it("defaults to English", () => {
    expect(newSession(reg, { id: "x", seed: 1, now: NOW }).language).toBe("en");
  });

  it("counts only the first answer on timed questions (double tap or tap after the time-out)", () => {
    let s = session();
    const opts = { response_time_ms: 500, order: ["agentic", "communal"], now: NOW };
    s = record(s, makeAnswer(s, item("R1"), { ...opts, value: "agentic" }));
    s = record(s, makeAnswer(s, item("R1"), { ...opts, value: "communal" }));
    expect(s.answers).toHaveLength(1);
    expect(s.answers[0].value).toBe("agentic");
  });

  it("is closed to new answers once completed", () => {
    let s = complete(session(), NOW);
    expect(s.status).toBe("completed");
    s = record(s, makeAnswer(s, item("Z1"), { value: "2", response_time_ms: 400, order: ["1", "2", "3", "4", "5"], now: NOW }));
    expect(s.answers).toHaveLength(0);
  });

  it("does not change the original session", () => {
    const s = session();
    record(s, makeAnswer(s, item("Z1"), { value: "2", response_time_ms: 400, order: ["1", "2", "3", "4", "5"], now: NOW }));
    expect(s.answers).toHaveLength(0);
  });
});

describe("revising statements", () => {
  const scale = ["1", "2", "3", "4", "5"];
  const opts = { response_time_ms: 700, order: scale, now: NOW };

  it("keeps a revised answer as a new attempt next to the first", () => {
    let s = session();
    s = record(s, makeAnswer(s, item("Z1"), { ...opts, value: "2" }));
    s = record(s, makeAnswer(s, item("Z1"), { ...opts, value: "5" }));
    expect(s.answers.map((x) => [x.value, x.attempt])).toEqual([["2", 1], ["5", 2]]);
  });

  it("the latest answer counts", () => {
    let s = session();
    s = record(s, makeAnswer(s, item("Z1"), { ...opts, value: "2" }));
    s = record(s, makeAnswer(s, item("Z2"), { ...opts, value: "3" }));
    s = record(s, makeAnswer(s, item("Z1"), { ...opts, value: "5" }));
    expect(validAnswers(s).map((x) => [x.item_id, x.value])).toEqual([["Z1", "5"], ["Z2", "3"]]);
    expect(currentAnswer(s, item("Z1"))?.value).toBe("5");
    expect(currentAnswer(s, item("Z3"))).toBeNull();
  });

  it.each(["R1", "W1", "D1"])("allows no revision on timed item %s", (id) => {
    const i = item(id);
    let s = session();
    const order = optionOrder(i, s.seed);
    s = record(s, makeAnswer(s, i, { value: order[0], least: order[1], response_time_ms: 300, order, now: NOW }));
    s = record(s, makeAnswer(s, i, { value: order[1], least: order[0], response_time_ms: 300, order, now: NOW }));
    expect(s.answers).toHaveLength(1);
  });
});

describe("rule 5: session without time limits", () => {
  const without = () => newSession(reg, { id: "A-2", seed: 1, now: NOW, timeLimits: false });

  it("is on by default", () => {
    expect(session().time_limits).toBe(true);
  });

  it("records that the session was taken without time limits", () => {
    expect(without().time_limits).toBe(false);
  });

  it("records no time limit on timed items", () => {
    const a = makeAnswer(without(), item("D1"), { value: "prob", least: "forc", response_time_ms: 30000, order: optionOrder(item("D1"), 1), now: NOW });
    expect(a.time_limit_ms).toBeNull();
    expect(checkAnswer(a)).toEqual([]);
  });

  it("cannot have a time-out", () => {
    expect(() => makeAnswer(without(), item("R1"), { value: null, response_time_ms: null, order: ["agentic", "communal"], now: NOW })).toThrow();
  });
});

describe("time limit based on reading time", () => {
  const words = (id: string, language: Language) => {
    const i = item(id);
    return [i.text, i.question, i.option_a?.text, i.option_b?.text, ...Object.values(i.options ?? {})]
      .map((x) => localize(x, language))
      .filter(Boolean)
      .join(" ")
      .trim()
      .split(/\s+/).length;
  };

  it("uses the average reading speed from the meta-analysis", () => {
    expect(READING_SPEED_WPM).toBe(238);
  });

  it("gives a dilemma the reading time times the reading factor plus decision time, rounded up", () => {
    // W1 in Dutch: 26 words → 26/238*60 = 6.55 s; × 1.5 = 9.83; + 3 = 12.83 → 13 s
    expect(words("W1", "nl")).toBe(26);
    expect(readingTimeLimitS(item("W1"), "nl")).toBe(13);
  });

  it("counts the words in the session's language", () => {
    for (const language of LANGUAGES) {
      const expected = Math.ceil((words("W1", language) / 238) * 60 * 1.5 + 3);
      expect(readingTimeLimitS(item("W1"), language), language).toBe(expected);
      expect(timeLimitMs(session(language), item("W1")), language).toBe(expected * 1000);
    }
  });

  it.each(LANGUAGES)("builds up pressure in the vignettes, but always above reading time (%s)", (language) => {
    const limits = ["D1", "D2", "D3", "D4"].map((id) => readingTimeLimitS(item(id), language)!);
    for (let k = 1; k < limits.length; k++) expect(limits[k]).toBeLessThan(limits[k - 1]);
    for (const id of ["D1", "D2", "D3", "D4", "W1", "W2", "W3", "W4", "W5", "W6", "W7", "W8"]) {
      expect(readingTimeLimitS(item(id), language)!, id).toBeGreaterThan((words(id, language) / 238) * 60);
    }
  });

  it("uses a fixed limit where the item gives one (image choice)", () => {
    expect(timeLimitMs(session(), item("R1"))).toBe(5000);
    expect(readingTimeLimitS(item("R1"), "en")).toBeNull();
  });

  it("has no limit without time limits and for statements", () => {
    const without = newSession(reg, { id: "x", seed: 1, now: NOW, timeLimits: false });
    expect(timeLimitMs(without, item("D1"))).toBeNull();
    expect(timeLimitMs(session(), item("Z1"))).toBeNull();
  });
});

describe("vignettes: most and least", () => {
  const i = () => item("D1");
  const order = () => optionOrder(i(), 42);

  it("records the most and the least likely response", () => {
    const a = makeAnswer(session(), i(), { value: "prob", least: "avoid", response_time_ms: 9000, least_response_time_ms: 2500, order: order(), now: NOW });
    expect(a).toMatchObject({ value: "prob", least: "avoid", response_format: "most_least", least_response_time_ms: 2500 });
    expect(checkAnswer(a)).toEqual([]);
  });

  it("refuses an answer without least", () => {
    expect(() => makeAnswer(session(), i(), { value: "prob", response_time_ms: 9000, order: order(), now: NOW })).toThrow();
  });

  it("refuses the same option as most and least", () => {
    expect(() => makeAnswer(session(), i(), { value: "prob", least: "prob", response_time_ms: 9000, least_response_time_ms: 1000, order: order(), now: NOW })).toThrow();
  });

  it("records nothing on a time-out, not even least", () => {
    const a = makeAnswer(session(), i(), { value: null, response_time_ms: null, order: order(), now: NOW });
    expect(a).toMatchObject({ timed_out: true, least: null, least_response_time_ms: null });
    expect(checkAnswer(a)).toEqual([]);
  });

  it("other question formats have no least", () => {
    const a = makeAnswer(session(), item("W1"), { value: "a", response_time_ms: 4000, order: ["a", "b"], now: NOW });
    expect(a).toMatchObject({ response_format: "single", least: null });
  });
});

describe("card exercise (phase 5, reflection)", () => {
  const k = () => item("K1");
  const order = () => optionOrder(k(), 42);
  const sort = { prefer: ["elder", "builder"], reject: ["caravan_leader", "poet"] };

  it("is the last phase before the end, with its own intro", () => {
    const st = buildSteps(reg, 42);
    expect(st.at(-3)).toEqual({ kind: "intro", phase: 5 });
    expect(st.at(-2)).toMatchObject({ kind: "item", item: { id: "K1" } });
  });

  it("shows all eight cards in a random, reproducible order", () => {
    expect([...order()].sort()).toEqual(k().cards!.map((c) => c.id).sort());
    expect(optionOrder(k(), 42)).toEqual(order());
    const different = [1, 2, 3, 4, 5].some((s) => optionOrder(k(), s).join() !== order().join());
    expect(different).toBe(true);
  });

  it("has no time limit, not even in a timed session", () => {
    expect(timeLimitMs(session(), k())).toBeNull();
  });

  it("records two preferences and two rejections; the value is the first preference", () => {
    const a = makeAnswer(session(), k(), { value: "elder", sort, response_time_ms: 20000, order: order(), now: NOW });
    expect(a).toMatchObject({ response_format: "sort", value: "elder", sort, timed_out: false, time_limit_ms: null });
    expect(checkAnswer(a)).toEqual([]);
  });

  it.each([
    ["without a sort", undefined],
    ["with one preference", { prefer: ["elder"], reject: ["caravan_leader", "poet"] }],
    ["with a card twice", { prefer: ["elder", "builder"], reject: ["elder", "poet"] }],
    ["with an unknown card", { prefer: ["elder", "builder"], reject: ["caravan_leader", "magician"] }],
    ["when the value is not the first preference", { prefer: ["builder", "elder"], reject: ["caravan_leader", "poet"] }],
  ])("refuses an answer %s", (_n, s) => {
    expect(() => makeAnswer(session(), k(), { value: "elder", sort: s, response_time_ms: 20000, order: order(), now: NOW })).toThrow();
  });

  it("cannot have a time-out", () => {
    expect(() => makeAnswer(session(), k(), { value: null, response_time_ms: null, order: order(), now: NOW })).toThrow();
  });

  it("checkAnswer reports an incomplete sort", () => {
    const a = makeAnswer(session(), k(), { value: "elder", sort, response_time_ms: 20000, order: order(), now: NOW });
    expect(checkAnswer({ ...a, sort: { prefer: ["elder"], reject: [] } })).toContain("sort incomplete");
  });

  it("other question formats have no sort", () => {
    const a = makeAnswer(session(), item("W1"), { value: "a", response_time_ms: 4000, order: ["a", "b"], now: NOW });
    expect(a.sort).toBeNull();
  });
});
