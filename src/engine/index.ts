/**
 * Engine: order of the session, presentation order of options and recording of answers.
 * Pure: no UI, no storage, no clock. Time and randomness come in as input.
 *
 * Enforces hard rules 5 (session without time limits), 9 (item versions) and 10 (complete answer).
 */
import { CONFIDENCE_LEVELS, localize, NO_ERROR, type Item, type ItemRegister } from "@/content/itemRegister";
import { DEFAULT_LANGUAGE, type Language } from "@/i18n";
import { SCORING_VERSION } from "@/scoring/version";

/** Version of the scoring rules in force when an answer was recorded; stored with every answer (hard rule 10). */
export { SCORING_VERSION };

export type Phase = 1 | 2 | 3 | 4 | 5;

export type Step =
  | { kind: "intro"; phase: Phase }
  | { kind: "practice" }
  | { kind: "item"; item: Item }
  | { kind: "end" };

export interface Answer {
  session_id: string;
  item_id: string;
  item_version: number;
  phase: Phase;
  format: Item["format"];
  /** Raw value: the key of the chosen option, or null on a time-out. */
  value: string | null;
  timed_out: boolean;
  response_time_ms: number | null;
  time_limit_ms: number | null;
  /** Options in the order they were shown (left to right, or top to bottom). */
  shown_order: string[];
  /** Index of the chosen option in shown_order, or null on a time-out. */
  chosen_position: number | null;
  /** The screen lost focus while the question was open (app switched, screen off). */
  interrupted: boolean;
  /** 1 for the first answer; higher when the participant revises a statement. Earlier attempts are kept. */
  attempt: number;
  /** "most_least" for vignettes: `value` is the most likely response, `least` the least likely. */
  response_format: "single" | "most_least" | "sort" | "confidence";
  /** Judgment tasks only: how sure the participant was of the answer, in percent. Absent in sessions from before the judgment module. */
  confidence?: number | null;
  /** Time between giving the answer and rating the confidence (no time limit). */
  confidence_response_time_ms?: number | null;
  least: string | null;
  /** Time between choosing the most likely and the least likely response (no time limit). */
  least_response_time_ms: number | null;
  /** Card exercise only: first and second preference, first and second rejection (card ids). Interpretation, never scored. */
  sort: Sort | null;
  scoring_version: string;
  recorded_at: string;
}

export interface Sort {
  prefer: string[];
  reject: string[];
}

/** Two preferences and two rejections, all four different and all shown. */
export function isValidSort(s: Sort | null | undefined, shown: string[]): s is Sort {
  if (!s || !Array.isArray(s.prefer) || !Array.isArray(s.reject)) return false;
  if (s.prefer.length !== 2 || s.reject.length !== 2) return false;
  const all = [...s.prefer, ...s.reject];
  return new Set(all).size === 4 && all.every((k) => shown.includes(k));
}

export interface Session {
  id: string;
  seed: number;
  started_at: string;
  completed_at: string | null;
  status: "in_progress" | "completed";
  itemset_version: string;
  scoring_version: string;
  /** Language the participant took the test in. Reading-time limits depend on it. */
  language: Language;
  /** Off = session without time limits. Reflex and pressure scores then lapse (hard rule 5). */
  time_limits: boolean;
  /** All answers in the order recorded, including revised attempts. Never overwritten. */
  answers: Answer[];
}

/** Only statements may be revised; for timed questions the first response counts. */
export function isRevisable(format: Item["format"]): boolean {
  return format === "likert";
}

const LIKERT = ["1", "2", "3", "4", "5"];

/**
 * Order of the session: an intro per phase, a practice round after the first intro, then the items.
 * Statements are mixed per session (reproducible from the seed), so statements of the same scale are never adjacent
 * and the outcome cannot be read from the order. Timed items keep the register order, because pressure deliberately builds up.
 */
export function buildSteps(register: ItemRegister, seed = 0): Step[] {
  const steps: Step[] = [];
  for (const phase of [1, 2, 3, 4, 5] as const) {
    const items = register.items.filter((i) => i.phase === phase);
    if (items.length === 0) continue;
    steps.push({ kind: "intro", phase });
    if (phase === 1) steps.push({ kind: "practice" });
    const statements = mixStatements(items.filter((i) => i.format === "likert"), seed);
    [...statements, ...items.filter((i) => i.format !== "likert")].forEach((item) => steps.push({ kind: "item", item }));
  }
  steps.push({ kind: "end" });
  return steps;
}

/**
 * Mixes the statements at random, with the single requirement that two consecutive statements never share a scale.
 * Each step draws a random statement from the allowed ones; a draw that would make the rest impossible is skipped.
 * This avoids any fixed pattern (such as the same three scales in turn).
 */
function mixStatements(items: Item[], seed: number): Item[] {
  // The salt "stellingen" (Dutch for statements) is kept as is: changing it would change the order of existing sessions.
  const rnd = mulberry32(fnv1a(`${seed}:stellingen`));
  const rest = [...items];
  const out: Item[] = [];
  const scale = (i: Item) => i.subscale ?? "";
  // Can the rest still be ordered so that neighbours differ, given that the previous statement was of scale `last`?
  const feasible = (remaining: Item[], last: string) => {
    const n = remaining.length;
    const count = new Map<string, number>();
    remaining.forEach((i) => count.set(scale(i), (count.get(scale(i)) ?? 0) + 1));
    return [...count].every(([g, c]) => c <= (g === last ? Math.floor(n / 2) : Math.ceil(n / 2)));
  };
  while (rest.length) {
    const previous = out.length ? scale(out[out.length - 1]) : null;
    const allowed = rest
      .map((_, k) => k)
      .filter((k) => scale(rest[k]) !== previous && feasible(rest.filter((_, j) => j !== k), scale(rest[k])));
    // No clean ordering possible (for instance one scale with too many statements): take the rest at random.
    const choices = allowed.length ? allowed : rest.map((_, k) => k);
    const k = choices[Math.floor(rnd() * choices.length)];
    out.push(rest.splice(k, 1)[0]);
  }
  return out;
}

/** FNV-1a, 32 bit. Enough for a short, stable fingerprint; not for cryptographic use. */
function fnv1a(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

/** Mulberry32: small, deterministic generator. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(list: T[], rnd: () => number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** All option keys of an item, in register order. */
export function optionKeys(item: Item): string[] {
  switch (item.format) {
    case "image_choice":
      return ["agentic", "communal"];
    case "likert":
      return LIKERT;
    case "dilemma":
      return ["a", "b"];
    case "vignette":
    case "judgment":
      return Object.keys(item.options ?? {});
    case "card_sort":
      return (item.cards ?? []).map((c) => c.id);
  }
}

/**
 * Presentation order of the options. Random per session and per item, but reproducible from the seed.
 * The response scale of a statement always stays 1 to 5.
 */
export function optionOrder(item: Item, seed: number): string[] {
  const keys = optionKeys(item);
  if (item.format === "likert") return keys;
  const mixed = shuffle(keys, mulberry32(fnv1a(`${seed}:${item.id}@${item.version}`)));
  // "Everything matches" always comes last, as the alternative to the three parts above it.
  return item.format === "judgment" ? [...mixed.filter((k) => k !== NO_ERROR), ...mixed.filter((k) => k === NO_ERROR)] : mixed;
}

/** Fingerprint of the item set (id and version). Changes as soon as an item is added, removed or revised. */
export function itemsetVersion(register: ItemRegister): string {
  const key = register.items.map((i) => `${i.id}@${i.version}`).sort().join("|");
  return `s${register.schema_version}-${fnv1a(key).toString(16).padStart(8, "0")}`;
}

export function newSession(
  register: ItemRegister,
  opts: { id: string; seed: number; now: string; timeLimits?: boolean; language?: Language },
): Session {
  return {
    id: opts.id,
    seed: opts.seed,
    started_at: opts.now,
    completed_at: null,
    status: "in_progress",
    itemset_version: itemsetVersion(register),
    scoring_version: SCORING_VERSION,
    language: opts.language ?? DEFAULT_LANGUAGE,
    time_limits: opts.timeLimits ?? true,
    answers: [],
  };
}

export interface AnswerInput {
  /** Key of the chosen option (for vignettes: the most likely), or null on a time-out. */
  value: string | null;
  response_time_ms: number | null;
  order: string[];
  now: string;
  interrupted?: boolean;
  /** Vignettes only: the least likely response. */
  least?: string | null;
  least_response_time_ms?: number | null;
  /** Card exercise only. `value` is then the first preference. */
  sort?: Sort | null;
  /** Judgment tasks only: confidence in percent, one of CONFIDENCE_LEVELS. */
  confidence?: number | null;
  confidence_response_time_ms?: number | null;
}

/** Is this a confidence level the participant could have chosen? */
export function isConfidence(v: unknown): v is number {
  return typeof v === "number" && (CONFIDENCE_LEVELS as readonly number[]).includes(v);
}

/** Average silent reading speed across studies (Brysbaert, 2019). */
export const READING_SPEED_WPM = 238;

/** All text shown on screen with an item, in the session's language. */
function screenText(item: Item, language: Language): string {
  return [item.word, item.text, item.source, item.question, item.option_a?.text, item.option_b?.text, ...Object.values(item.options ?? {})]
    .map((text) => localize(text, language))
    .filter(Boolean)
    .join(" ");
}

/** Time limit in seconds derived from reading time, or null if the item has no reading-time model. */
export function readingTimeLimitS(item: Item, language: Language): number | null {
  if (!item.timing) return null;
  const words = screenText(item, language).trim().split(/\s+/).filter(Boolean).length;
  return Math.ceil((words / READING_SPEED_WPM) * 60 * item.timing.reading_factor + item.timing.decision_s);
}

/** Time limit in ms for this item in this session, or null if no limit applies. */
export function timeLimitMs(session: Session, item: Item): number | null {
  if (!session.time_limits) return null;
  const reading = readingTimeLimitS(item, session.language);
  if (reading !== null) return reading * 1000;
  return typeof item.time_limit_s === "number" ? item.time_limit_s * 1000 : null;
}

export function makeAnswer(session: Session, item: Item, input: AnswerInput): Answer {
  const timedOut = input.value === null;
  if (timedOut && timeLimitMs(session, item) === null) {
    throw new Error(`Time-out on ${item.id} while no time limit applies.`);
  }
  const mostLeast = item.response === "most_least";
  const sorting = item.format === "card_sort";
  const rated = item.response === "confidence";
  if (rated && !timedOut && !isConfidence(input.confidence)) {
    throw new Error(`${item.id} lacks a valid confidence rating.`);
  }
  if (sorting && (!isValidSort(input.sort, input.order) || input.sort.prefer[0] !== input.value)) {
    throw new Error(`${item.id} lacks a valid sort (two preferences and two rejections).`);
  }
  if (!timedOut) {
    if (!input.order.includes(input.value!)) {
      throw new Error(`Value "${input.value}" was not shown on ${item.id}.`);
    }
    if (mostLeast && (!input.least || !input.order.includes(input.least) || input.least === input.value)) {
      throw new Error(`${item.id} lacks a valid least likely response.`);
    }
    if (typeof input.response_time_ms !== "number" || !Number.isFinite(input.response_time_ms) || input.response_time_ms < 0) {
      throw new Error(`Invalid response time on ${item.id}.`);
    }
  }
  return {
    session_id: session.id,
    item_id: item.id,
    item_version: item.version,
    phase: item.phase,
    format: item.format,
    value: timedOut ? null : input.value,
    timed_out: timedOut,
    response_time_ms: timedOut ? null : Math.round(input.response_time_ms!),
    time_limit_ms: timeLimitMs(session, item),
    shown_order: [...input.order],
    chosen_position: timedOut ? null : input.order.indexOf(input.value!),
    interrupted: input.interrupted ?? false,
    attempt: 1,
    response_format: mostLeast ? "most_least" : sorting ? "sort" : rated ? "confidence" : "single",
    ...(rated
      ? {
          confidence: input.confidence!,
          confidence_response_time_ms:
            typeof input.confidence_response_time_ms === "number" ? Math.round(input.confidence_response_time_ms) : null,
        }
      : {}),
    least: mostLeast && !timedOut ? input.least! : null,
    least_response_time_ms:
      mostLeast && !timedOut && typeof input.least_response_time_ms === "number" ? Math.round(input.least_response_time_ms) : null,
    sort: sorting ? { prefer: [...input.sort!.prefer], reject: [...input.sort!.reject] } : null,
    scoring_version: session.scoring_version,
    recorded_at: input.now,
  };
}

/** Lists what an answer lacks under hard rule 10. Empty list = complete. */
export function checkAnswer(a: Answer): string[] {
  const m: string[] = [];
  if (!a.item_id) m.push("item ID missing");
  if (!Number.isInteger(a.item_version) || a.item_version < 1) m.push("item version missing");
  if (!Array.isArray(a.shown_order) || a.shown_order.length === 0) m.push("shown order missing");
  if (!a.scoring_version) m.push("scoring version missing");
  if (!Number.isInteger(a.attempt) || a.attempt < 1) m.push("attempt missing");
  if (a.response_format === "most_least" && !a.timed_out && (!a.least || a.least === a.value || !a.shown_order?.includes(a.least))) {
    m.push("least likely response missing");
  }
  if (a.response_format === "sort" && (!isValidSort(a.sort, a.shown_order ?? []) || a.sort.prefer[0] !== a.value)) {
    m.push("sort incomplete");
  }
  if (a.response_format === "confidence" && !isConfidence(a.confidence)) m.push("confidence rating missing");
  if (a.timed_out) {
    if (a.value !== null || a.response_time_ms !== null) m.push("time-out must not have a value or response time");
  } else {
    if (a.value === null || !a.shown_order?.includes(a.value)) m.push("raw value missing or not shown");
    if (typeof a.response_time_ms !== "number" || a.response_time_ms < 0) m.push("response time missing");
  }
  return m;
}

const sameItem = (a: Answer, b: Pick<Answer, "item_id" | "item_version">) => a.item_id === b.item_id && a.item_version === b.item_version;

/**
 * Adds an answer. A completed session stays unchanged.
 * For timed questions only the first answer counts. A statement may be revised:
 * that becomes a new attempt alongside the earlier ones, which are kept.
 */
export function record(session: Session, answer: Answer): Session {
  if (session.status !== "in_progress") return session;
  const earlier = session.answers.filter((a) => sameItem(a, answer)).length;
  if (earlier > 0 && !isRevisable(answer.format)) return session;
  return { ...session, answers: [...session.answers, { ...answer, attempt: earlier + 1 }] };
}

/** The answer that counts per item: the latest attempt, in the order in which items were first answered. */
export function validAnswers(session: Session): Answer[] {
  const latest = new Map<string, Answer>();
  for (const a of session.answers) latest.set(`${a.item_id}@${a.item_version}`, a);
  return [...latest.values()];
}

/** The current answer to an item, or null. */
export function currentAnswer(session: Session, item: Pick<Item, "id" | "version">): Answer | null {
  const key = { item_id: item.id, item_version: item.version };
  return session.answers.filter((a) => sameItem(a, key)).at(-1) ?? null;
}

export function complete(session: Session, now: string): Session {
  return session.status === "completed" ? session : { ...session, status: "completed", completed_at: now };
}
