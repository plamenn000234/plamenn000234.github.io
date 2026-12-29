// "Cook something close": what to open after this card. The main products in common, the same course first: a rare product
// (saffron, tamarind) says more than onions or salt, a big share of the plate more than a pinch.
// A vegetarian or vegan card only leads to cards that are at least that.
import type { Recipe } from "./catalog";
import { key } from "./util";
/** "Bagel with Salmon & Cream Cheese" and "… and Cream Cheese" are one name. */
const same = (r: Recipe) => key(r.t.replace(/&/g, "and"));
let N = 0, idf = new Map<number, number>();
function weigh(R: Recipe[]) {
  if (N === R.length) return;
  const n = new Map<number, number>();
  for (const r of R) for (const [p] of r.lines) n.set(p, (n.get(p) || 0) + 1);
  N = R.length; idf = new Map([...n].map(([p, c]) => [p, Math.log(N / c)]));
}
function vec(r: Recipe) {
  let sum = 0; for (const [, g] of r.lines) sum += g;
  const v = new Map<number, number>(); let len = 0;
  for (const [p, g] of r.lines) { const w = (idf.get(p) || 0) * Math.sqrt(g / (sum || 1)); v.set(p, w); len += w * w; }
  return { v, len: Math.sqrt(len) || 1 };
}
export function similar(r: Recipe, R: Recipe[], n = 4, skip: (x: Recipe) => boolean = () => false): Recipe[] {
  if (!r.lines.length || r.mine) return [];
  weigh(R);
  const a = vec(r), hits: [number, Recipe][] = [];
  for (const x of R) {
    if (x.id === r.id || x.mine || x.diet < r.diet || !x.lines.some(([p]) => a.v.has(p))) continue;
    const b = vec(x); let dot = 0; for (const [p, w] of b.v) dot += w * (a.v.get(p) || 0);
    let s = dot / (a.len * b.len);
    if (r.tg[1] >= 0 && x.tg[1] === r.tg[1]) s += 0.08;
    if (r.tg[2] >= 0 && x.tg[2] === r.tg[2]) s += 0.06;
    if (x.tg[0] !== r.tg[0]) s *= 0.6; // another course only when it is really close (a steak with fries filed under sides)
    if (s > 0.17) hits.push([s, x]);
  }
  hits.sort((p, q) => q[0] - p[0]);
  // four different dishes, not four spellings of one: names may not repeat
  const out: Recipe[] = [], names = new Set([same(r)]);
  for (const [, x] of hits) { if (names.has(same(x)) || skip(x)) continue; names.add(same(x)); out.push(x); if (out.length === n) break; }
  return out;
}
