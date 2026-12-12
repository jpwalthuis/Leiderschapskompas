/**
 * Report: from score profile to the content of the participant and coach reports.
 * Pure (hard rule 20): no UI and no storage. All text is a translation key with values (hard rule 19);
 * the view translates only when displaying, in the reader's language.
 *
 * Enforces:
 * - rule 3: archetypes only in sections of kind "interpretation", without numbers;
 * - rule 4: agency and communion with the explanation that they are independent of gender;
 * - rule 5: the reflex only as a bar next to agency; without time limits "not available";
 * - rule 6: with every scale view the note that 0 to 100 is the position on the response scale;
 * - rule 7: values only as a rank order within the person, also in the value circle.
 */
import { EVIDENCE_LEVELS, isMeasurable, type EvidenceLevel, type Item, type ItemRegister, type Localized } from "@/content/itemRegister";
import { t as translate, type Language } from "@/i18n";
import { BALANCE_MARGIN, CALIBRATION_MARGIN, MIN_JUDGMENT_TASKS, STYLES, type CardInfo, type Need, type ScaleScore, type ScoreProfile, type Style } from "@/scoring";

/** Bands for the interpretation in words: below 35 low, 35 to 65 inclusive middle, above 65 high. */
export const BAND_LOW = 35;
export const BAND_HIGH = 65;
/** Difference between reflex indication and self-rated agency from which the report names the difference. */
export const REFLEX_DEVIATION = 20;
/** Satisfaction above this value: energy source. */
export const SOURCE_THRESHOLD = 65;
/** Frustration above this value: energy leak. */
export const LEAK_THRESHOLD = 50;
/** Difference between the strongest and weakest compass part from which the coach gets a question. */
export const COMPASS_DIFFERENCE = 30;
/** If all four compass parts lie within this margin, the profile is called balanced. */
export const COMPASS_BALANCE = 15;
/** Margin around the diagonal within which agency and communion count as in balance (interpretation); from scoring. */
export { BALANCE_MARGIN };

export type Band = "low" | "middle" | "high";
export function band(v: number | null): Band | null {
  if (v === null) return null;
  return v < BAND_LOW ? "low" : v <= BAND_HIGH ? "middle" : "high";
}

/** A participant-facing text from the item register, in every language (for example a card name). */
export interface Literal {
  literal: Localized;
}

/** A value in a text: plain text, a number, another translation key, a localized literal, or a list of those. */
export type TextValue = string | number | Text | Literal | (string | Text | Literal)[];

export interface Text {
  key: string;
  values?: Record<string, TextValue>;
}

const isLiteral = (x: object): x is Literal => "literal" in x;

/** Translates a text, including nested keys and literals. A list becomes "a, b and c" in the reader's language. */
export function translateText(x: Text, language: Language): string {
  const one = (w: string | number | Text | Literal): string =>
    typeof w !== "object" ? String(w) : isLiteral(w) ? w.literal[language] : translateText(w, language);
  const values = Object.fromEntries(
    Object.entries(x.values ?? {}).map(([k, w]) => {
      if (!Array.isArray(w)) return [k, one(w)];
      const parts = w.map(one);
      return [k, parts.length <= 1 ? parts.join("") : translate("report.listEnd", { list: parts.slice(0, -1).join(translate("report.listComma", {}, language)), last: parts.at(-1)! }, language)];
    }),
  );
  return translate(x.key, values, language);
}

export type Cell = Text | Literal | string | number | null;

export interface Bar {
  label: Text;
  /** Position on the response scale (0 to 100), or null if there is no data. */
  value: number | null;
  series: "selfImage" | "reflex" | "satisfied" | "frustrated";
  experimental?: boolean;
}

export type CompassPart = "ratio" | "intuition" | "feeling" | "realism";
/** Order around the circle, clockwise from the top: judging vertical, perceiving horizontal. */
export const COMPASS_PARTS: CompassPart[] = ["ratio", "intuition", "feeling", "realism"];

export type ValueCode = "OC" | "SE" | "CO" | "ST";
/** Order around the value circle (Schwartz): values that clash sit opposite each other. */
export const VALUE_CIRCLE: ValueCode[] = ["OC", "SE", "CO", "ST"];

export type Block =
  | { kind: "text"; text: Text; tone?: "muted" }
  | { kind: "bars"; bars: Bar[] }
  | { kind: "ranking"; items: { label: Text; note: Text; place: number }[] }
  | { kind: "list"; items: Text[] }
  | { kind: "notice"; tone: "attention" | "ok"; items: Text[] }
  | { kind: "keyFigures"; items: { value: Cell; label: Text }[] }
  | { kind: "table"; head: Text[]; rows: Cell[][] }
  | { kind: "cards"; prefer: CardInfo[]; reject: CardInfo[] }
  | { kind: "evidence"; rows: EvidenceRow[] }
  /** Position in the plane of agency (vertical) against communion (horizontal), with the balance band around the diagonal. */
  | { kind: "position"; agency: number | null; communion: number | null; margin: number }
  /** One scale as an axis between two poles, with a marker. */
  | { kind: "axis"; label: Text; value: number | null; left: Text; right: Text }
  /** Per row two sides: frustrated to the left, satisfied to the right. */
  | { kind: "balance"; rows: { label: Text; satisfied: number | null; frustrated: number | null }[] }
  /** Circle with four parts; the radius of each part is the score. */
  | { kind: "compass"; parts: { part: CompassPart; label: Text; value: number | null }[] }
  /** Value circle: only the place in the person's own rank order, no strength (rule 7). */
  | { kind: "valueCircle"; values: { code: ValueCode; label: Text; place: number | null }[] }
  /** Choice per pressure level: most likely (filled) and least likely (open), and which options were still there. */
  | { kind: "pressureCourse"; styles: { style: Style; label: Text }[]; columns: { label: Text; options: Style[]; most: Style | null; least: Style | null }[] }
  /** "What this could mean": interpretation in words with a question to reflect on. */
  | { kind: "meaning"; paragraphs: Text[]; question?: Text };

export interface EvidenceRow {
  component: Text;
  construct: EvidenceLevel;
  method: EvidenceLevel;
  item: EvidenceLevel;
  count: number;
  /** measurement = scored; indication = scored but with an experimental method; interpretation = never scored. */
  use: "measurement" | "indication" | "interpretation";
}

export interface Section {
  id: string;
  /** Small label above the title. For interpretation always "Interpretation, not a measurement". */
  label?: Text;
  title: Text;
  kind: "measurement" | "interpretation" | "info";
  blocks: Block[];
  /** Explanation for the coach: what this component measures and how to read it. Paragraphs separated by a blank line. */
  explanation?: Text;
}

export interface Report {
  meta: { sessionId: string; scoringVersion: string; itemsetVersion: string; timeLimits: boolean };
  participant: Section[];
  coach: Section[];
}

const t = (key: string, values?: Record<string, TextValue>): Text => (values ? { key, values } : { key });
const text = (key: string, values?: Record<string, TextValue>, tone?: "muted"): Block =>
  tone ? { kind: "text", text: t(key, values), tone } : { kind: "text", text: t(key, values) };
const scaleNote = (): Block => text("report.scaleNote", undefined, "muted");
const INTERPRETATION = t("report.interpretation");

const NEEDS: Need[] = ["autonomy", "competence", "relatedness"];
const OPPOSITE: Record<ValueCode, ValueCode> = { OC: "CO", CO: "OC", SE: "ST", ST: "SE" };

const bar = (label: string, s: ScaleScore, series: Bar["series"] = "selfImage"): Bar => ({ label: t(`report.label.${label}`), value: s.value, series });

export function makeReport(p: ScoreProfile, register: ItemRegister): Report {
  const m = p.measurements;
  const registerCards = register.items.find((i) => i.format === "card_sort")?.cards ?? [];
  const restTop: Style | null = m.conflictAtRest.preferred[0] ?? null;
  const pressureTop = p.underPressure.status === "available" ? p.underPressure.choiceAtHighestPressure : null;
  const reflexAvailable = p.reflex.status === "available" && p.reflex.agentic !== null;
  const reflexDifference = reflexAvailable && m.agency.value !== null ? p.reflex.agentic! - m.agency.value : null;
  const sources = NEEDS.filter((n) => (m.needs[n].satisfaction.value ?? -1) > SOURCE_THRESHOLD);
  const leaks = NEEDS.filter((n) => (m.needs[n].frustration.value ?? -1) > LEAK_THRESHOLD);
  const needName = (n: Need) => t(`report.need.${n}.inSentence`);
  const styleName = (s: Style) => t(`report.style.${s}`);
  const valuesAnswered = m.values.answered > 0;
  const topValue = valuesAnswered ? (m.values.ranking[0]?.value as ValueCode | undefined) : undefined;
  const bottomValue = valuesAnswered ? (m.values.ranking.at(-1)?.value as ValueCode | undefined) : undefined;
  const group = p.interpretation.archetypeGroup;

  // Compass: four parts
  const compassValues: Record<CompassPart, number | null> = {
    ratio: m.thinking.ratio.value,
    feeling: m.thinking.feeling.value,
    intuition: m.perceiving.intuition.value,
    realism: m.perceiving.realism.value,
  };
  const compassComplete = COMPASS_PARTS.every((d) => compassValues[d] !== null);
  const compassMax = compassComplete ? Math.max(...COMPASS_PARTS.map((d) => compassValues[d]!)) : null;
  const compassMin = compassComplete ? Math.min(...COMPASS_PARTS.map((d) => compassValues[d]!)) : null;
  const balanced = compassMax !== null && compassMin !== null && compassMax - compassMin <= COMPASS_BALANCE;
  const strongest = compassComplete ? COMPASS_PARTS.filter((d) => compassValues[d] === compassMax) : [];
  const weakest = compassComplete ? COMPASS_PARTS.filter((d) => compassValues[d] === compassMin) : [];
  const partName = (d: CompassPart) => t(`report.compass.inSentence.${d}`);

  // ---------- Participant ----------
  const summary: Section = {
    id: "summary",
    title: t("report.summary.title"),
    kind: "info",
    blocks: [
      ...(group ? [text(`report.summary.balance.${group}`)] : []),
      ...(band(m.extraversion.value) ? [text(`report.summary.energy.${band(m.extraversion.value)}`)] : []),
      ...(compassComplete
        ? [balanced ? text("report.summary.compass.balanced") : text("report.summary.compass.strongest", { parts: strongest.map(partName) })]
        : []),
      ...(topValue ? [text("report.summary.value", { value: t(`report.value.${topValue}.name`) })] : []),
      ...(restTop ? [text("report.summary.conflict", { style: styleName(restTop) })] : []),
      text("report.summary.readingGuide", undefined, "muted"),
    ],
  };

  const orientationBars: Bar[] = [bar("agency", m.agency), bar("communion", m.communion)];
  if (reflexAvailable) {
    orientationBars.push({ label: t("report.label.reflex"), value: p.reflex.agentic, series: "reflex", experimental: true });
  }
  const reflexText = !p.timeLimits
    ? "report.reflex.notAvailable"
    : !reflexAvailable
      ? "report.reflex.insufficient"
      : reflexDifference === null || Math.abs(reflexDifference) <= REFLEX_DEVIATION
        ? "report.reflex.inLine"
        : reflexDifference > 0
          ? "report.reflex.moreAgency"
          : "report.reflex.moreCommunion";
  const orientation: Section = {
    id: "orientation",
    label: t("report.orientation.label"),
    title: t("report.orientation.title"),
    kind: "measurement",
    blocks: [
      text("report.orientation.note", undefined, "muted"),
      { kind: "position", agency: m.agency.value, communion: m.communion.value, margin: BALANCE_MARGIN },
      { kind: "bars", bars: orientationBars },
      text(reflexText),
      ...(group
        ? [{
            kind: "meaning" as const,
            paragraphs: [t(`report.meaning.balance.${group}.see`), t(`report.meaning.balance.${group}.strength`), t(`report.meaning.balance.${group}.pitfall`)],
            question: t(`report.meaning.balance.${group}.question`),
          }]
        : []),
      scaleNote(),
    ],
  };

  const extraBand = band(m.extraversion.value);
  const energyMeaning: Text[] = [
    ...(extraBand ? [t(`report.meaning.extraversion.${extraBand}`)] : []),
    ...sources.map((n) => t(`report.meaning.source.${n}`)),
    ...leaks.map((n) => t(`report.meaning.leak.${n}`)),
  ];
  const energy: Section = {
    id: "energy",
    label: t("report.energy.label"),
    title: t("report.energy.title"),
    kind: "measurement",
    blocks: [
      { kind: "axis", label: t("report.label.extraversion"), value: m.extraversion.value, left: t("report.axis.rest"), right: t("report.axis.contact") },
      ...(extraBand ? [text(`report.energy.extraversion.${extraBand}`)] : []),
      text("report.energy.needsTitle"),
      text("report.energy.needsNote", undefined, "muted"),
      {
        kind: "balance",
        rows: NEEDS.map((n) => ({
          label: t(`report.need.${n}.name`),
          satisfied: m.needs[n].satisfaction.value,
          frustrated: m.needs[n].frustration.value,
        })),
      },
      sources.length ? text("report.energy.sources", { needs: sources.map(needName) }) : text("report.energy.noSource"),
      leaks.length ? text("report.energy.leaks", { needs: leaks.map(needName) }) : text("report.energy.noLeak"),
      ...(energyMeaning.length
        ? [{ kind: "meaning" as const, paragraphs: energyMeaning, question: t(leaks.length ? "report.meaning.energy.questionLeak" : "report.meaning.energy.question") }]
        : []),
      text("report.energy.research", undefined, "muted"),
      scaleNote(),
    ],
  };

  const compassMeaning: Text[] = !compassComplete
    ? []
    : balanced
      ? [t("report.meaning.compass.balanced")]
      : [
          ...strongest.map((d) => t(`report.meaning.compass.strong.${d}`)),
          ...weakest.map((d) => t(`report.meaning.compass.weak.${d}`)),
          ...(compassValues.intuition! > BAND_HIGH && compassValues.realism! > BAND_HIGH ? [t("report.meaning.compass.bothPerceiving")] : []),
          ...(compassValues.ratio! > BAND_HIGH && compassValues.feeling! > BAND_HIGH ? [t("report.meaning.compass.bothJudging")] : []),
        ];
  const thinking: Section = {
    id: "thinking",
    label: t("report.thinking.label"),
    title: t("report.thinking.title"),
    kind: "measurement",
    blocks: [
      text("report.thinking.note", undefined, "muted"),
      { kind: "compass", parts: COMPASS_PARTS.map((d) => ({ part: d, label: t(`report.label.${d}`), value: compassValues[d] })) },
      { kind: "list", items: COMPASS_PARTS.map((d) => t(`report.compass.means.${d}`, { value: compassValues[d] ?? "–" })) },
      ...(compassMeaning.length ? [{ kind: "meaning" as const, paragraphs: compassMeaning, question: t("report.meaning.compass.question") }] : []),
      scaleNote(),
    ],
  };

  const care = m.careOnFailure;
  const careText =
    care.answered === 0
      ? null
      : care.agentic > care.communal
        ? "report.drivers.care.agentic"
        : care.communal > care.agentic
          ? "report.drivers.care.communal"
          : "report.drivers.care.both";
  const placeOf = (c: ValueCode) => (valuesAnswered ? (m.values.ranking.find((r) => r.value === c)?.place ?? null) : null);
  const drivers: Section = {
    id: "drivers",
    label: t("report.drivers.label"),
    title: t("report.drivers.title"),
    kind: "measurement",
    blocks: [
      ...(valuesAnswered
        ? [
            { kind: "valueCircle" as const, values: VALUE_CIRCLE.map((c) => ({ code: c, label: t(`report.value.${c}.name`), place: placeOf(c) })) },
            {
              kind: "ranking" as const,
              items: m.values.ranking.map((r) => ({ label: t(`report.value.${r.value}.name`), note: t(`report.value.${r.value}.note`), place: r.place })),
            },
          ]
        : [text("report.drivers.none")]),
      text("report.drivers.ipsative", undefined, "muted"),
      ...(topValue && bottomValue
        ? [{
            kind: "meaning" as const,
            paragraphs: [
              t(`report.meaning.value.${topValue}.top`),
              t(`report.meaning.value.${bottomValue}.bottom`),
              ...(OPPOSITE[topValue] === bottomValue ? [t("report.meaning.values.opposites")] : [t("report.meaning.values.circle")]),
              ...(careText ? [t(careText)] : []),
            ],
            question: t("report.meaning.values.question"),
          }]
        : careText
          ? [text(careText)]
          : []),
    ],
  };

  const conflictBlocks: Block[] = [
    { kind: "bars", bars: STYLES.map((s) => bar(`style.${s}`, m.conflictAtRest.scores[s])) },
    ...(restTop ? [text("report.conflict.rest", { style: styleName(restTop) })] : []),
  ];
  const conflictMeaning: Text[] = restTop ? [t(`report.meaning.style.${restTop}.strength`), t(`report.meaning.style.${restTop}.pitfall`)] : [];
  if (p.underPressure.status !== "available") conflictBlocks.push(text("report.pressure.notAvailable"));
  else {
    conflictBlocks.push(text("report.pressure.courseNote", undefined, "muted"), {
      kind: "pressureCourse",
      styles: STYLES.map((s) => ({ style: s, label: t(`report.label.style.${s}`) })),
      columns: p.underPressure.choices.map((c, i) => ({
        label: t("report.pressure.level", { level: i + 1 }),
        options: Object.keys(register.items.find((x) => x.id === c.itemId)?.options ?? {}) as Style[],
        most: c.choice,
        least: c.least,
      })),
    });
    if (!pressureTop) conflictBlocks.push(text("report.pressure.noChoice"));
    else {
      conflictBlocks.push(text("report.pressure.choice", { style: styleName(pressureTop) }));
      if (restTop && !m.conflictAtRest.preferred.includes(pressureTop)) {
        conflictBlocks.push(text("report.pressure.difference"));
        conflictMeaning.push(t(`report.meaning.pressure.${pressureTop}`));
      } else conflictMeaning.push(t("report.meaning.pressure.same"));
    }
  }
  if (conflictMeaning.length) conflictBlocks.push({ kind: "meaning", paragraphs: conflictMeaning, question: t("report.meaning.conflict.question") });
  conflictBlocks.push(text("report.conflict.noBest", undefined, "muted"), scaleNote());
  const conflict: Section = { id: "conflict", label: t("report.conflict.label"), title: t("report.conflict.title"), kind: "measurement", blocks: conflictBlocks };

  const cards = p.interpretation.cards;
  const poolCards: Literal[] = group ? registerCards.filter((c) => c.pool === group).map((c) => ({ literal: c.name })) : [];
  const archetypes: Section = {
    id: "archetypes",
    label: INTERPRETATION,
    title: t("report.archetypes.title"),
    kind: "interpretation",
    blocks: [
      text("report.archetypes.note"),
      ...(cards
        ? [
            text("report.archetypes.cards"),
            { kind: "cards" as const, prefer: cards.prefer, reject: cards.reject },
            {
              kind: "meaning" as const,
              paragraphs: [
                ...cards.prefer.map((c) => t(`report.meaning.card.${c.id}.prefer`)),
                ...cards.reject.map((c) => t(`report.meaning.card.${c.id}.reject`)),
                t("report.meaning.card.shadow"),
              ],
              question: t("report.meaning.card.question"),
            },
          ]
        : []),
      ...(group && poolCards.length ? [text(`report.archetypes.balance.${group}`, { cards: poolCards })] : []),
      text("report.archetypes.question", undefined, "muted"),
    ],
  };

  // Judgment module: three scales from statements, and counts from the judgment tasks (an experimental indication).
  const j = p.judgment;
  const judgmentAvailable = j.status === "available";
  const verdict = j.calibration.verdict;
  const judgmentScales = [
    ["trust", "trustInAutomation", m.trustInAutomation],
    ["learning", "learningOrientation", m.learningOrientation],
    ["empowering", "empowering", m.empowering],
  ] as const;
  const judgmentMeaning: Text[] = [
    ...judgmentScales.flatMap(([id, , s]) => (band(s.value) ? [t(`report.meaning.judgment.${id}.${band(s.value)}`)] : [])),
    ...(verdict ? [t(`report.meaning.judgment.calibration.${verdict}`)] : []),
    ...(judgmentAvailable && j.aiCheck.acceptedFlawed > 0 ? [t("report.meaning.judgment.accepted")] : []),
  ];
  const calibrationValues = { confidence: j.calibration.confidence ?? "–", accuracy: j.calibration.accuracy ?? "–" };
  const judgmentSection: Section = {
    id: "judgment",
    label: t("report.judgment.label"),
    title: t("report.judgment.title"),
    kind: "measurement",
    blocks: [
      text("report.judgment.note", undefined, "muted"),
      { kind: "bars", bars: judgmentScales.map(([, label, s]) => bar(label, s)) },
      text("report.judgment.tasksTitle"),
      judgmentAvailable
        ? {
            kind: "list",
            items: [
              t("report.judgment.reflection", { correct: j.reflection.correct, count: j.reflection.count }),
              t("report.judgment.aiCheck", { correct: j.aiCheck.correct, count: j.aiCheck.count }),
              ...(j.aiCheck.flawed > 0
                ? [t(j.aiCheck.acceptedFlawed > 0 ? "report.judgment.accepted" : "report.judgment.acceptedNone", { flawed: j.aiCheck.flawed, accepted: j.aiCheck.acceptedFlawed })]
                : []),
              ...(verdict ? [t(`report.judgment.calibration.${verdict}`, calibrationValues)] : []),
            ],
          }
        : text("report.judgment.insufficient"),
      ...(judgmentMeaning.length ? [{ kind: "meaning" as const, paragraphs: judgmentMeaning, question: t("report.meaning.judgment.question") }] : []),
      scaleNote(),
    ],
  };

  const doesNotSay: Section = {
    id: "doesNotSay",
    title: t("report.doesNotSay.title"),
    kind: "info",
    blocks: [
      {
        kind: "list",
        items: [
          t("report.doesNotSay.verdict"),
          t("report.doesNotSay.noNorm"),
          t("report.doesNotSay.prototype"),
          t("report.doesNotSay.snapshot"),
          t("report.doesNotSay.reflex"),
          t("report.doesNotSay.archetypes"),
          t("report.doesNotSay.judgment"),
          ...(p.timeLimits ? [] : [t("report.doesNotSay.noTime")]),
        ],
      },
    ],
  };

  // ---------- Coach ----------
  const explanation = (id: string) => t(`report.explanation.${id}`);

  const readingGuide: Section = {
    id: "readingGuide",
    title: t("report.coach.readingGuide.title"),
    kind: "info",
    blocks: [
      text("report.coach.readingGuide.intro"),
      {
        kind: "list",
        items: ["structure", "scale", "evidence", "interpretation", "conversation", "limits"].map((k) => t(`report.coach.readingGuide.${k}`)),
      },
    ],
  };

  // The coach sees the same charts as the participant, with the table as detail underneath.
  const take = (s: Section, ...kinds: Block["kind"][]) => s.blocks.filter((b) => kinds.includes(b.kind));

  const keyFigures: Section = {
    id: "keyFigures",
    title: t("report.coach.keyFigures.title"),
    kind: "measurement",
    explanation: explanation("keyFigures"),
    blocks: [
      ...take(orientation, "position", "bars"),
      ...take(energy, "axis"),
      {
        kind: "keyFigures",
        items: [
          { value: m.agency.value, label: t("report.coach.keyFigures.agency") },
          { value: m.communion.value, label: t("report.coach.keyFigures.communion") },
          { value: reflexAvailable ? p.reflex.agentic : null, label: t("report.coach.keyFigures.reflex", { count: p.reflex.validChoices }) },
          { value: p.reflex.medianResponseTimeMs, label: t("report.coach.keyFigures.responseTime") },
          { value: m.extraversion.value, label: t("report.coach.keyFigures.extraversion") },
          { value: compassValues.ratio, label: t("report.coach.keyFigures.ratio") },
          { value: compassValues.feeling, label: t("report.coach.keyFigures.feeling") },
          { value: compassValues.intuition, label: t("report.coach.keyFigures.intuition") },
          { value: compassValues.realism, label: t("report.coach.keyFigures.realism") },
          { value: group ? t(`report.group.${group}`) : null, label: t("report.coach.keyFigures.balance", { margin: BALANCE_MARGIN }) },
        ],
      },
      scaleNote(),
    ],
  };

  const notices: Text[] = [];
  const q = p.quality;
  if (!p.timeLimits) notices.push(t("report.quality.noTime"));
  if (q.timeOuts) notices.push(t("report.quality.timeOuts", { count: q.timeOuts }));
  if (q.tooFast) notices.push(t("report.quality.tooFast", { count: q.tooFast }));
  if (q.straightLining) notices.push(t("report.quality.straightLining"));
  if (q.interrupted) notices.push(t("report.quality.interrupted", { count: q.interrupted }));
  if (p.timeLimits && p.reflex.status === "insufficient_data") notices.push(t("report.quality.reflexInsufficient", { count: p.reflex.validChoices }));
  const quality: Section = {
    id: "quality",
    title: t("report.coach.quality.title"),
    kind: "info",
    explanation: explanation("quality"),
    blocks: [
      notices.length ? { kind: "notice", tone: "attention", items: notices } : { kind: "notice", tone: "ok", items: [t("report.quality.none")] },
      ...(q.revisions ? [text("report.quality.revised", { count: q.revisions }, "muted")] : []),
    ],
  };

  const questions: Text[] = [];
  if (reflexDifference !== null && Math.abs(reflexDifference) > REFLEX_DEVIATION) {
    questions.push(t("report.question.reflex", { reflex: p.reflex.agentic!, agency: m.agency.value!, difference: Math.abs(reflexDifference) }));
  }
  if (restTop && pressureTop && !m.conflictAtRest.preferred.includes(pressureTop)) {
    questions.push(t("report.question.pressureShift", { rest: styleName(restTop), pressure: styleName(pressureTop) }));
  }
  for (const n of leaks) questions.push(t("report.question.frustration", { need: needName(n), value: m.needs[n].frustration.value! }));
  if (care.agentic > 0 && care.communal > 0) questions.push(t("report.question.careOpposed"));
  if (compassMax !== null && compassMin !== null && compassMax - compassMin >= COMPASS_DIFFERENCE) {
    questions.push(t("report.question.compass", { strong: strongest.map(partName), weak: weakest.map(partName) }));
  }
  if (topValue && bottomValue && OPPOSITE[topValue] === bottomValue) {
    questions.push(t("report.question.values", { top: t(`report.value.${topValue}.name`), bottom: t(`report.value.${bottomValue}.name`) }));
  }
  if (verdict && verdict !== "calibrated") questions.push(t(`report.question.${verdict}`, calibrationValues));
  if (judgmentAvailable && j.aiCheck.acceptedFlawed > 0) {
    questions.push(t("report.question.acceptedFlawed", { accepted: j.aiCheck.acceptedFlawed, flawed: j.aiCheck.flawed, trust: m.trustInAutomation.value ?? "–" }));
  }
  if (band(m.empowering.value) === "low") questions.push(t("report.question.approval", { value: m.empowering.value! }));
  if (cards) {
    questions.push(t("report.question.cards", { prefer: { literal: cards.prefer[0].name }, reject: { literal: cards.reject[0].name } }));
    if (group && group !== "integrated" && cards.prefer.every((c) => c.pool !== group)) {
      questions.push(t("report.question.cardsBalance", { group: t(`report.group.${group}`) }));
    }
  }
  if (!questions.length) questions.push(t("report.question.consistent"));
  const debriefQuestions: Section = {
    id: "debriefQuestions",
    title: t("report.coach.debriefQuestions.title"),
    kind: "info",
    explanation: explanation("debriefQuestions"),
    blocks: [{ kind: "list", items: questions }],
  };

  const needs: Section = {
    id: "needs",
    title: t("report.coach.needs.title"),
    kind: "measurement",
    explanation: explanation("needs"),
    blocks: [
      ...take(energy, "balance"),
      {
        kind: "table",
        head: [t("report.coach.needs.need"), t("report.coach.needs.satisfied"), t("report.coach.needs.frustrated")],
        rows: NEEDS.map((n) => [t(`report.need.${n}.name`), m.needs[n].satisfaction.value, m.needs[n].frustration.value]),
      },
      scaleNote(),
    ],
  };

  const compass: Section = {
    id: "compass",
    title: t("report.coach.compass.title"),
    kind: "measurement",
    explanation: explanation("compass"),
    blocks: [
      ...take(thinking, "compass"),
      {
        kind: "table",
        head: [t("report.coach.compass.part"), t("report.coach.compass.score"), t("report.coach.compass.axisColumn")],
        rows: COMPASS_PARTS.map((d) => [t(`report.label.${d}`), compassValues[d], t(`report.coach.compass.axes.${d === "ratio" || d === "feeling" ? "judging" : "perceiving"}`)]),
      },
      scaleNote(),
    ],
  };

  const pressure: Section = {
    id: "pressure",
    title: t("report.coach.pressure.title"),
    kind: "measurement",
    explanation: explanation("pressure"),
    blocks: [
      ...take(conflict, "bars"),
      ...(p.underPressure.status === "available"
        ? [
            ...take(conflict, "pressureCourse"),
            {
              kind: "table" as const,
              head: [t("report.coach.pressure.situation"), t("report.coach.pressure.options"), t("report.coach.pressure.most"), t("report.coach.pressure.least"), t("report.coach.pressure.time")],
              rows: p.underPressure.choices.map((x) => [
                x.itemId,
                x.optionCount,
                x.choice ? t(`report.label.style.${x.choice}`) : t("report.coach.pressure.noChoice"),
                x.least ? t(`report.label.style.${x.least}`) : null,
                x.responseTimeMs,
              ]),
            },
            text("report.coach.pressure.note", undefined, "muted"),
          ]
        : [text("report.pressure.notAvailable")]),
      scaleNote(),
    ],
  };

  const values: Section = {
    id: "values",
    title: t("report.coach.values.title"),
    kind: "measurement",
    explanation: explanation("values"),
    blocks: [
      ...take(drivers, "valueCircle"),
      {
        kind: "table",
        head: [t("report.coach.values.value"), t("report.coach.values.choices"), t("report.coach.values.place")],
        rows: m.values.ranking.map((x) => [t(`report.value.${x.value}.full`), x.choices, x.place]),
      },
      text("report.coach.values.note", { answered: m.values.answered, total: m.values.dilemmaCount }, "muted"),
    ],
  };

  const judgmentCoach: Section = {
    id: "judgment",
    title: t("report.coach.judgment.title"),
    kind: "measurement",
    explanation: explanation("judgment"),
    blocks: [
      ...take(judgmentSection, "bars"),
      {
        kind: "keyFigures",
        items: [
          ...judgmentScales.map(([, label, s]) => ({ value: s.value, label: t(`report.label.${label}`) })),
          { value: judgmentAvailable ? j.reflection.correct : null, label: t("report.coach.judgment.figures.reflection", { count: j.reflection.count }) },
          { value: judgmentAvailable ? j.aiCheck.correct : null, label: t("report.coach.judgment.figures.aiCheck", { count: j.aiCheck.count }) },
          { value: judgmentAvailable ? j.aiCheck.acceptedFlawed : null, label: t("report.coach.judgment.figures.accepted", { flawed: j.aiCheck.flawed }) },
          { value: j.calibration.accuracy, label: t("report.coach.judgment.figures.accuracy") },
          { value: j.calibration.confidence, label: t("report.coach.judgment.figures.confidence") },
          { value: j.calibration.difference, label: t("report.coach.judgment.figures.difference") },
        ],
      },
      {
        kind: "table",
        head: ["task", "kindColumn", "outcome", "confidence", "time"].map((k) => t(`report.coach.judgment.${k}`)),
        rows: j.tasks.map((r) => [
          r.itemId,
          t(`report.coach.judgment.kind.${r.task}`),
          t(`report.coach.judgment.${r.correct === null ? "notAnswered" : r.correct ? "right" : "wrong"}`),
          r.confidence,
          r.responseTimeMs,
        ]),
      },
      text("report.coach.judgment.note", undefined, "muted"),
      text("report.coach.judgment.dilemmasTitle"),
      { kind: "list", items: ["outcomes", "priorities", "deal"].map((k) => t(`report.coach.judgment.dilemma.${k}`)) },
      scaleNote(),
    ],
  };

  const cardsCoach: Section = {
    id: "cards",
    label: INTERPRETATION,
    title: t("report.coach.cards.title"),
    kind: "interpretation",
    explanation: explanation("cards"),
    blocks: cards
      ? [{ kind: "cards", prefer: cards.prefer, reject: cards.reject }, text("report.coach.cards.note", undefined, "muted")]
      : [text("report.cards.notDone")],
  };

  const evidence: Section = {
    id: "evidence",
    title: t("report.coach.evidence.title"),
    kind: "info",
    explanation: explanation("evidence"),
    blocks: [text("report.coach.evidence.note", undefined, "muted"), { kind: "evidence", rows: evidenceRows(register) }],
  };

  const rules: Section = {
    id: "rules",
    title: t("report.coach.rules.title"),
    kind: "info",
    explanation: explanation("rules"),
    blocks: [
      {
        kind: "list",
        items: [
          t("report.rule.scale", { low: BAND_LOW, high: BAND_HIGH }),
          t("report.rule.reflex", { margin: REFLEX_DEVIATION }),
          t("report.rule.needs", { source: SOURCE_THRESHOLD, leak: LEAK_THRESHOLD }),
          t("report.rule.values"),
          t("report.rule.balance", { margin: BALANCE_MARGIN }),
          t("report.rule.compass", { balance: COMPASS_BALANCE, difference: COMPASS_DIFFERENCE }),
          t("report.rule.judgment", { minimum: MIN_JUDGMENT_TASKS, margin: CALIBRATION_MARGIN }),
          t("report.rule.cards"),
        ],
      },
    ],
  };

  const provenance: Section = {
    id: "provenance",
    title: t("report.coach.provenance.title"),
    kind: "info",
    explanation: explanation("provenance"),
    blocks: [
      {
        kind: "table",
        head: [t("report.coach.provenance.what"), t("report.coach.provenance.value")],
        rows: [
          [t("report.coach.provenance.session"), p.sessionId],
          [t("report.coach.provenance.scoringVersion"), p.scoringVersion],
          [t("report.coach.provenance.itemset"), p.itemsetVersion],
          [t("report.coach.provenance.timeLimits"), t(p.timeLimits ? "report.yes" : "report.no")],
        ],
      },
    ],
  };

  return {
    meta: { sessionId: p.sessionId, scoringVersion: p.scoringVersion, itemsetVersion: p.itemsetVersion, timeLimits: p.timeLimits },
    participant: [summary, orientation, energy, thinking, drivers, conflict, judgmentSection, archetypes, doesNotSay],
    coach: [readingGuide, keyFigures, quality, debriefQuestions, needs, compass, pressure, values, judgmentCoach, cardsCoach, evidence, rules, provenance],
  };
}

const COMPONENTS: [string, (i: Item) => boolean][] = [
  ["agency", (i) => i.subscale === "agency"],
  ["communion", (i) => i.subscale === "communion"],
  ["extraversion", (i) => i.subscale === "extraversion"],
  ["needs", (i) => /^(sat|fr)[ACR]$/.test(i.subscale ?? "")],
  ["conflictAtRest", (i) => i.format === "likert" && (STYLES as string[]).includes(i.subscale ?? "")],
  ["ratio", (i) => i.subscale === "rational"],
  ["feeling", (i) => i.subscale === "experiential"],
  ["intuition", (i) => i.subscale === "intuition"],
  ["realism", (i) => i.subscale === "realism"],
  ["values", (i) => i.format === "dilemma" && !!i.option_a?.value],
  ["careOnFailure", (i) => i.format === "dilemma" && !!i.option_a?.pool],
  ["trustInAutomation", (i) => i.subscale === "trust_automation"],
  ["learningOrientation", (i) => i.subscale === "learning"],
  ["empowering", (i) => i.subscale === "empowering"],
  ["reflex", (i) => i.format === "image_choice"],
  ["underPressure", (i) => i.format === "vignette"],
  ["reflection", (i) => i.task === "reflection"],
  ["aiCheck", (i) => i.task === "ai_check"],
  ["cards", (i) => i.format === "card_sort"],
];

/** Per component the weakest evidence level in the register, on each of the three levels. */
function evidenceRows(register: ItemRegister): EvidenceRow[] {
  const weakest = (levels: EvidenceLevel[]) => levels.reduce((a, b) => (EVIDENCE_LEVELS.indexOf(b) > EVIDENCE_LEVELS.indexOf(a) ? b : a));
  return COMPONENTS.flatMap(([id, belongs]) => {
    const items = register.items.filter(belongs);
    if (!items.length) return [];
    const method = weakest(items.map((i) => i.evidence.method));
    return [{
      component: t(`report.component.${id}`),
      construct: weakest(items.map((i) => i.evidence.construct)),
      method,
      item: weakest(items.map((i) => i.evidence.item)),
      count: items.length,
      use: !items.every(isMeasurable) ? "interpretation" : method === "experimental" ? "indication" : "measurement",
    }];
  });
}
