// What the website adds to a recipe at build time, from the app's own rules: which ingredients each step uses, and which cards are close.
// node tools/card_extras.mjs  ->  JSON on stdout: {"u": {card id: [[line, line…] per step]}, "h": {home dish id: the same}, "s": {card id: [near ids]}}
// Lines are counted over the whole card without the "Yield" lines, as the page lists them. Needs Node 22.18+ (reads the .ts file as it is).
import { readFileSync, readdirSync } from "node:fs";
import { cardUses } from "../app/src/core/stepUse.ts";
const root = new URL("..", import.meta.url), json = (f) => JSON.parse(readFileSync(new URL(f, root), "utf8"));
const isYield = (n) => /^(cooked |total )?yield/i.test(n);

/** What no step names is left out here: the page shows the whole list anyway. */
function lines(c) {
  let n = 0; const at = c.map(([, , items]) => items.map(([name]) => (isYield(name) ? -1 : n++)));
  return cardUses(c).flatMap((steps) => steps.map(({ use }) => use.map((x) => { const [i, k] = x.key.split(":"); return at[i][k]; }).sort((a, b) => a - b)));
}
const u = {}, h = {}, s = {};
for (const f of readdirSync(new URL("r/", root))) if (f.endsWith(".json")) for (const [id, d] of Object.entries(json("r/" + f))) if (d.c) u[id] = lines(d.c);
for (const d of [...json("tools/site-data/sets.json").flatMap((x) => x.dishes), ...json("tools/site-data/home-more.json")])
  h[d.id] = lines([["", [], d.i.map((x) => [x.n[0], x.g]), d.s.map((x) => x[0])]]);

// The same sums as app/src/core/similar.ts, over all pairs at once: the main products in common, the same course and cuisine first.
const R = json("index.json").r.map((a) => ({ id: a[0], t: a[1], g: a[10] || [], diet: a[11] || 0, tg: a[12] || [-1, -1, -1] })).filter((r) => r.g.length), N = R.length;
const count = new Map(); for (const r of R) for (const [p] of r.g) count.set(p, (count.get(p) || 0) + 1);
const by = new Map();
R.forEach((r, i) => {
  const sum = r.g.reduce((a, l) => a + l[1], 0) || 1; let len = 0;
  r.w = r.g.map(([p, g]) => { const w = Math.log(N / count.get(p)) * Math.sqrt(g / sum); len += w * w; return [p, w]; });
  r.len = Math.sqrt(len) || 1; for (const [p, w] of r.w) { if (!by.has(p)) by.set(p, []); by.get(p).push([i, w]); }
});
const same = (r) => r.t.replace(/&/g, "and").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const dot = new Float64Array(N);
R.forEach((r, i) => {
  dot.fill(0); for (const [p, w] of r.w) for (const [j, v] of by.get(p)) dot[j] += w * v;
  const hits = [];
  for (let j = 0; j < N; j++) {
    const x = R[j]; if (!dot[j] || j === i || x.diet < r.diet) continue;
    let v = dot[j] / (r.len * x.len);
    if (r.tg[1] >= 0 && x.tg[1] === r.tg[1]) v += 0.08;
    if (r.tg[2] >= 0 && x.tg[2] === r.tg[2]) v += 0.06;
    if (x.tg[0] !== r.tg[0]) v *= 0.6;
    if (v > 0.17) hits.push([v, x]);
  }
  hits.sort((a, b) => b[0] - a[0]);
  const names = new Set([same(r)]), out = [];
  for (const [, x] of hits) { const k = same(x); if (names.has(k)) continue; names.add(k); out.push(x.id); if (out.length === 16) break; }
  if (out.length) s[r.id] = out;
});
process.stdout.write(JSON.stringify({ u, h, s }));
