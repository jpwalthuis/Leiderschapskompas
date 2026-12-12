/**
 * Builds dist/demo.html: one standalone HTML file with the real session (React, engine, item register, house style).
 * Usage: npm run demo
 *
 * The Inter font, the xlrAID wordmark and the card photos (all from public/) are embedded,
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

// Embed the fonts from public/fonts: the demo has no server that serves public/.
let css = await readFile(resolve(root, "src/app/globals.css"), "utf8");
for (const name of await readdir(resolve(root, "public/fonts"))) {
  if (!name.endsWith(".woff2")) continue;
  const data = (await readFile(resolve(root, "public/fonts", name))).toString("base64");
  css = css.split(`url("/fonts/${name}")`).join(`url(data:font/woff2;base64,${data})`);
}
if (css.includes('"/fonts/')) throw new Error("Not every font was embedded.");
// Embed the card photos from public/cards: the demo has no server that serves public/.
let script = js.outputFiles[0].text;
for (const name of await readdir(resolve(root, "public/cards")).catch(() => [])) {
  const data = (await readFile(resolve(root, "public/cards", name))).toString("base64");
  const type = name.endsWith(".svg") ? "image/svg+xml" : "image/jpeg";
  script = script.split(`"/cards/${name}"`).join(`"data:${type};base64,${data}"`);
}
if (script.includes('"/cards/')) throw new Error("Not all card photos were embedded.");
for (const name of await readdir(resolve(root, "public/brand"))) {
  const data = (await readFile(resolve(root, "public/brand", name))).toString("base64");
  script = script.split(`"/brand/${name}"`).join(`"data:image/webp;base64,${data}"`);
}
if (script.includes('"/brand/')) throw new Error("The wordmark was not embedded.");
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
