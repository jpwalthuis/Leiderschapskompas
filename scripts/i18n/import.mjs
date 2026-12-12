/**
 * Imports a filled-in translation file (made by scripts/i18n/export.mjs) into the app.
 *
 *   node scripts/i18n/import.mjs ar content/translations/ar.json
 *
 * It writes src/i18n/messages/<language>.json and adds the language to every participant text in the item register.
 * The file is checked first and nothing is written if a check fails: every text present and for the current item
 * version, English unchanged, placeholders and numbers intact, Western digits, no markup and no hidden direction marks.
 */
import { readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const [language, path] = process.argv.slice(2);
if (!language || !path) throw new Error("Usage: node scripts/i18n/import.mjs <language> <file>");

const file = JSON.parse(await readFile(resolve(root, path), "utf8"));
const en = JSON.parse(await readFile(resolve(root, "src/i18n/messages/en.json"), "utf8"));
const registerPath = resolve(root, "content/item-register.json");
const register = JSON.parse(await readFile(registerPath, "utf8"));

const byId = new Map(file.entries.map((e) => [e.id, e]));
const problems = [];
const numbers = (s) => (s.match(/\d+(?:[.,]\d+)?/g) ?? []).map((n) => n.replace(",", ".")).sort().join(" ");
const placeholders = (s) => (s.match(/\{[^{}]*\}/g) ?? []).sort().join(" ");

/** The translation for one English text, after checks. */
function take(id, english) {
  const entry = byId.get(id);
  if (!entry) return problems.push(`${id}: missing (the item may have a newer version than the file)`), "";
  byId.delete(id);
  // Kept exactly as written: a list separator ends in a space.
  const text = typeof entry[language] === "string" ? entry[language] : "";
  if (!text.trim()) problems.push(`${id}: empty`);
  if (entry.en !== english) problems.push(`${id}: the English text differs from the app`);
  if (placeholders(text) !== placeholders(english)) problems.push(`${id}: placeholders differ`);
  if (numbers(text) !== numbers(english)) problems.push(`${id}: numbers differ`);
  if (/[٠-٩۰-۹]/.test(text)) problems.push(`${id}: Eastern Arabic digits`);
  if (/[‎‏‪-‮⁦-⁩]/.test(text) || /[\u0000-\u0008]/.test(text)) problems.push(`${id}: hidden direction or control characters`);
  if (/<[a-zA-Z/]|https?:\/\/|javascript:/.test(text)) problems.push(`${id}: markup or a link`);
  return text;
}

// Interface texts, in the key order of the English file.
const translate = (node, key) =>
  Object.fromEntries(
    Object.entries(node).map(([k, v]) => {
      const id = key ? `${key}.${k}` : k;
      if (v && typeof v === "object") return [k, translate(v, id)];
      return [k, typeof v === "string" && v.trim() ? take(`ui:${id}`, v) : v];
    }),
  );
const messages = translate(en, "");

// Participant texts in the item register.
for (const item of register.items) {
  const base = `item:${item.id}@${item.version}`;
  const set = (field, value) => {
    if (value?.en) value[language] = take(`${base}:${field}`, value.en);
  };
  set("word", item.word);
  set("source", item.source);
  set("text", item.text);
  set("question", item.question);
  if (item.option_a) set("option_a", item.option_a.text);
  if (item.option_b) set("option_b", item.option_b.text);
  for (const [k, v] of Object.entries(item.options ?? {})) set(`options.${k}`, v.text ?? v);
  for (const c of item.cards ?? []) for (const f of ["name", "inner", "outer", "description"]) set(`cards.${c.id}.${f}`, c[f]);
}
for (const id of byId.keys()) problems.push(`${id}: not a text of the app`);

if (problems.length) {
  console.error(`Not imported: ${problems.length} problem(s).\n` + problems.slice(0, 40).join("\n"));
  process.exit(1);
}
if (!register.languages.includes(language)) register.languages.push(language);
await writeFile(resolve(root, `src/i18n/messages/${language}.json`), JSON.stringify(messages, null, 2) + "\n");
await writeFile(registerPath, JSON.stringify(register, null, 2) + "\n");
console.log(`Imported ${file.entries.length} texts for "${language}".`);
