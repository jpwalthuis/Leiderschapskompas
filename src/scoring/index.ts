/**
 * Scoring: from raw answers to a score profile. Pure: no database, no UI, no clock (hard rule 20).
 *
 * Enforces:
 * - rule 2: only items with a supported construct count;
 * - rule 3: archetypes are interpretation (derived from agency/communion, or the participant's own card choice), never a measurement;
 * - rule 5: reflex and pressure lapse without time limits; the reflex belongs to the agency construct;
 * - rule 6: scores are positions on the response scale, not norm scores;
 * - rule 7: forced choices only give a rank order (ipsative);
 * - rule 10: the same raw data and scoring version always give the same profile.
 */
import { isMeasurable, NO_ERROR, type Card, type Item, type ItemRegister, type Pool, type Task } from "@/content/itemRegister";
import { validAnswers, type Answer, type Session } from "@/engine";
import { SCORING_VERSION } from "./version";

export { SCORING_VERSION };

/** Responses faster than this do not count as a reflex choice: the image was probably not looked at. */
export const TOO_FAST_MS = 300;
/** Minimum number of valid reflex choices for a reflex indication. */
export const MIN_REFLEX_CHOICES = 4;
/** Difference agency − communion within which the balance counts as integrated (interpretation). */
export const BALANCE_MARGIN = 12;
/** Minimum number of answered judgment tasks for an indication. */
export const MIN_JUDGMENT_TASKS = 5;
/** Difference between mean confidence and share correct (in points) within which someone counts as calibrated. */
export const CALIBRATION_MARGIN = 15;
/** Minimum number of statements for the straight-lining check. */
const MIN_STRAIGHT_LINING = 8;

export type Status = "available" | "not_available" | "insufficient_data";

export interface ScaleScore {
  subscale: string;
  /** Position on the response scale, 0 to 100. Not a norm score (rule 6). */
  value: number | null;
  meaning: "position_on_response_scale";
  status: Status;
  nItems: number;
  nAnswered: number;
}

export type Style = "forc" | "prob" | "comp" | "yield" | "avoid";
export const STYLES: Style[] = ["forc", "prob", "comp", "yield", "avoid"];

export type Need = "autonomy" | "competence" | "relatedness";

export interface ScoreProfile {
  scoringVersion: string;
  sessionId: string;
  itemsetVersion: string;
  timeLimits: boolean;
  measurements: {
    agency: ScaleScore;
    communion: ScaleScore;
    extraversion: ScaleScore;
    needs: Record<Need, { satisfaction: ScaleScore; frustration: ScaleScore }>;
    conflictAtRest: { scores: Record<Style, ScaleScore>; preferred: Style[] };
    /** Judging: ratio and feeling, two independent scales, not opposites (REI). */
    thinking: { ratio: ScaleScore; feeling: ScaleScore };
    /** Perceiving: intuition (holistic) and realism (concrete, factual), two separate scales. */
    perceiving: { intuition: ScaleScore; realism: ScaleScore };
    values: {
      ipsative: true;
      dilemmaCount: number;
      answered: number;
      ranking: { value: string; choices: number; place: number }[];
    };
    careOnFailure: { agentic: number; communal: number; answered: number };
    /** Judgment module: readiness to rely on AI output, learning orientation, and delegating and involving. */
    trustInAutomation: ScaleScore;
    learningOrientation: ScaleScore;
    empowering: ScaleScore;
  };
  /** Judgment tasks: counts of correct answers and confidence against accuracy. Few items and new tasks: an indication. */
  judgment: Judgment;
  reflex: {
    status: Status;
    method: "experimental";
    /** Construct next to which the reflex indication must be shown (rule 5). */
    compareWith: "agency";
    /** Percentage of agentic choices among the valid reflex choices. */
    agentic: number | null;
    validChoices: number;
    medianResponseTimeMs: number | null;
  };
  underPressure: {
    status: Status;
    choices: {
      itemId: string;
      pressureLevel: number;
      optionCount: number;
      choice: Style | null;
      least: Style | null;
      responseTimeMs: number | null;
    }[];
    choiceAtHighestPressure: Style | null;
  };
  quality: {
    timeOuts: number;
    tooFast: number;
    straightLining: boolean;
    interrupted: number;
    revisions: number;
  };
  interpretation: {
    kind: "interpretation";
    archetypeGroup: Pool | null;
    difference: number | null;
    /** Card exercise: the participant's own choices, passed through unchanged. Never scored or compared. */
    cards: CardChoice | null;
  };
}

export type Verdict = "overconfident" | "underconfident" | "calibrated";

export interface Judgment {
  status: Status;
  method: "experimental";
  reflection: { count: number; answered: number; correct: number };
  /** `flawed`: answered tasks in which an error was planted; `acceptedFlawed`: of those, answered with "everything matches". */
  aiCheck: { count: number; answered: number; correct: number; flawed: number; acceptedFlawed: number };
  /** Share correct and mean confidence in percent; difference = confidence − accuracy (overestimation, Moore & Healy). */
  calibration: { answered: number; accuracy: number | null; confidence: number | null; difference: number | null; verdict: Verdict | null };
  tasks: { itemId: string; task: Task; correct: boolean | null; confidence: number | null; responseTimeMs: number | null }[];
}

function judgment(items: Item[], perItem: Map<string, Answer>): Judgment {
  const tasks = items.filter((i) => i.format === "judgment");
  const rows = tasks.map((i) => {
    const a = perItem.get(i.id);
    const answered = !!a && a.value !== null;
    return {
      item: i,
      itemId: i.id,
      task: i.task!,
      correct: answered ? a.value === i.correct : null,
      confidence: answered ? (a.confidence ?? null) : null,
      responseTimeMs: answered ? a.response_time_ms : null,
      value: answered ? a.value : null,
    };
  });
  const answered = rows.filter((r) => r.correct !== null);
  const of = (task: Task) => {
    const mine = rows.filter((r) => r.task === task);
    return { count: mine.length, answered: mine.filter((r) => r.correct !== null).length, correct: mine.filter((r) => r.correct).length };
  };
  const flawed = answered.filter((r) => r.task === "ai_check" && r.item.correct !== NO_ERROR);
  const enough = answered.length >= MIN_JUDGMENT_TASKS;
  const rated = answered.filter((r) => r.confidence !== null);
  const accuracy = enough ? Math.round((answered.filter((r) => r.correct).length / answered.length) * 100) : null;
  const confidence = enough && rated.length === answered.length ? Math.round(rated.reduce((s, r) => s + r.confidence!, 0) / rated.length) : null;
  const difference = accuracy !== null && confidence !== null ? confidence - accuracy : null;
  return {
    status: enough ? "available" : "insufficient_data",
    method: "experimental",
    reflection: of("reflection"),
    aiCheck: { ...of("ai_check"), flawed: flawed.length, acceptedFlawed: flawed.filter((r) => r.value === NO_ERROR).length },
    calibration: {
      answered: answered.length,
      accuracy,
      confidence,
      difference,
      verdict: difference === null ? null : difference > CALIBRATION_MARGIN ? "overconfident" : difference < -CALIBRATION_MARGIN ? "underconfident" : "calibrated",
    },
    tasks: rows.map(({ itemId, task, correct, confidence: c, responseTimeMs }) => ({ itemId, task, correct, confidence: c, responseTimeMs })),
  };
}

export type CardInfo = Pick<Card, "id" | "name" | "inner" | "outer" | "pool" | "image" | "description">;

export interface CardChoice {
  kind: "interpretation";
  prefer: CardInfo[];
  reject: CardInfo[];
}

function cardChoice(items: Item[], perItem: Map<string, Answer>): CardChoice | null {
  const item = items.find((i) => i.format === "card_sort");
  const s = item ? perItem.get(item.id)?.sort : null;
  if (!item || !s) return null;
  const info = (id: string): CardInfo => {
    const c = item.cards!.find((x) => x.id === id)!;
    return { id: c.id, name: c.name, inner: c.inner, outer: c.outer, pool: c.pool, image: c.image, description: c.description };
  };
  return { kind: "interpretation", prefer: s.prefer.map(info), reject: s.reject.map(info) };
}

const position = (mean: number) => Math.round(((mean - 1) / 4) * 100);

function scale(subscale: string, items: Item[], answers: Map<string, Answer>): ScaleScore {
  const counted = items.filter((i) => i.format === "likert" && i.subscale === subscale && isMeasurable(i));
  const values = counted.flatMap((i) => {
    const a = answers.get(i.id);
    if (!a || a.value === null) return [];
    const v = Number(a.value);
    return [i.reversed ? 6 - v : v];
  });
  const mean = values.length ? values.reduce((s, v) => s + v, 0) / values.length : null;
  return {
    subscale,
    value: mean === null ? null : position(mean),
    meaning: "position_on_response_scale",
    status: mean === null ? "insufficient_data" : "available",
    nItems: counted.length,
    nAnswered: values.length,
  };
}

function median(list: number[]): number | null {
  if (!list.length) return null;
  const s = [...list].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
}

export function score(session: Session, register: ItemRegister): ScoreProfile {
  const valid = validAnswers(session);
  const perItem = new Map(valid.map((a) => [a.item_id, a]));
  const items = register.items.filter((i) => isMeasurable(i));
  const withFormat = (f: Item["format"]) => items.filter((i) => i.format === f);

  // Self-image
  const agency = scale("agency", items, perItem);
  const communion = scale("communion", items, perItem);
  const extraversion = scale("extraversion", items, perItem);
  const needs = {
    autonomy: { satisfaction: scale("satA", items, perItem), frustration: scale("frA", items, perItem) },
    competence: { satisfaction: scale("satC", items, perItem), frustration: scale("frC", items, perItem) },
    relatedness: { satisfaction: scale("satR", items, perItem), frustration: scale("frR", items, perItem) },
  };
  const conflictScores = Object.fromEntries(STYLES.map((s) => [s, scale(s, items, perItem)])) as Record<Style, ScaleScore>;
  const highest = Math.max(...STYLES.map((s) => conflictScores[s].value ?? -1));
  const preferred = highest < 0 ? [] : STYLES.filter((s) => conflictScores[s].value === highest);

  // Forced choices: values (rank order) and care on failure
  const dilemmas = withFormat("dilemma");
  const valueDilemmas = dilemmas.filter((i) => i.option_a?.value && i.option_b?.value);
  const tally = new Map<string, number>();
  valueDilemmas.forEach((i) => {
    tally.set(i.option_a!.value!, tally.get(i.option_a!.value!) ?? 0);
    tally.set(i.option_b!.value!, tally.get(i.option_b!.value!) ?? 0);
  });
  let valuesAnswered = 0;
  for (const i of valueDilemmas) {
    const k = perItem.get(i.id)?.value;
    const chosen = k === "a" ? i.option_a!.value! : k === "b" ? i.option_b!.value! : null;
    if (chosen) {
      tally.set(chosen, (tally.get(chosen) ?? 0) + 1);
      valuesAnswered++;
    }
  }
  const ranking = [...tally.entries()]
    .map(([value, choices]) => ({ value, choices, place: 1 + [...tally.values()].filter((n) => n > choices).length }))
    .sort((a, b) => a.place - b.place || a.value.localeCompare(b.value));
  // Stable order for equal places: order of first appearance in the register.
  const firstAppearance = [...tally.keys()];
  ranking.sort((a, b) => a.place - b.place || firstAppearance.indexOf(a.value) - firstAppearance.indexOf(b.value));

  const care = { agentic: 0, communal: 0, answered: 0 };
  for (const i of dilemmas.filter((d) => d.option_a?.pool && d.option_b?.pool)) {
    const k = perItem.get(i.id)?.value;
    const pool = k === "a" ? i.option_a!.pool : k === "b" ? i.option_b!.pool : null;
    if (pool === "agentic") care.agentic++;
    if (pool === "communal") care.communal++;
    if (pool) care.answered++;
  }

  // Reflex (experimental)
  const reflexItems = withFormat("image_choice");
  const reflexAnswers = reflexItems.map((i) => perItem.get(i.id)).filter((a): a is Answer => !!a);
  const tooFast = reflexAnswers.filter((a) => !a.timed_out && (a.response_time_ms ?? 0) < TOO_FAST_MS).length;
  const validReflex = reflexAnswers.filter((a) => !a.timed_out && (a.response_time_ms ?? 0) >= TOO_FAST_MS);
  const reflexStatus: Status = !session.time_limits
    ? "not_available"
    : validReflex.length < MIN_REFLEX_CHOICES
      ? "insufficient_data"
      : "available";
  const reflex = {
    status: reflexStatus,
    method: "experimental" as const,
    compareWith: "agency" as const,
    agentic:
      reflexStatus === "available"
        ? Math.round((validReflex.filter((a) => a.value === "agentic").length / validReflex.length) * 100)
        : null,
    validChoices: validReflex.length,
    medianResponseTimeMs: reflexStatus === "available" ? median(validReflex.map((a) => a.response_time_ms!)) : null,
  };

  // Conflict under pressure
  const vignettes = withFormat("vignette");
  const pressureAvailable = session.time_limits;
  const choices = vignettes.map((i) => {
    const a = perItem.get(i.id);
    return {
      itemId: i.id,
      pressureLevel: i.pressure_level ?? 0,
      optionCount: Object.keys(i.options ?? {}).length,
      choice: (a?.value ?? null) as Style | null,
      least: (a?.least ?? null) as Style | null,
      responseTimeMs: a?.response_time_ms ?? null,
    };
  });
  const underPressure = {
    status: (pressureAvailable ? "available" : "not_available") as Status,
    choices: pressureAvailable ? choices : [],
    choiceAtHighestPressure: pressureAvailable ? (choices.at(-1)?.choice ?? null) : null,
  };

  // Quality
  const statementValues = withFormat("likert")
    .map((i) => perItem.get(i.id)?.value)
    .filter((v): v is string => v !== null && v !== undefined);
  const quality = {
    timeOuts: valid.filter((a) => a.timed_out).length,
    tooFast,
    straightLining: statementValues.length > MIN_STRAIGHT_LINING && new Set(statementValues).size === 1,
    interrupted: valid.filter((a) => a.interrupted).length,
    revisions: valid.filter((a) => a.attempt > 1).length,
  };

  // Interpretation (not a measurement)
  const difference = agency.value !== null && communion.value !== null ? agency.value - communion.value : null;
  const interpretation = {
    kind: "interpretation" as const,
    archetypeGroup:
      difference === null
        ? null
        : Math.abs(difference) <= BALANCE_MARGIN
          ? ("integrated" as const)
          : difference > 0
            ? ("agentic" as const)
            : ("communal" as const),
    difference,
    cards: cardChoice(register.items, perItem),
  };

  return {
    scoringVersion: SCORING_VERSION,
    sessionId: session.id,
    itemsetVersion: session.itemset_version,
    timeLimits: session.time_limits,
    measurements: {
      agency,
      communion,
      extraversion,
      needs,
      conflictAtRest: { scores: conflictScores, preferred },
      thinking: { ratio: scale("rational", items, perItem), feeling: scale("experiential", items, perItem) },
      perceiving: { intuition: scale("intuition", items, perItem), realism: scale("realism", items, perItem) },
      values: { ipsative: true, dilemmaCount: valueDilemmas.length, answered: valuesAnswered, ranking },
      careOnFailure: care,
      trustInAutomation: scale("trust_automation", items, perItem),
      learningOrientation: scale("learning", items, perItem),
      empowering: scale("empowering", items, perItem),
    },
    judgment: judgment(items, perItem),
    reflex,
    underPressure,
    quality,
    interpretation,
  };
}
