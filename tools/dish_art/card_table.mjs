// Writes tools/site-data/card-art.json: which drawing (img/dish, 640 px in tools/site-data/card-art or home-art) stands for a card, a collection, a holiday and a lesson.
// The rules are the app's own (app/src/core/dishArt.ts and cardArt.ts), so app and site show the same picture. Run again when cards are added:
//   node tools/dish_art/card_table.mjs      (needs npm ci in app/)
import { createRequire } from "node:module";
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { pathToFileURL, fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../", import.meta.url));
const { buildSync } = createRequire(join(root, "app/node_modules/vite/package.json"))("esbuild");
const dir = mkdtempSync(join(tmpdir(), "art-"));
buildSync({ stdin: { contents: 'export * from "./dishArt"; export * from "./cardArt"; export { fold, splitName } from "./util";', resolveDir: join(root, "app/src/core"), loader: "ts" }, bundle: true, format: "esm", outfile: join(dir, "a.mjs"), define: { "import.meta.env": "{}" } });
const { dishArt, folderArt, holidayArt, lessonArt, CHEERS, fold, splitName } = await import(pathToFileURL(join(dir, "a.mjs")));
rmSync(dir, { recursive: true });

const json = (p) => JSON.parse(readFileSync(join(root, p), "utf8"));
const j = json("index.json"), cards = {}, holidays = {};
for (const a of j.r) {
  const [t, s] = splitName(a[1]); let meat = 0, fish = 0;
  for (const [pi, g] of a[10]) { const p = j.products[pi]; if (p[2] === "pcs") continue; if (p[1] === 0) meat += g; else if (p[1] === 1) fish += g; }
  cards[a[0]] = dishArt({ t: fold(t), s: fold(s), folder: j.folders[a[2]][0], tg: a[12] || [-1, -1, -1], meat, fish, diet: a[11], al: a[7] });
}
for (const f of ["seasons", "seasons-more"]) for (const m of readFileSync(join(root, `app/src/core/${f}.ts`), "utf8").matchAll(/\bid: "([a-z-]+)-\d{4}"/g)) holidays[m[1]] = holidayArt(m[1]);
const out = {
  cards, holidays, cheers: CHEERS,
  folders: Object.fromEntries(j.folders.map((f) => [f[1], folderArt(f[0])])),
  lessons: Object.fromEntries(json("learn.json").mods.flatMap((m) => m.L.map((l) => [l.id, lessonArt(l.id)]))),
};
writeFileSync(join(root, "tools/site-data/card-art.json"), JSON.stringify(out).replace(/("(?:cards|folders|holidays|lessons|cheers)":)/g, "\n$1") + "\n");
console.log(Object.keys(cards).length, "cards,", new Set(Object.values(cards)).size, "drawings,", Object.keys(out.folders).length, "collections,", Object.keys(holidays).length, "holidays,", Object.keys(out.lessons).length, "lessons");
