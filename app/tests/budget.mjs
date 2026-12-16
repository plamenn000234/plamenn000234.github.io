// Size budget for what every phone downloads (run in CI after the build): files cannot grow unnoticed.
// Raise a limit on purpose, in the same change that needs it, and say why in the commit.
import { readFileSync, statSync, readdirSync } from "fs";
const V3 = new URL("../../v3/", import.meta.url).pathname;
// 16.12: fuego- 1.2 -> 1.7 MB for the vector Fuego (1.58 MB with all its artboards; Plamen approved the model knowing its weight).
const LIMITS = { "fuego-": 1_700_000, "ui-": 200_000, "rive-": 2_600_000 }; // .riv files and the Rive WASM, bytes
// everything the offline cache saves on the first start, bytes. 08.12: 10 -> 10.5 MB after main grew by 0.33 MB
// (index.json with the new cards, the engraved icons file from #207); Rive adds 1.3 MB of that on this branch.
// 09.12: 10.5 -> 11 MB for the own engraving of each collection (48 now + 14 to come, ~9 KB each).
// 09.12: 11 -> 7.5 MB: the Rive runtime and .riv files (4.1 MB) are no longer saved at install, only on first use.
const SHELL_MAX = 7_500_000;
let bad = 0;
for (const f of readdirSync(V3 + "assets")) {
  for (const [pre, max] of Object.entries(LIMITS)) {
    if (f.startsWith(pre) && /\.(riv|wasm)$/.test(f)) { const n = statSync(V3 + "assets/" + f).size; if (n > max) { bad++; console.log(`over budget: ${f} ${n} > ${max}`); } }
  }
}
const sw = readFileSync(V3 + "sw.js", "utf8"), shell = JSON.parse(sw.match(/const SHELL = (\[.*?\]);/)[1]);
const total = shell.reduce((s, u) => s + statSync(V3 + (u === "./" ? "index.html" : u)).size, 0);
console.log(`offline cache on first start: ${(total / 1e6).toFixed(2)} MB (limit ${SHELL_MAX / 1e6} MB)`);
if (total > SHELL_MAX) bad++;
process.exit(bad ? 1 : 0);
