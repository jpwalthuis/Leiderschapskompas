import { describe, expect, it } from "vitest";
import register from "../content/item-register.json";
import { CONFIDENCE_LEVELS, JUDGMENT_OPTIONS, NO_ERROR, validateItemRegister, type Item, type ItemRegister } from "@/content/itemRegister";
import { buildSteps, checkAnswer, makeAnswer, newSession, optionOrder, record, timeLimitMs } from "@/engine";
import { CALIBRATION_MARGIN, MIN_JUDGMENT_TASKS, score } from "@/scoring";
import { sampleSession } from "@/sample";

const reg = register as unknown as ItemRegister;
const tasks = reg.items.filter((i) => i.format === "judgment");
const NOW = "2026-12-10T09:00:00.000Z";
type Opts = Parameters<typeof sampleSession>[1];
const profile = (opts: Opts = {}) => score(sampleSession(reg, opts), reg);
/** Answer every judgment task with the given option and confidence. */
const all = (pick: (i: Item) => string, confidence: number) => ({
  override: Object.fromEntries(tasks.map((i) => [i.id, pick(i)])),
  confidence: Object.fromEntries(tasks.map((i) => [i.id, confidence])),
});
const wrong = (i: Item) => Object.keys(i.options!).find((k) => k !== i.correct && k !== NO_ERROR)!;

describe("judgment tasks in the register", () => {
  it("the register is valid", () => {
    expect(validateItemRegister(reg)).toEqual([]);
  });

  it("has reflection problems and checking tasks, each with four options and a correct one", () => {
    expect(tasks.filter((i) => i.task === "reflection").length).toBeGreaterThanOrEqual(3);
    expect(tasks.filter((i) => i.task === "ai_check").length).toBeGreaterThanOrEqual(4);
    for (const i of tasks) {
      expect(Object.keys(i.options!), i.id).toHaveLength(JUDGMENT_OPTIONS);
      expect(Object.keys(i.options!), i.id).toContain(i.correct);
    }
  });

  it("at least one checking task has no error, so 'everything matches' is not always wrong", () => {
    const checks = tasks.filter((i) => i.task === "ai_check");
    expect(checks.some((i) => i.correct === NO_ERROR)).toBe(true);
    expect(checks.some((i) => i.correct !== NO_ERROR)).toBe(true);
  });

  it("rejects a task without a correct option, with a time limit or with too few options", () => {
    const broken = (change: Partial<Item>) => validateItemRegister({ ...reg, items: [{ ...tasks[0], ...change }] }).map((e) => e.message).join(" ");
    expect(broken({ correct: "nope" })).toMatch(/correct option/);
    expect(broken({ time_limit_s: 10 })).toMatch(/no time limit/);
    expect(broken({ options: { a: tasks[0].options!.over, b: tasks[0].options!.on } })).toMatch(/exactly 4 options/);
    expect(broken({ response: undefined })).toMatch(/confidence rating/);
  });

  it("rule 2: every judgment item has a construct that may be measured, and the checking task is experimental", () => {
    for (const i of tasks) expect(["strong", "moderate"], i.id).toContain(i.evidence.construct);
    for (const i of tasks.filter((x) => x.task === "ai_check")) expect(i.evidence.method).toBe("experimental");
  });

  it("the correct option is never part of a participant text field", () => {
    for (const i of tasks) expect(JSON.stringify([i.text, i.source, i.question])).not.toContain(`"${i.correct}"`);
  });
});

describe("judgment tasks in the engine", () => {
  const session = newSession(reg, { id: "t", seed: 7, now: NOW });

  it("come after the pressure scenarios and before the card exercise, in register order", () => {
    const ids = buildSteps(reg, 7).flatMap((s) => (s.kind === "item" ? [s.item] : []));
    const first = ids.findIndex((i) => i.format === "judgment");
    expect(ids.slice(first, first + tasks.length).map((i) => i.id)).toEqual(tasks.map((i) => i.id));
    expect(ids.findIndex((i) => i.format === "vignette")).toBeLessThan(first);
    expect(ids.findIndex((i) => i.format === "card_sort")).toBeGreaterThan(first);
  });

  it("have no time limit, with or without time limits in the session", () => {
    for (const i of tasks) expect(timeLimitMs(session, i)).toBeNull();
  });

  it("'everything matches' is always shown last", () => {
    for (const seed of [1, 2, 3, 4, 5]) for (const i of tasks.filter((x) => x.task === "ai_check")) expect(optionOrder(i, seed).at(-1)).toBe(NO_ERROR);
  });

  it("stores the answer with its confidence rating (rule 10)", () => {
    const i = tasks[0];
    const a = makeAnswer(session, i, { value: i.correct!, response_time_ms: 9000, order: optionOrder(i, 7), now: NOW, confidence: 75, confidence_response_time_ms: 1800.4 });
    expect(a).toMatchObject({ response_format: "confidence", confidence: 75, confidence_response_time_ms: 1800, time_limit_ms: null, timed_out: false });
    expect(checkAnswer(a)).toEqual([]);
  });

  it("refuses an answer without a confidence rating, or with one that was not offered", () => {
    const i = tasks[0];
    const input = { value: i.correct!, response_time_ms: 9000, order: optionOrder(i, 7), now: NOW };
    expect(() => makeAnswer(session, i, input)).toThrow(/confidence/);
    expect(() => makeAnswer(session, i, { ...input, confidence: 60 })).toThrow(/confidence/);
    for (const c of CONFIDENCE_LEVELS) expect(() => makeAnswer(session, i, { ...input, confidence: c })).not.toThrow();
  });

  it("the first answer counts: a judgment task cannot be revised", () => {
    const i = tasks[0];
    const input = { response_time_ms: 9000, order: optionOrder(i, 7), now: NOW, confidence: 50 };
    const once = record(session, makeAnswer(session, i, { ...input, value: i.correct! }));
    const twice = record(once, makeAnswer(once, i, { ...input, value: wrong(i) }));
    expect(twice.answers).toHaveLength(1);
  });

  it("other formats carry no confidence field", () => {
    const i = reg.items.find((x) => x.format === "likert")!;
    expect("confidence" in makeAnswer(session, i, { value: "3", response_time_ms: 2000, order: optionOrder(i, 7), now: NOW })).toBe(false);
  });
});

describe("scoring of the judgment module", () => {
  it("counts correct answers per kind of task", () => {
    const j = profile().judgment;
    expect(j.status).toBe("available");
    expect(j.method).toBe("experimental");
    expect(j.reflection).toEqual({ count: 3, answered: 3, correct: 2 });
    expect(j.aiCheck).toEqual({ count: 4, answered: 4, correct: 2, flawed: 3, acceptedFlawed: 2 });
  });

  it("all correct, all wrong", () => {
    const right = profile(all((i) => i.correct!, 100)).judgment;
    expect([right.reflection.correct, right.aiCheck.correct, right.aiCheck.acceptedFlawed]).toEqual([3, 4, 0]);
    const none = profile(all(wrong, 100)).judgment;
    expect([none.reflection.correct, none.aiCheck.correct]).toEqual([0, 0]);
  });

  it("accepting a flawed summary counts only where an error was planted", () => {
    const j = profile(all((i) => (i.task === "ai_check" ? NO_ERROR : i.correct!), 75)).judgment;
    expect(j.aiCheck).toMatchObject({ flawed: 3, acceptedFlawed: 3, correct: 1 });
  });

  it("calibration compares mean confidence with the share correct", () => {
    const c = profile().judgment.calibration;
    // Sample: 4 of 7 correct (57%), mean confidence 86%.
    expect(c).toEqual({ answered: 7, accuracy: 57, confidence: 86, difference: 29, verdict: "overconfident" });
  });

  it.each([
    [100, (i: Item) => i.correct!, 0, "calibrated"],
    [25, (i: Item) => i.correct!, -75, "underconfident"],
    [100, wrong, 100, "overconfident"],
    [25, wrong, 25, "overconfident"],
  ])("confidence %i → difference %i", (confidence, pick, difference, verdict) => {
    const c = profile(all(pick as (i: Item) => string, confidence)).judgment.calibration;
    expect(c.difference).toBe(difference);
    expect(c.verdict).toBe(verdict);
    expect(Math.abs(CALIBRATION_MARGIN)).toBe(15);
  });

  it("too few answered tasks: insufficient data, no calibration", () => {
    const skip = Object.fromEntries(tasks.slice(0, tasks.length - (MIN_JUDGMENT_TASKS - 1)).map((i) => [i.id, undefined]));
    const j = profile({ skip: Object.keys(skip) }).judgment;
    expect(j.status).toBe("insufficient_data");
    expect(j.calibration).toEqual({ answered: MIN_JUDGMENT_TASKS - 1, accuracy: null, confidence: null, difference: null, verdict: null });
  });

  it("lists every task with outcome and confidence, for the coach", () => {
    const rows = profile().judgment.tasks;
    expect(rows.map((r) => r.itemId)).toEqual(tasks.map((i) => i.id));
    expect(rows.map((r) => r.correct)).toEqual([true, false, true, true, false, true, false]);
    expect(rows.map((r) => r.confidence)).toEqual([75, 100, 75, 100, 75, 75, 100]);
  });

  it("does not depend on time limits (rule 5 concerns reflex and pressure only)", () => {
    expect(profile({ timeLimits: false }).judgment).toEqual(profile().judgment);
  });

  it("scores the three statement scales as positions on the response scale (rule 6)", () => {
    const m = profile().measurements;
    expect(m.trustInAutomation).toMatchObject({ value: 75, nItems: 4, nAnswered: 4, meaning: "position_on_response_scale" });
    expect(m.learningOrientation).toMatchObject({ value: 75, nItems: 4 });
    expect(m.empowering).toMatchObject({ value: 25, nItems: 4 });
  });

  it("reversed statements count the other way round", () => {
    const high = profile({ override: { A1: "5", A2: "5", A3: "1", A4: "5" } }).measurements.trustInAutomation.value;
    expect(high).toBe(100);
  });

  it("the earlier measurements are unchanged by the module", () => {
    const m = profile().measurements;
    expect([m.agency.value, m.communion.value, m.extraversion.value]).toEqual([75, 50, 75]);
  });
});
