/**
 * Synthetic sample session (hard rule 17): fixed, made-up answers for the sample report and for tests.
 * No real participant data. The profile is deliberately mixed, so every part of the report has something to show.
 */
import type { ItemRegister } from "@/content/itemRegister";
import { complete, makeAnswer, newSession, optionOrder, record, type Session } from "@/engine";
import type { Language } from "@/i18n";

const NOW = "2026-10-26T09:00:00.000Z";

/** Intended answer position per subscale (1 to 5), before reversing reversed items. */
export const SAMPLE_PROFILE: Record<string, number> = {
  agency: 4, communion: 3, extraversion: 4,
  satA: 4, satC: 4, satR: 3, frA: 4, frC: 2, frR: 2,
  forc: 3, prob: 4, comp: 3, yield: 2, avoid: 2,
  rational: 4, experiential: 3, intuition: 4, realism: 2,
  trust_automation: 4, learning: 4, empowering: 2,
};

/** Other fixed answers: reflex, dilemmas, vignettes (most likely), judgment tasks, cards (first preference). */
export const SAMPLE_CHOICES: Record<string, string | null> = {
  R1: "agentic", R2: "communal", R3: "agentic", R4: "agentic", R5: "agentic", R6: null,
  W1: "a", W2: "a", W3: "a", W4: "b", W5: "a", W6: "b", W7: "a", W8: "b",
  D1: "prob", D2: "prob", D3: "forc", D4: "forc",
  J1: "over", J2: "p25", J3: "nothing", J4: "complaints", J5: "none", J6: "none", J7: "none",
  K1: "sage",
};
/** Confidence per judgment task, in percent: high throughout, so the sample shows overconfidence. */
export const SAMPLE_CONFIDENCE: Record<string, number> = { J1: 75, J2: 100, J3: 75, J4: 100, J5: 75, J6: 75, J7: 100 };
export const SAMPLE_LEAST: Record<string, string> = { D1: "avoid", D2: "forc", D3: "avoid", D4: "yield" };
export const SAMPLE_SORT = { prefer: ["sage", "explorer"], reject: ["caregiver", "jester"] };
const RT: Record<string, number> = { J1: 21000, J2: 9000, J3: 16000, J4: 31000, J5: 24000, J6: 27000, J7: 12000, R1: 1612, R2: 1845, R3: 1540, R4: 1701, R5: 1590, D1: 14200, D2: 12100, D3: 9900, D4: 7800 };

export function sampleSession(
  register: ItemRegister,
  opts: {
    timeLimits?: boolean;
    override?: Record<string, string | null>;
    withoutCards?: boolean;
    language?: Language;
    /** Confidence per judgment task, replacing the sample values. */
    confidence?: Record<string, number>;
    /** Item ids to leave unanswered. */
    skip?: string[];
  } = {},
): Session {
  let s = newSession(register, { id: "sample", seed: 20261026, now: NOW, timeLimits: opts.timeLimits ?? true, language: opts.language });
  const choices = { ...SAMPLE_CHOICES, ...opts.override };
  for (const item of register.items) {
    if (item.format === "card_sort" && opts.withoutCards) continue;
    if (opts.skip?.includes(item.id)) continue;
    let value: string | null;
    if (item.format === "likert") {
      if (item.id in choices) value = choices[item.id];
      else {
        const target = SAMPLE_PROFILE[item.subscale ?? ""] ?? 3;
        value = String(item.reversed ? 6 - target : target);
      }
    } else {
      if (!(item.id in choices)) continue;
      value = choices[item.id];
    }
    // Without time limits there is no time-out: then an ordinary choice.
    if (value === null && !s.time_limits) value = item.format === "image_choice" ? "communal" : null;
    if (value === null && item.format === "likert") continue;
    s = record(
      s,
      makeAnswer(s, item, {
        value,
        response_time_ms: value === null ? null : (RT[item.id] ?? 2400),
        order: optionOrder(item, s.seed),
        least: item.response === "most_least" && value !== null ? SAMPLE_LEAST[item.id] : undefined,
        least_response_time_ms: item.response === "most_least" && value !== null ? 3100 : undefined,
        sort: item.format === "card_sort" ? SAMPLE_SORT : undefined,
        confidence: item.response === "confidence" ? ({ ...SAMPLE_CONFIDENCE, ...opts.confidence }[item.id] ?? 75) : undefined,
        confidence_response_time_ms: item.response === "confidence" ? 1900 : undefined,
        now: NOW,
      }),
    );
  }
  return complete(s, NOW);
}
