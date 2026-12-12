/**
 * Item register: types and validation.
 *
 * Enforces hard rules 1, 3, 8, 9 and 19 from CLAUDE.md:
 * - every item has a construct, a framework, at least one known source and evidence on three levels;
 * - participant texts never name or brand an existing instrument;
 * - (id, version) is unique;
 * - the card exercise (archetypes) never has a measurable construct;
 * - every participant text exists in every supported language.
 */
import { LANGUAGES, type Language } from "@/i18n";

export const EVIDENCE_LEVELS = ["strong", "moderate", "experimental", "new"] as const;
export type EvidenceLevel = (typeof EVIDENCE_LEVELS)[number];

export const FORMATS = ["image_choice", "likert", "dilemma", "vignette", "judgment", "card_sort"] as const;
export type Format = (typeof FORMATS)[number];

/** Judgment tasks: a reflection problem, or checking an AI summary against its source. */
export const TASKS = ["reflection", "ai_check"] as const;
export type Task = (typeof TASKS)[number];

/** Every judgment task has this many options, so that guessing gives the same chance of being right everywhere. */
export const JUDGMENT_OPTIONS = 4;
/** Confidence levels offered after a judgment task, in percent. The lowest equals the chance of guessing right. */
export const CONFIDENCE_LEVELS = [25, 50, 75, 100] as const;
/** Option key for "everything matches the source" in a checking task. */
export const NO_ERROR = "none";

export const POOLS = ["agentic", "communal", "integrated"] as const;
export type Pool = (typeof POOLS)[number];

/** A participant-facing text in every supported language. */
export type Localized = Record<Language, string>;

export interface Evidence {
  construct: EvidenceLevel;
  method: EvidenceLevel;
  item: EvidenceLevel;
}

export interface Source {
  citation: string;
  note: string;
}

export interface Option {
  text: Localized;
  value?: string;
  pool?: Pool;
}

export interface Card {
  id: string;
  name: Localized;
  image: string;
  /** Inward-facing quality (introvert). */
  inner: Localized;
  /** Outward-facing quality (extravert). */
  outer: Localized;
  /** Only for the interpretation next to the measured balance; never scored. */
  pool: Pool;
  /** Description of the image for screen readers. */
  description: Localized;
}

export const CARD_STEPS = ["prefer", "prefer", "reject", "reject"] as const;

export interface Item {
  id: string;
  version: number;
  phase: 1 | 2 | 3 | 4 | 5;
  format: Format;
  construct: string;
  framework: string;
  sources: string[];
  evidence: Evidence;
  rationale: string;
  // image_choice
  word?: Localized;
  image_agentic?: string;
  image_communal?: string;
  // likert
  text?: Localized;
  subscale?: string;
  reversed?: boolean;
  scale?: string;
  // dilemma
  question?: Localized;
  option_a?: Option;
  option_b?: Option;
  // vignette
  pressure_level?: number;
  options?: Record<string, Localized>;
  /** Fixed time limit (image choice). */
  time_limit_s?: number;
  /** Time limit derived from reading time: words / reading speed × reading factor + decision time. */
  timing?: { reading_factor: number; decision_s: number };
  /** Vignettes: first the most likely response (timed), then the least likely. Judgment tasks: the answer, then a confidence rating. */
  response?: "most_least" | "confidence";
  // judgment
  task?: Task;
  /** Checking tasks: the source the AI summary (in `text`) is compared with. */
  source?: Localized;
  /** Key of the correct option. Never shown to the participant. */
  correct?: string;
  // card_sort
  cards?: Card[];
  steps?: string[];
}

/** Rule 9: an earlier text of an item, kept when the text changed and the item got a new version. */
export interface ItemChange {
  id: string;
  /** The version that replaced the previous text. */
  version: number;
  date: string;
  language: string;
  field: string;
  previous: string;
  reason: string;
}

export interface ItemRegister {
  history?: ItemChange[];
  schema_version: number;
  status: string;
  languages: Language[];
  sources: Record<string, Source>;
  items: Item[];
}

export interface ValidationError {
  item: string;
  rule: string;
  message: string;
}

/** Text of a localized field in a language; empty string if the field is absent. */
export function localize(text: Localized | undefined, language: Language): string {
  return text?.[language] ?? "";
}

/** Names and brands that must never appear in a participant text (hard rule 8). */
export const FORBIDDEN_ABBREVIATIONS = /\b(TKI|PMAI|MBTI|DUTCH)\b/;
export const FORBIDDEN_NAMES = /\b(Thomas[\s-]?Kilmann|Pearson[\s-]?Marr|Myers[\s-]?Briggs)\b/i;

/** First forbidden term in a text, or null. Abbreviations only in capitals, so "Dutch" as a language is allowed. */
export function forbiddenTerm(text: string): string | null {
  return (text.match(FORBIDDEN_ABBREVIATIONS) ?? text.match(FORBIDDEN_NAMES))?.[0] ?? null;
}

const empty = (v: unknown): boolean => typeof v !== "string" || v.trim() === "";
const isLevel = (v: unknown): v is EvidenceLevel => typeof v === "string" && (EVIDENCE_LEVELS as readonly string[]).includes(v);

/** All localized texts a participant sees, with the field they come from. */
export function localizedFields(item: Item): [string, Localized | undefined][] {
  const fields: [string, Localized | undefined][] = [
    ["word", item.word],
    ["text", item.text],
    ["source", item.source],
    ["question", item.question],
    ["option_a", item.option_a?.text],
    ["option_b", item.option_b?.text],
  ];
  for (const [key, value] of Object.entries(item.options ?? {})) fields.push([`options.${key}`, value]);
  for (const card of item.cards ?? []) {
    fields.push([`cards.${card.id}.name`, card.name], [`cards.${card.id}.inner`, card.inner], [`cards.${card.id}.outer`, card.outer], [`cards.${card.id}.description`, card.description]);
  }
  return fields.filter(([, value]) => value !== undefined);
}

/** All texts a participant sees, in every language. */
export function participantTexts(item: Item): string[] {
  return localizedFields(item).flatMap(([, value]) => Object.values(value ?? {}).filter((x): x is string => typeof x === "string"));
}

/** May this item be scored as a measurement? (hard rule 2) */
export function isMeasurable(item: Item): boolean {
  return item.evidence.construct === "strong" || item.evidence.construct === "moderate";
}

export function validateItemRegister(register: ItemRegister): ValidationError[] {
  const errors: ValidationError[] = [];
  const error = (item: string, rule: string, message: string) => errors.push({ item, rule, message });
  const seen = new Set<string>();

  if (!Array.isArray(register.items) || register.items.length === 0) {
    error("-", "1", "The register contains no items.");
    return errors;
  }

  for (const item of register.items) {
    const id = empty(item.id) ? "(no id)" : item.id;

    // Rule 1: required fields
    if (empty(item.id)) error(id, "1", "Item has no id.");
    if (empty(item.construct)) error(id, "1", "Construct is missing.");
    if (empty(item.framework)) error(id, "1", "Theoretical framework is missing.");
    if (!Array.isArray(item.sources) || item.sources.length === 0) {
      error(id, "1", "No source given.");
    } else {
      for (const s of item.sources) {
        if (!register.sources?.[s]) error(id, "1", `Source "${s}" is not in the source list.`);
      }
    }
    for (const level of ["construct", "method", "item"] as const) {
      if (!isLevel(item.evidence?.[level])) error(id, "1", `Evidence level "${level}" is missing or invalid.`);
    }

    // Rule 9: version and uniqueness
    if (!Number.isInteger(item.version) || item.version < 1) error(id, "9", "Version must be an integer ≥ 1.");
    const key = `${item.id}@${item.version}`;
    if (seen.has(key)) error(id, "9", `Duplicate combination of id and version: ${key}.`);
    seen.add(key);

    // Format and phase
    if (![1, 2, 3, 4, 5].includes(item.phase)) error(id, "format", "Phase must be 1 to 5.");

    // Rules 2 and 3: archetypes are never measured
    if (item.format === "card_sort" && isMeasurable(item)) {
      error(id, "3", "The card exercise must not have a measurable construct (strong or moderate).");
    }
    if (!(FORMATS as readonly string[]).includes(item.format)) {
      error(id, "format", `Unknown format "${item.format}".`);
    } else {
      formatErrors(item).forEach((m) => error(id, "format", m));
    }

    // Rule 19: every participant text in every language
    for (const [field, value] of localizedFields(item)) {
      if (value === undefined) continue;
      for (const language of LANGUAGES) {
        if (empty(value[language])) error(id, "19", `Text "${field}" is missing in language "${language}".`);
      }
    }

    // Rule 8: no names or brands of existing instruments in participant texts
    for (const text of participantTexts(item)) {
      const hit = forbiddenTerm(text);
      if (hit) error(id, "8", `Participant text names "${hit}".`);
    }
  }
  return errors;
}

function formatErrors(item: Item): string[] {
  const m: string[] = [];
  const timeLimit = () => {
    const fixed = typeof item.time_limit_s === "number" && item.time_limit_s > 0;
    const reading = !!item.timing && item.timing.reading_factor >= 1 && item.timing.decision_s >= 0;
    if (!fixed && !reading) m.push("Time limit is missing (fixed, or reading factor ≥ 1 with decision time).");
  };
  switch (item.format) {
    case "image_choice":
      if (!item.word) m.push("Word is missing.");
      if (empty(item.image_agentic) || empty(item.image_communal)) m.push("Both images are required.");
      timeLimit();
      break;
    case "likert":
      if (!item.text) m.push("Statement text is missing.");
      if (empty(item.subscale)) m.push("Subscale is missing.");
      if (empty(item.scale)) m.push("Response scale is missing.");
      if (typeof item.reversed !== "boolean") m.push("Reversed must be true or false.");
      break;
    case "dilemma":
      if (!item.question) m.push("Question is missing.");
      if (!item.option_a?.text || !item.option_b?.text) m.push("Both options are required.");
      timeLimit();
      break;
    case "vignette":
      if (!item.text) m.push("Scenario text is missing.");
      if (!item.options || Object.keys(item.options).length < 2) m.push("At least two options are required.");
      if (!Number.isInteger(item.pressure_level) || item.pressure_level! < 1) m.push("Pressure level must be a whole number ≥ 1.");
      timeLimit();
      break;
    case "judgment": {
      const keys = Object.keys(item.options ?? {});
      if (!(TASKS as readonly string[]).includes(item.task ?? "")) m.push("Task must be reflection or ai_check.");
      if (!item.text) m.push("Problem text is missing.");
      if (!item.question) m.push("Question is missing.");
      if (keys.length !== JUDGMENT_OPTIONS) m.push(`A judgment task has exactly ${JUDGMENT_OPTIONS} options.`);
      if (!item.correct || !keys.includes(item.correct)) m.push("The correct option is missing or is not one of the options.");
      if (item.response !== "confidence") m.push("A judgment task is followed by a confidence rating.");
      if (item.task === "ai_check" && !item.source) m.push("A checking task needs a source.");
      if (item.task === "ai_check" && !keys.includes(NO_ERROR)) m.push(`A checking task needs the option "${NO_ERROR}".`);
      if (item.time_limit_s !== undefined || item.timing !== undefined) m.push("A judgment task has no time limit.");
      break;
    }
    case "card_sort": {
      const cards = item.cards ?? [];
      if (!item.question) m.push("Question is missing.");
      if (cards.length < 6) m.push("At least six cards are required.");
      if (new Set(cards.map((c) => c.id)).size !== cards.length) m.push("Card ids must be unique.");
      if (new Set(cards.map((c) => c.image)).size !== cards.length) m.push("Every card has its own image.");
      for (const c of cards) {
        if (empty(c.id) || empty(c.image) || !c.name || !c.inner || !c.outer || !c.description) m.push(`Card "${c.id}" is incomplete.`);
        if (!(POOLS as readonly string[]).includes(c.pool)) m.push(`Card "${c.id}" has an unknown pool.`);
      }
      if (JSON.stringify(item.steps) !== JSON.stringify(CARD_STEPS)) m.push("Steps must be two preferences and two rejections.");
      if (item.time_limit_s !== undefined || item.timing !== undefined) m.push("The card exercise has no time limit.");
      break;
    }
  }
  return m;
}
