import { describe, expect, it } from "vitest";
import register from "../content/item-register.json";
import type { ItemRegister } from "@/content/itemRegister";
import { complete, makeAnswer, newSession, optionOrder, record, type Session } from "@/engine";
import { SCORING_VERSION, score } from "@/scoring";

const reg = register as unknown as ItemRegister;
const NOW = "2026-10-25T10:00:00.000Z";
const item = (id: string) => reg.items.find((i) => i.id === id)!;

/** Answers as in the prototype's sample report (loadSample). */
const SAMPLE: Record<string, string | null> = {
  R1: "agentic", R2: "communal", R3: "agentic", R4: "agentic", R5: "agentic", R6: null,
  Z1: "5", Z2: "4", Z3: "4", Z4: "3", Z5: "2", Z6: "4",
  E1: "4", E2: "4", E3: "5", E4: "2",
  B1: "4", B2: "5", B3: "3", B4: "4", B5: "2", B6: "2",
  C1: "3", C2: "5", C3: "3", C4: "2", C5: "2",
  W1: "a", W2: "a", W3: "a", W4: "b", W5: "a", W6: "b", W7: "a", W8: "b",
  D1: "prob", D2: "prob", D3: "forc", D4: "forc",
};
/** Least likely response per vignette (most/least format, item bank v2). */
const LEAST: Record<string, string> = { D1: "avoid", D2: "forc", D3: "avoid", D4: "yield" };
const RT: Record<string, number> = { R1: 612, R2: 845, R3: 540, R4: 701, R5: 590, D1: 8200, D2: 6100, D3: 3900, D4: 2800 };

function sessionWith(answers: Record<string, string | null>, opts: { timeLimits?: boolean; rt?: Record<string, number>; interrupted?: string[] } = {}): Session {
  let s = newSession(reg, { id: "A-test", seed: 7, now: NOW, timeLimits: opts.timeLimits ?? true });
  for (const i of reg.items) {
    if (!(i.id in answers)) continue;
    const value = answers[i.id];
    s = record(
      s,
      makeAnswer(s, i, {
        value,
        response_time_ms: value === null ? null : (opts.rt?.[i.id] ?? 1500),
        order: optionOrder(i, s.seed),
        least: i.response === "most_least" && value !== null ? (LEAST[i.id] ?? Object.keys(i.options!).find((k) => k !== value)) : undefined,
        now: NOW,
        interrupted: opts.interrupted?.includes(i.id),
      }),
    );
  }
  return complete(s, NOW);
}

const all = (override: Record<string, string | null> = {}) => ({ ...SAMPLE, ...override });

describe("agreement with the prototype (sample answers)", () => {
  const p = score(sessionWith(SAMPLE, { rt: RT }), reg);

  it("self-image agency, communion and extraversion", () => {
    expect(p.measurements.agency.value).toBe(83);
    expect(p.measurements.communion.value).toBe(50);
    expect(p.measurements.extraversion.value).toBe(69);
  });

  it("basic needs: satisfaction and frustration separately", () => {
    const n = p.measurements.needs;
    expect([n.autonomy.satisfaction.value, n.autonomy.frustration.value]).toEqual([75, 75]);
    expect([n.competence.satisfaction.value, n.competence.frustration.value]).toEqual([100, 25]);
    expect([n.relatedness.satisfaction.value, n.relatedness.frustration.value]).toEqual([50, 25]);
  });

  it("conflict strategy at rest", () => {
    const c = p.measurements.conflictAtRest;
    expect(Object.fromEntries(Object.entries(c.scores).map(([k, v]) => [k, v.value]))).toEqual({
      forc: 50, prob: 100, comp: 50, yield: 25, avoid: 25,
    });
    expect(c.preferred).toEqual(["prob"]);
  });

  it("values: rank order from forced choices", () => {
    expect(p.measurements.values.ranking.map((r) => [r.value, r.choices, r.place])).toEqual([
      ["OC", 3, 1], ["SE", 2, 2], ["ST", 1, 3], ["CO", 0, 4],
    ]);
  });

  it("care on failure: one agentic and one communal choice", () => {
    expect(p.measurements.careOnFailure).toMatchObject({ agentic: 1, communal: 1, answered: 2 });
  });

  it("reflex indication", () => {
    expect(p.reflex).toMatchObject({ status: "available", agentic: 80, validChoices: 5, medianResponseTimeMs: 612 });
  });

  it("conflict under pressure", () => {
    expect(p.underPressure.status).toBe("available");
    expect(p.underPressure.choices.map((k) => k.choice)).toEqual(["prob", "prob", "forc", "forc"]);
    expect(p.underPressure.choices.map((k) => k.pressureLevel)).toEqual([1, 2, 3, 4]);
    expect(p.underPressure.choiceAtHighestPressure).toBe("forc");
  });

  it("quality indicators", () => {
    expect(p.quality).toMatchObject({ timeOuts: 1, tooFast: 0, straightLining: false, interrupted: 0, revisions: 0 });
  });

  it("interpretation: agentic balance", () => {
    expect(p.interpretation).toMatchObject({ archetypeGroup: "agentic", difference: 33, kind: "interpretation" });
  });
});

describe("rule 6: no norm scores", () => {
  const p = score(sessionWith(SAMPLE, { rt: RT }), reg);

  it("every scale score is a position on the response scale, 0 to 100", () => {
    const scales = [
      p.measurements.agency, p.measurements.communion, p.measurements.extraversion,
      ...Object.values(p.measurements.needs).flatMap((n) => [n.satisfaction, n.frustration]),
      ...Object.values(p.measurements.conflictAtRest.scores),
    ];
    for (const s of scales) {
      expect(s.meaning).toBe("position_on_response_scale");
      expect(s.value).toBeGreaterThanOrEqual(0);
      expect(s.value).toBeLessThanOrEqual(100);
    }
  });

  it("contains no percentile or norm score anywhere", () => {
    expect(JSON.stringify(p)).not.toMatch(/percentile|norm[_ ]?(score|group)|stanine|z-score/i);
  });
});

describe("rule 7: values are ipsative until Thurstonian IRT", () => {
  it("marks the value scores as ipsative, rank order only", () => {
    const p = score(sessionWith(SAMPLE), reg);
    expect(p.measurements.values.ipsative).toBe(true);
    expect(p.measurements.values.ranking[0]).not.toHaveProperty("value_0_100");
  });

  it("gives shared places for equal counts", () => {
    const p = score(sessionWith(all({ W1: "b", W2: "b", W3: "b", W4: "a", W5: "b", W6: "a" })), reg);
    const place = Object.fromEntries(p.measurements.values.ranking.map((r) => [r.value, r.place]));
    // ST: W1b W3b; CO: W2b W4a W5b; SE: W6a; OC: none
    expect(place).toEqual({ CO: 1, ST: 2, SE: 3, OC: 4 });
    const equal = score(sessionWith(all({ W1: "a", W2: "a", W3: "b", W4: "a", W5: "b", W6: "b" })), reg);
    // SE: W1a; OC: W2a W6b; ST: W3b; CO: W4a W5b
    const g = Object.fromEntries(equal.measurements.values.ranking.map((r) => [r.value, r.place]));
    expect(g.OC).toBe(1);
    expect(g.CO).toBe(1);
    expect(g.SE).toBe(3);
    expect(g.ST).toBe(3);
  });
});

describe("rule 5: reflex and pressure", () => {
  it("lapse in a session without time limits", () => {
    const without = { ...SAMPLE, R6: "communal" };
    const p = score(sessionWith(without, { timeLimits: false }), reg);
    expect(p.reflex.status).toBe("not_available");
    expect(p.reflex.agentic).toBeNull();
    expect(p.underPressure.status).toBe("not_available");
    expect(p.underPressure.choiceAtHighestPressure).toBeNull();
    // The self-image stays available.
    expect(p.measurements.agency.value).toBe(83);
  });

  it("the reflex indication belongs to the agency construct (shown next to the self-image)", () => {
    const p = score(sessionWith(SAMPLE), reg);
    expect(p.reflex.compareWith).toBe("agency");
    expect(p.reflex.method).toBe("experimental");
  });

  it("insufficient data with fewer than 4 valid reflex choices", () => {
    const p = score(sessionWith(all({ R1: null, R2: null, R3: null })), reg);
    expect(p.reflex.status).toBe("insufficient_data");
    expect(p.reflex.agentic).toBeNull();
    expect(p.reflex.validChoices).toBe(2);
  });

  it("does not count reflex choices under 300 ms and counts them as too fast", () => {
    const p = score(sessionWith(SAMPLE, { rt: { ...RT, R2: 150 } }), reg);
    expect(p.quality.tooFast).toBe(1);
    expect(p.reflex.validChoices).toBe(4);
    expect(p.reflex.agentic).toBe(100);
  });

  it("no choice at highest pressure when the last vignette timed out", () => {
    const p = score(sessionWith(all({ D4: null })), reg);
    expect(p.underPressure.status).toBe("available");
    expect(p.underPressure.choiceAtHighestPressure).toBeNull();
  });
});

describe("rule 2: only supported constructs count", () => {
  it("leaves an item with an unsupported construct out of the score", () => {
    const weak = structuredClone(reg);
    weak.items.find((i) => i.id === "Z1")!.evidence.construct = "experimental";
    const p = score(sessionWith(SAMPLE), weak);
    expect(p.measurements.agency.nItems).toBe(5); // 6 statements, Z1 does not count
    expect(p.measurements.agency.value).toBe(75); // (4+4)/2 → 75
  });
});

describe("missing answers and revisions", () => {
  it("scores with the answered items and reports how many are missing", () => {
    const withoutZ3: Record<string, string | null> = { ...SAMPLE };
    delete withoutZ3.Z3;
    const p = score(sessionWith(withoutZ3), reg);
    expect(p.measurements.agency).toMatchObject({ nItems: 6, nAnswered: 2, value: 88 }); // (5+4)/2 = 4.5 → 87.5 → 88
  });

  it("gives no value when a scale is missing entirely", () => {
    const without: Record<string, string | null> = { ...SAMPLE };
    ["Z1", "Z2", "Z3"].forEach((k) => delete without[k]); // the newer agency statements (Z7–Z9) are not in SAMPLE
    const p = score(sessionWith(without), reg);
    expect(p.measurements.agency).toMatchObject({ value: null, status: "insufficient_data" });
    expect(p.interpretation.archetypeGroup).toBeNull();
  });

  it("uses the latest attempt for a revised statement", () => {
    let s = sessionWith(SAMPLE);
    s = { ...s, status: "in_progress", completed_at: null };
    s = record(s, makeAnswer(s, item("Z5"), { value: "5", response_time_ms: 800, order: ["1", "2", "3", "4", "5"], now: NOW }));
    const p = score(complete(s, NOW), reg);
    expect(p.measurements.communion.value).toBe(75); // (3+5+4)/3 = 4 → 75
    expect(p.quality.revisions).toBe(1);
  });

  it("handles reversed items", () => {
    // All extraversion items on 5: two reversed (E2, E4) become 1.
    const p = score(sessionWith(all({ E1: "5", E2: "5", E3: "5", E4: "5" })), reg);
    expect(p.measurements.extraversion.value).toBe(50);
  });
});

describe("quality indicators", () => {
  it("recognises straight-lining", () => {
    const flat = Object.fromEntries(Object.entries(SAMPLE).map(([k, v]) => [k, /^[ZEBC]/.test(k) ? "3" : v]));
    expect(score(sessionWith(flat), reg).quality.straightLining).toBe(true);
  });

  it("counts interrupted questions", () => {
    expect(score(sessionWith(SAMPLE, { interrupted: ["R2", "D1"] }), reg).quality.interrupted).toBe(2);
  });
});

describe("interpretation (rule 3)", () => {
  it.each([
    [{ Z1: "3", Z2: "3", Z3: "3", Z4: "3", Z5: "3", Z6: "3" }, "integrated"],
    [{ Z1: "2", Z2: "2", Z3: "2", Z4: "5", Z5: "5", Z6: "5" }, "communal"],
    [{ Z1: "5", Z2: "5", Z3: "5", Z4: "2", Z5: "2", Z6: "2" }, "agentic"],
  ])("balance %j → %s", (override, group) => {
    expect(score(sessionWith(all(override)), reg).interpretation.archetypeGroup).toBe(group);
  });

  it("is marked as interpretation, not as measurement", () => {
    const p = score(sessionWith(SAMPLE), reg);
    expect(p.interpretation.kind).toBe("interpretation");
    expect(p.measurements).not.toHaveProperty("archetype");
  });
});

describe("recalculability (rule 10)", () => {
  it("records the scoring version and the itemset", () => {
    const s = sessionWith(SAMPLE);
    const p = score(s, reg);
    expect(p.scoringVersion).toBe(SCORING_VERSION);
    expect(p.itemsetVersion).toBe(s.itemset_version);
  });

  it("always gives the same profile for the same raw data", () => {
    const s = sessionWith(SAMPLE, { rt: RT });
    expect(score(structuredClone(s), reg)).toEqual(score(s, reg));
  });

  it("new answers get the current scoring version", () => {
    expect(sessionWith(SAMPLE).answers[0].scoring_version).toBe(SCORING_VERSION);
  });

  it("the language of the session does not change any score", () => {
    const answersFor = (language: "en" | "nl") => {
      let s = newSession(reg, { id: "A-lang", seed: 7, now: NOW, language });
      for (const x of sessionWith(SAMPLE, { rt: RT }).answers) s = record(s, { ...x, time_limit_ms: null });
      return complete(s, NOW);
    };
    expect(score(answersFor("en"), reg).measurements).toEqual(score(answersFor("nl"), reg).measurements);
  });
});

describe("item bank v3: four parts ratio, feeling, intuition and realism", () => {
  const extra = {
    T1: "5", T2: "4", T3: "5", T4: "1", // ratio high (T4 reversed → 5)
    T5: "2", T6: "1", T7: "2", T8: "5", // feeling low (T8 reversed → 1)
    O1: "4", O2: "4", O5: "5", O7: "2", // intuition: (4+4+5+4)/4 = 4.25 → 81
    O3: "4", O4: "5", O6: "4", O8: "1", // realism: (4+5+4+5)/4 = 4.5 → 88
  };
  const p = score(sessionWith({ ...SAMPLE, ...extra }), reg);

  it("ratio and feeling as two separate scales", () => {
    expect(p.measurements.thinking.ratio.value).toBe(94); // (5+4+5+5)/4 = 4.75 → 93.75 → 94
    expect(p.measurements.thinking.feeling.value).toBe(13); // (2+1+2+1)/4 = 1.5 → 12.5 → 13
  });

  it("intuition and realism as two separate scales: both can be high", () => {
    expect(p.measurements.perceiving.intuition.value).toBe(81);
    expect(p.measurements.perceiving.realism.value).toBe(88);
  });

  it("each part counts four statements", () => {
    for (const s of [p.measurements.thinking.ratio, p.measurements.thinking.feeling, p.measurements.perceiving.intuition, p.measurements.perceiving.realism]) {
      expect(s.nItems).toBe(4);
    }
  });

  it("the four parts are positions on the response scale (rule 6)", () => {
    for (const s of [p.measurements.thinking.ratio, p.measurements.thinking.feeling, p.measurements.perceiving.intuition, p.measurements.perceiving.realism]) {
      expect(s.meaning).toBe("position_on_response_scale");
    }
  });

  it("the old openness scale no longer exists", () => {
    expect(p.measurements.perceiving).not.toHaveProperty("openness");
  });
});

describe("item bank v2: conflict under pressure with most and least", () => {
  it("records the most and least likely response per vignette", () => {
    const p = score(sessionWith(SAMPLE, { rt: RT }), reg);
    expect(p.underPressure.choices.map((k) => [k.choice, k.least])).toEqual([
      ["prob", "avoid"], ["prob", "forc"], ["forc", "avoid"], ["forc", "yield"],
    ]);
  });
});

describe("card exercise (rules 2 and 3): passed through as interpretation only", () => {
  const sort = { prefer: ["elder", "builder"], reject: ["caravan_leader", "poet"] };
  const withCards = () => {
    let s = newSession(reg, { id: "A-card", seed: 7, now: NOW });
    s = record(s, makeAnswer(s, item("K1"), { value: "elder", sort, response_time_ms: 25000, order: optionOrder(item("K1"), 7), now: NOW }));
    return s;
  };

  it("passes the choices through with name and qualities, in the participant's order", () => {
    const c = score(withCards(), reg).interpretation.cards!;
    expect(c.prefer.map((x) => x.id)).toEqual(["elder", "builder"]);
    expect(c.reject.map((x) => x.id)).toEqual(["caravan_leader", "poet"]);
    expect(c.prefer[0]).toMatchObject({ name: { nl: "Oudste", en: "Elder" }, inner: { nl: "Reflectie" }, outer: { nl: "Raad" } });
    expect(c.kind).toBe("interpretation");
  });

  it("never turns the cards into a number or a scale", () => {
    const c = score(withCards(), reg).interpretation.cards!;
    expect(JSON.stringify(c).match(/:\s*-?\d/g)).toBeNull();
    expect(score(withCards(), reg).measurements).not.toHaveProperty("cards");
  });

  it("leaves the measured scores untouched", () => {
    const without = score(sessionWith(SAMPLE), reg);
    let s = newSession(reg, { id: "A-test", seed: 7, now: NOW });
    for (const x of sessionWith(SAMPLE).answers) s = record(s, x);
    s = record(s, makeAnswer(s, item("K1"), { value: "elder", sort, response_time_ms: 25000, order: optionOrder(item("K1"), 7), now: NOW }));
    expect(score(complete(s, NOW), reg).measurements).toEqual(without.measurements);
  });

  it("is null when the exercise was not done", () => {
    expect(score(sessionWith(SAMPLE), reg).interpretation.cards).toBeNull();
  });
});
