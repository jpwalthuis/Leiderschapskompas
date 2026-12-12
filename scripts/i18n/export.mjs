/**
 * Exports every English text that needs translating into one JSON file for a translator or a translation agent.
 *
 *   node scripts/i18n/export.mjs ar            (writes dist/translation/leadership-compass-ar.json)
 *
 * The file holds the interface texts (src/i18n/messages/en.json) and the participant texts of the item register.
 * Each entry has an id that says where the text goes back, the English text, a note with context, and an empty
 * field for the translation. Nothing in the app reads this file: the import is a later step.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const target = process.argv[2] ?? "ar";
const messages = JSON.parse(await readFile(resolve(root, "src/i18n/messages/en.json"), "utf8"));
const register = JSON.parse(await readFile(resolve(root, "content/item-register.json"), "utf8"));

const entries = [];
const placeholders = (text) => [...new Set(text.match(/\{[a-zA-Z]+\}/g) ?? [])];
function add(id, group, en, note) {
  if (typeof en !== "string" || !en.trim()) return;
  const p = placeholders(en);
  entries.push({ id, group, en, ...(p.length ? { placeholders: p } : {}), ...(note ? { note } : {}), [target]: "" });
}

// 1. Interface and report texts.
const UI_NOTES = {
  "app": "Product and owner. The product name and xlrAID stay in Latin script.",
  "start": "Start page.",
  "session.welcome": "First screen of the test.",
  "session.intro": "Introduction before each of the five phases.",
  "session.imageChoice": "Phase 1: a word and two images, chosen quickly.",
  "session.statement": "Phase 2: statements rated on a five-point scale.",
  "session.dilemma": "Phase 2: a choice between two options.",
  "session.vignette": "Phase 3: a conflict situation under time pressure.",
  "session.judgment": "Phase 4: tasks with a right answer, followed by a confidence rating.",
  "session.cards": "Phase 5: the card exercise.",
  "session.end": "Last screen of the test.",
  "report.ui": "Labels and buttons of the report.",
  "report.coach": "Coach report: read by the coach, not by the participant.",
  "report.explanation": "Coach report: explanation of a component for the coach. Names of researchers and years stay as they are.",
  "report.question": "Coach report: a question the coach can ask the participant.",
  "report.rule": "Coach report: the rule by which the report draws a conclusion.",
  "report.meaning": "Participant report: what a result could mean. Addressed to the participant; tentative in tone, never a verdict.",
  "report.doesNotSay": "Participant report: what the report does not say.",
  "report": "Participant report.",
};
const uiNote = (key) => UI_NOTES[Object.keys(UI_NOTES).filter((k) => key === k || key.startsWith(k + ".")).sort((a, b) => b.length - a.length)[0]];
(function walk(node, path) {
  for (const [k, v] of Object.entries(node)) {
    const key = path ? `${path}.${k}` : k;
    if (v && typeof v === "object") walk(v, key);
    else add(`ui:${key}`, "interface", v, uiNote(key));
  }
})(messages, "");

// 2. Participant texts in the item register.
const FORMAT_NOTES = {
  image_choice: "Phase 1. One word shown with two abstract images; the participant picks the image that fits. Keep it to one word if possible.",
  likert: "Phase 2. A statement in the first person, rated from 1 ('Does not fit me') to 5 ('Fits me completely'). One idea per statement, plain words.",
  dilemma: "Phase 2. The participant chooses between option A and option B.",
  vignette: "Phase 3. A conflict at work, read under time pressure. The other person has no gender in English; keep that where Arabic allows.",
  judgment: "Phase 4. A task with one right answer. Every number, name and fact must stay exactly as in English, including the deliberate error in an AI summary.",
  card_sort: "Phase 5. A card with a role from the heritage of the Arabian Peninsula. Use the name people in Saudi Arabia would use for this role.",
};
for (const item of register.items) {
  const base = `item:${item.id}@${item.version}`;
  const note = [FORMAT_NOTES[item.format], item.reversed ? "Reverse-keyed: agreeing means LESS of the construct. Keep the direction." : "", `Measures: ${item.construct}.`].filter(Boolean).join(" ");
  const loc = (field, value, extra) => value?.en && add(`${base}:${field}`, "test item", value.en, extra ? `${note} ${extra}` : note);
  loc("word", item.word);
  loc("source", item.source, "This is the source text the AI summary is checked against.");
  loc("text", item.text, item.format === "judgment" && item.source ? "This is the AI summary. One part may deliberately not match the source: do not correct it." : "");
  loc("question", item.question);
  if (item.option_a) loc("option_a", item.option_a.text);
  if (item.option_b) loc("option_b", item.option_b.text);
  for (const [k, v] of Object.entries(item.options ?? {})) loc(`options.${k}`, v.text ?? v, "An answer option.");
  for (const c of item.cards ?? []) {
    loc(`cards.${c.id}.name`, c.name, "Name of the card.");
    loc(`cards.${c.id}.inner`, c.inner, "The card's inward quality: one or two words.");
    loc(`cards.${c.id}.outer`, c.outer, "The card's outward quality: a few words.");
    loc(`cards.${c.id}.description`, c.description, "Description of the card's image for screen readers.");
  }
}

const words = entries.reduce((n, e) => n + e.en.split(/\s+/).filter(Boolean).length, 0);
const file = {
  about: {
    product: "Leadership Compass, a test of personality, leadership and drivers, by xlrAID. Offered in Saudi Arabia.",
    source_language: "en",
    target_language: target,
    exported_at: new Date().toISOString().slice(0, 10),
    scoring_version: (await readFile(resolve(root, "src/scoring/version.ts"), "utf8")).match(/SCORING_VERSION = "([^"]+)"/)[1],
    entries: entries.length,
    words_in_english: words,
  },
  how_to_fill_in: [
    `Write the translation in the "${target}" field of each entry. Change nothing else: ids, English text and notes stay as they are.`,
    "Readers: professionals and managers in Saudi Arabia. Modern Standard Arabic, plain and direct, at a level a non-specialist reads easily. No dialect.",
    "Translate the meaning, not the words. A test item must ask the same thing with the same strength as the English: do not make it stronger, softer, or more socially desirable.",
    "Placeholders in curly brackets, such as {number} or {cards}, are filled in by the app. Keep each one exactly as written; you may move it within the sentence.",
    "Use Western digits (0-9), not Eastern Arabic digits.",
    "Keep in Latin script: xlrAID, Leadership Compass, AI, PDF, names of researchers and years of publication.",
    "Address the participant directly. Prefer wording that does not depend on the reader's gender. Where Arabic forces a choice, use the masculine form as the generic and list the entry ids in your notes, so the owner can decide.",
    "Do not borrow the wording of existing published tests or questionnaires, even where a well-known Arabic version exists. The wording must be our own.",
    "Judgment tasks (ids starting with item:J): keep every number, unit and fact identical. One part of an AI summary may be wrong on purpose. Translate it as it is.",
    "Short labels and buttons must stay short: they are shown on a phone.",
    "If an English text is unclear or does not work in Arabic, translate it as well as you can and explain the problem in your notes with the entry id. Do not leave an entry empty.",
  ],
  terms: {
    "agency": "Getting things done: setting goals, deciding, persevering. A term from psychology; not 'an agency'.",
    "communion": "Connecting with others: care, relationships, belonging. A term from psychology; no religious meaning.",
    "ratio": "Deciding by reasoning and analysis.",
    "realism": "Attention to what is concrete, factual and proven.",
    "self-image": "How the participant describes themselves in the statements.",
    "reflex": "The quick image choice in phase 1.",
    "session": "One sitting of the test.",
    "coach": "The licensed professional who discusses the report with the participant.",
    "interpretation, not measurement": "Fixed label on parts of the report that are not scored. Translate it the same way everywhere.",
    "position on the response scale": "A score from 0 to 100 says where the answers lie on the answer scale; it is not a comparison with other people.",
    "heritage roles": "The eight cards: falconer, caravan leader, desert guide, pearl diver, host, elder, master builder, poet.",
  },
  entries,
};
const out = resolve(root, `dist/translation/leadership-compass-${target}.json`);
await mkdir(dirname(out), { recursive: true });
await writeFile(out, JSON.stringify(file, null, 2) + "\n");
const groups = entries.reduce((m, e) => ({ ...m, [e.group]: (m[e.group] ?? 0) + 1 }), {});
console.log(`Exported ${entries.length} texts, ${words} words: ${out}`, groups);
