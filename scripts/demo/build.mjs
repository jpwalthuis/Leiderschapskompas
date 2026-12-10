/**
 * Builds dist/demo.html: one standalone HTML file with the real session (React, engine, item register, house style).
 * Usage: npm run demo
 *
 * The Cardo font (from @fontsource/cardo) and the card photos (from public/cards) are embedded,
 * so the demo loads no external resources.
 */
import { build } from "esbuild";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const out = resolve(root, "dist/demo.html");

const js = await build({
  entryPoints: [resolve(root, "scripts/demo/main.tsx")],
  bundle: true,
  minify: true,
  format: "iife",
  platform: "browser",
  target: "es2020",
  jsx: "automatic",
  tsconfig: resolve(root, "tsconfig.json"),
  define: { "process.env.NODE_ENV": '"production"' },
  logLevel: "warning",
  write: false,
});

async function font(weight) {
  const path = resolve(root, `node_modules/@fontsource/cardo/files/cardo-latin-${weight}-normal.woff2`);
  const data = (await readFile(path)).toString("base64");
  return `@font-face{font-family:"Cardo";font-style:normal;font-weight:${weight};font-display:swap;src:url(data:font/woff2;base64,${data}) format("woff2")}`;
}

const css = (await readFile(resolve(root, "src/app/globals.css"), "utf8")) + (await font(400)) + (await font(700));
// Embed the card photos from public/cards: the demo has no server that serves public/.
let script = js.outputFiles[0].text;
for (const name of await readdir(resolve(root, "public/cards"))) {
  const data = (await readFile(resolve(root, "public/cards", name))).toString("base64");
  script = script.split(`"/cards/${name}"`).join(`"data:image/jpeg;base64,${data}"`);
}
if (script.includes('"/cards/')) throw new Error("Not all card photos were embedded.");
script = script.replace(/<\/script/gi, "<\\/script");

const html = `<title>Leadership Compass demo</title>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="claude:viewport-fit-sides" content="cover">
<style>${css}</style>
<div id="app"></div>
<script>${script}</script>
`;

await mkdir(dirname(out), { recursive: true });
await writeFile(out, html);
console.log(`Demo built: ${out} (${Math.round(html.length / 1024)} kB)`);
