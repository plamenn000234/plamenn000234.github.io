// Size budget for what every phone downloads (run in CI after the build): files cannot grow unnoticed.
// Raise a limit on purpose, in the same change that needs it, and say why in the commit.
import { readFileSync, statSync, readdirSync } from "fs";
const V3 = new URL("../../v3/", import.meta.url).pathname;
const LIMITS = { "fuego-": 1_200_000, "ui-": 200_000, "rive-": 2_600_000 }; // .riv files and the Rive WASM, bytes
// everything the offline cache saves on the first start, bytes. 08.12: 10 -> 10.5 MB after main grew by 0.33 MB
// (index.json with the new cards, the engraved icons file from #207); Rive adds 1.3 MB of that on this branch.
// 09.12: 10.5 -> 11 MB for the own engraving of each collection (48 now + 14 to come, ~9 KB each).
// 09.12: 11 -> 7.5 MB: the Rive runtime and .riv files (4.1 MB) are no longer saved at install, only on first use.
// 25.12: 7.5 -> 7.7 MB for the last 15 sets of the 52 weeks (~120 KB of text, ~40 KB on the wire; the whole cache is 3.8 MB on the wire).
// 25.12: 7.7 -> 7.8 MB for 23 more home breakfasts, lunch-box dishes and sweets (~45 KB of text, ~12 KB on the wire).
// 25.12: 7.8 -> 8.2 MB for single home dinners (fish, plant protein) and more breakfasts, sides and sweets: text only, ~2 KB per recipe, a third of it on the wire.
// 25.12: 8.2 -> 8 MB: the Spanish words (0.4 MB) are saved only where the app speaks Spanish.
// 01.01.2027: 8 -> 8.2 MB for 32 quick dinners (~70 KB of text), until the home recipes load on their own and not with the first start.
// 02.01.2027: 8.2 -> 7 MB: the PDF library and the texts and pictures of the lessons (1.4 MB) are saved right after the first start and no longer hold it up.
const SHELL_MAX = 7_000_000, LATER_MAX = 1_700_000;
let bad = 0;
for (const f of readdirSync(V3 + "assets")) {
  for (const [pre, max] of Object.entries(LIMITS)) {
    if (f.startsWith(pre) && /\.(riv|wasm)$/.test(f)) { const n = statSync(V3 + "assets/" + f).size; if (n > max) { bad++; console.log(`over budget: ${f} ${n} > ${max}`); } }
  }
}
const sw = readFileSync(V3 + "sw.js", "utf8"), list = (n) => JSON.parse(sw.match(new RegExp("const " + n + " = (\\[.*?\\]);"))[1]);
const size = (l) => l.reduce((s, u) => s + statSync(V3 + (u === "./" ? "index.html" : u)).size, 0);
const total = size(list("SHELL")), after = size(list("LATER"));
console.log(`offline cache on first start: ${(total / 1e6).toFixed(2)} MB (limit ${SHELL_MAX / 1e6} MB)`);
console.log(`saved right after it: ${(after / 1e6).toFixed(2)} MB (limit ${LATER_MAX / 1e6} MB)`);
if (total > SHELL_MAX || after > LATER_MAX) bad++;
process.exit(bad ? 1 : 0);
