/**
 * Builds the printable card set from the item register and the illustrations in public/cards.
 *
 *   node scripts/cards/print.mjs            (writes to dist/cards)
 *
 * Output:
 * - cards-print-shop.pdf: one card per page, trim size 90 x 130 mm with 3 mm bleed and crop marks.
 *   Pages 1 to 8 are the fronts, page 9 is the back (the same for every card).
 * - cards-a4.pdf: for an office printer. Two A4 pages with four fronts each and one A4 page with four backs,
 *   with cut marks. Print the back page on the reverse of both front pages.
 * - png/<card>.png: each illustration at 1600 x 2000 px, for slides and other uses.
 *
 * The PDFs are vector and in RGB. A print shop converts to CMYK; ask for a proof, because the greens shift.
 * Text is in English by default: pass a language code for another language, for example "ar" (writes to dist/cards-ar).
 */
import { chromium } from "playwright";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const language = process.argv[2] ?? "en";
const out = resolve(root, language === "en" ? "dist/cards" : `dist/cards-${language}`);

const register = JSON.parse(await readFile(resolve(root, "content/item-register.json"), "utf8"));
const messages = JSON.parse(await readFile(resolve(root, `src/i18n/messages/${language}.json`), "utf8"));
const cards = register.items.find((i) => i.format === "card_sort").cards;
const text = (localized) => localized[language] ?? localized.en;

const file = (name) => name.replace(/^card-/, "") + ".svg";
const svg = Object.fromEntries(await Promise.all(cards.map(async (c) => [c.id, await readFile(resolve(root, "public/cards", file(c.image)), "utf8")])));
const b64 = async (path) => (await readFile(resolve(root, path))).toString("base64");
const font = await b64("public/fonts/InterVariable.woff2");
const arabic = { 400: await b64("public/fonts/IBMPlexSansArabic-Regular.woff2"), 700: await b64("public/fonts/IBMPlexSansArabic-Bold.woff2") };
const rtl = language === "ar";
const logo = await b64("public/brand/logo-reversed.webp");

// Trim size and bleed in millimetres.
const W = 90, H = 130, BLEED = 3;

const css = `
@font-face { font-family: "Inter"; font-weight: 100 900; src: url(data:font/woff2;base64,${font}) format("woff2"); }
@font-face { font-family: "IBM Plex Sans Arabic"; font-weight: 400; src: url(data:font/woff2;base64,${arabic[400]}) format("woff2"); }
@font-face { font-family: "IBM Plex Sans Arabic"; font-weight: 700; src: url(data:font/woff2;base64,${arabic[700]}) format("woff2"); }
* { box-sizing: border-box; margin: 0; }
body { font-family: ${rtl ? '"IBM Plex Sans Arabic", ' : ""}"Inter", sans-serif; color: #0B2038; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.face { position: relative; width: ${W + 2 * BLEED}mm; height: ${H + 2 * BLEED}mm; overflow: hidden; }
.front { background: #F7F5EF; }
.front .inner { position: absolute; inset: ${BLEED}mm; padding: 6mm 6mm 5mm; display: flex; flex-direction: column; }
.front .art { width: 78mm; height: 97.5mm; border-radius: 3mm; overflow: hidden; }
.front .art svg { display: block; width: 100%; height: 100%; }
.front h2 { font-size: 15pt; font-weight: 700; letter-spacing: ${rtl ? "0" : "-0.01em"}; margin-top: 3.2mm; line-height: 1.1; }
.front .qualities { display: flex; gap: 6mm; margin-top: 1.8mm; font-size: 8.5pt; line-height: 1.25; }
.front .qualities div { border-inline-start: 0.7mm solid #117568; padding-inline-start: 1.6mm; }
.front .qualities span { display: block; font-size: 6.5pt; color: #26384A; }
.back { background: linear-gradient(120deg, #06172B 0%, #0B2038 52%, #0D3153 100%); color: #FFFFFF; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 5mm; }
.back img { width: 46mm; height: auto; }
.back p { font-size: 11pt; font-weight: 600; letter-spacing: 0.01em; }
.back .rule { width: 18mm; height: 0.7mm; background: #3AB77E; }
.back .frame { position: absolute; inset: ${BLEED + 5}mm; border: 0.35mm solid rgba(197, 236, 255, 0.45); border-radius: 3mm; }
`;

const front = (c) => `<div class="face front" dir="${rtl ? "rtl" : "ltr"}"><div class="inner">
  <div class="art">${svg[c.id]}</div>
  <h2>${text(c.name)}</h2>
  <div class="qualities">
    <div><span>${messages.session.cards.inner}</span>${text(c.inner)}</div>
    <div><span>${messages.session.cards.outer}</span>${text(c.outer)}</div>
  </div>
</div></div>`;
const back = `<div class="face back"><div class="frame"></div><img src="data:image/webp;base64,${logo}" alt="xlrAID"><div class="rule"></div><p>${messages.app.name}</p></div>`;

/** Crop marks at the four corners of the trim box, drawn in the margin around a face placed at (x, y) mm. */
function marks(x, y) {
  const l = 4, gap = 1.5, t = [x + BLEED, x + BLEED + W], u = [y + BLEED, y + BLEED + H];
  const lines = [];
  for (const tx of t) for (const [y1, y2] of [[y - gap - l, y - gap], [y + H + 2 * BLEED + gap, y + H + 2 * BLEED + gap + l]]) lines.push([tx, y1, tx, y2]);
  for (const uy of u) for (const [x1, x2] of [[x - gap - l, x - gap], [x + W + 2 * BLEED + gap, x + W + 2 * BLEED + gap + l]]) lines.push([x1, uy, x2, uy]);
  return lines.map(([x1, y1, x2, y2]) => `<line x1="${x1}mm" y1="${y1}mm" x2="${x2}mm" y2="${y2}mm" stroke="#000" stroke-width="0.2mm"/>`).join("");
}

function page(width, height, faces) {
  const placed = faces.map(({ html, x, y }) => `<div style="position:absolute;left:${x}mm;top:${y}mm">${html}</div>`).join("");
  const crop = `<svg style="position:absolute;inset:0;width:${width}mm;height:${height}mm">${faces.map(({ x, y }) => marks(x, y)).join("")}</svg>`;
  return `<section style="position:relative;width:${width}mm;height:${height}mm;page-break-after:always;overflow:hidden">${placed}${crop}</section>`;
}

const browser = await chromium.launch();
await mkdir(resolve(out, "png"), { recursive: true });

async function pdf(name, width, height, pages) {
  const p = await browser.newPage();
  await p.setContent(`<style>${css} @page { size: ${width}mm ${height}mm; margin: 0; }</style>${pages.join("")}`);
  await p.evaluate(() => document.fonts.ready);
  await p.pdf({ path: resolve(out, name), width: `${width}mm`, height: `${height}mm`, printBackground: true });
  await p.close();
}

// Print shop: one face per page, with 8 mm around the bleed for the crop marks.
const M = 8, PW = W + 2 * BLEED + 2 * M, PH = H + 2 * BLEED + 2 * M;
await pdf("cards-print-shop.pdf", PW, PH, [...cards.map((c) => page(PW, PH, [{ html: front(c), x: M, y: M }])), page(PW, PH, [{ html: back, x: M, y: M }])]);

// A4: four faces per page, two by two, with the bleeds touching so that one cut separates two cards.
const FW = W + 2 * BLEED, FH = H + 2 * BLEED, X0 = (210 - 2 * FW) / 2, Y0 = (297 - 2 * FH) / 2;
const grid = (faces) => page(210, 297, faces.map((html, i) => ({ html, x: X0 + (i % 2) * FW, y: Y0 + Math.floor(i / 2) * FH })));
await pdf("cards-a4.pdf", 210, 297, [grid(cards.slice(0, 4).map(front)), grid(cards.slice(4).map(front)), grid([back, back, back, back])]);

// Illustrations as PNG.
const shot = await browser.newPage({ viewport: { width: 400, height: 500 }, deviceScaleFactor: 4 });
for (const c of cards) {
  await shot.setContent(`<style>body{margin:0}svg{display:block;width:400px;height:500px}</style>${svg[c.id]}`);
  await shot.screenshot({ path: resolve(out, "png", file(c.image).replace(".svg", ".png")) });
}
await browser.close();
await writeFile(resolve(out, "README.txt"), `${messages.app.name}: card set (${language})

cards-print-shop.pdf  One card per page. Trim size ${W} x ${H} mm, ${BLEED} mm bleed, crop marks. Pages 1-8 fronts, page 9 back.
                      Suggested stock: 350 g/m2 coated card, matt lamination, rounded corners 3 mm.
cards-a4.pdf          For an office printer on A4. Pages 1-2: fronts. Page 3: backs; print it on the reverse of pages 1 and 2.
                      Cut along the marks. Print at 100% ("actual size"), not "fit to page".
png/                  Each illustration, 1600 x 2000 px.

Colours are RGB. A print shop converts to CMYK: ask for a proof, the greens can shift.
The cards are for a conversation with a coach. They are not scored.
`);
console.log(`Cards built: ${out}`);
