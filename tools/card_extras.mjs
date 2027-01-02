// What the website adds to a recipe at build time, from the app's own rules: which ingredients each step uses, and which cards are close.
// node tools/card_extras.mjs  ->  JSON on stdout: {"u": {card id: [[line, line…] per step]}, "h": {home dish id: the same, and a last list for the evening}, "s": {card id: [near ids]}, "k": {card id: 1-4, how well the dish is known by name}}
// Lines are counted over the whole card without the "Yield" lines, as the page lists them. Needs Node 22.18+ (reads the .ts file as it is).
import { readFileSync, readdirSync } from "node:fs";
import { registerHooks } from "node:module";
import { cardUses } from "../app/src/core/stepUse.ts";
// known.ts needs one small function of util.ts, which brings half of the app with it
const FOLD = "data:text/javascript," + encodeURIComponent(readFileSync(new URL("../app/src/core/util.ts", import.meta.url), "utf8").match(/export const fold = [\s\S]*?;\n/)[0].replace("s: unknown", "s"));
registerHooks({ resolve: (to, from, next) => (to === "./util" ? { url: FOLD, shortCircuit: true } : next(to, from)) });
const { knownScore } = await import("../app/src/core/known.ts");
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
  // what is done on the evening is read as one more step, so the sour cream of a soup does not end up in step 1
  h[d.id] = lines([["", [], d.i.map((x) => [x.n[0], x.g]), [...d.s.map((x) => x[0]), d.e?.[0] || ""]]]);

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
// What a dish is called says as much as what is in it: a burger is close to a burger. Rare words of the name weigh more, the line under the name half.
const STOP = new Set("with and the of for from in on a la le les de di da del al au aux alla style tray mini".split(" "));
const words = (x) => same({ t: x }).split(" ").map((w) => w.replace(/(ie|e)?s$/, "")).filter((w) => w.length > 2 && !STOP.has(w));
const wc = new Map(), wby = new Map();
for (const r of R) {
  const [a, ...b] = r.t.split(" · "), m = new Map();
  for (const w of words(b.join(" "))) m.set(w, 0.4);
  for (const w of words(a)) m.set(w, 1);
  r.n = m; for (const w of m.keys()) wc.set(w, (wc.get(w) || 0) + 1);
}
R.forEach((r, i) => {
  let len = 0; for (const [w, k] of r.n) { const v = k * Math.log(N / wc.get(w)); r.n.set(w, v); len += v * v; }
  len = Math.sqrt(len) || 1; for (const [w, v] of r.n) { r.n.set(w, v / len); if (!wby.has(w)) wby.set(w, []); wby.get(w).push([i, v / len]); }
});
const vers = new Map(), base = (r) => same({ t: r.t.split(" · ")[0] }); for (const r of R) vers.set(base(r), (vers.get(base(r)) || 0) + 1);
const k = {}; for (const r of json("index.json").r) { const v = knownScore(r[1], vers.get(same({ t: r[1].split(" · ")[0] })) || 1); if (v) k[r[0]] = v; }
let pop = {}; try { json("tools/site-data/popular.json").ids.forEach((id) => { pop[id] = 1; }); } catch {}
const dot = new Float64Array(N), called = new Float64Array(N);
R.forEach((r, i) => {
  dot.fill(0); for (const [p, w] of r.w) for (const [j, v] of by.get(p)) dot[j] += w * v;
  called.fill(0); for (const [w, a] of r.n) for (const [j, b] of wby.get(w)) called[j] += a * b;
  const hits = [];
  for (let j = 0; j < N; j++) {
    const x = R[j]; if (!dot[j] || j === i || x.diet < r.diet) continue;
    let v = dot[j] / (r.len * x.len) + 0.6 * called[j] + (pop[x.id] ? 0.03 : 0) + 0.02 * (k[x.id] || 0);
    if (r.tg[1] >= 0 && x.tg[1] === r.tg[1]) v += 0.08;
    if (r.tg[2] >= 0 && x.tg[2] === r.tg[2]) v += 0.06;
    if (x.tg[0] !== r.tg[0]) v *= 0.6;
    if (v > 0.2) hits.push([v, x]);
  }
  hits.sort((a, b) => b[0] - a[0]);
  const names = new Set([same(r)]), out = [];
  for (const [, x] of hits) { const k = same(x); if (names.has(k)) continue; names.add(k); out.push(x.id); if (out.length === 16) break; }
  if (out.length) s[r.id] = out;
});
process.stdout.write(JSON.stringify({ u, h, s, k }));
