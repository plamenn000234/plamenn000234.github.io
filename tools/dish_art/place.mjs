// Gives dishes a drawing by name, in app/src/core/dishArtNames.ts:   node tools/dish_art/place.mjs LIST.txt
// A line of LIST is "drawing: dish|dish": the name of a card up to its first " · ", any case and accents; the beginning is enough when only one card begins so.
// Names with no card yet are left out and printed. Then: node tools/dish_art/card_table.mjs, and the tests dishArt and cardArt in app/.
import { createRequire } from "node:module";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = fileURLToPath(new URL("../../", import.meta.url)), file = join(root, "app/src/core/dishArtNames.ts");
const { buildSync } = createRequire(join(root, "app/node_modules/vite/package.json"))("esbuild");
const dir = mkdtempSync(join(tmpdir(), "place-"));
buildSync({ stdin: { contents: 'export { NAMES } from "./dishArtNames"; export { key, splitName } from "./util";', resolveDir: join(root, "app/src/core"), loader: "ts" }, bundle: true, format: "esm", outfile: join(dir, "a.mjs"), define: { "import.meta.env": "{}" } });
const { NAMES, key, splitName } = await import(pathToFileURL(join(dir, "a.mjs")));
rmSync(dir, { recursive: true });

const cards = new Set(JSON.parse(readFileSync(join(root, "index.json"), "utf8")).r.map((a) => key(splitName(a[1])[0])));
const want = new Map();
for (const line of readFileSync(process.argv[2], "utf8").split("\n")) {
  const i = line.indexOf(": "); if (i < 0) continue;
  const art = line.slice(0, i); if (!existsSync(join(root, "img/dish", art + ".webp"))) { console.log("no drawing:", art); continue; }
  for (const name of line.slice(i + 2).split("|")) {
    const k = key(name.trim()), near = cards.has(k) ? [k] : [...cards].filter((c) => c.startsWith(k));
    if (near.length === 1) want.set(near[0], art); else console.log("no card:", name, near.length ? `(${near.slice(0, 4).join(" / ")})` : "");
  }
}
const all = Object.fromEntries(Object.entries(NAMES).map(([art, l]) => [art, l.split("|").filter((k) => !want.has(k))]));
for (const [k, art] of want) (all[art] ||= []).push(k);
const src = readFileSync(file, "utf8"), from = src.indexOf("export const NAMES"), to = src.indexOf("\n};", from) + 3;
const rows = Object.entries(all).filter(([, l]) => l.length).map(([art, l]) => `  ${/^\w+$/.test(art) ? art : JSON.stringify(art)}: ${JSON.stringify(l.join("|"))},`);
writeFileSync(file, src.slice(0, from) + "export const NAMES: Record<string, string> = {\n" + rows.join("\n") + "\n};" + src.slice(to));
console.log(want.size, "placed");
