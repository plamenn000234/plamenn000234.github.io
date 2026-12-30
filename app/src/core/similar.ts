// "Cook something close": what to open after this card. The main products in common, the same course first: a rare product
// (saffron, tamarind) says more than onions or salt, a big share of the plate more than a pinch.
// A vegetarian or vegan card only leads to cards that are at least that.
import type { Recipe } from "./catalog";
import { key } from "./util";
/** "Bagel with Salmon & Cream Cheese" and "… and Cream Cheese" are one name. */
const same = (r: Recipe) => key(r.t.replace(/&/g, "and"));
let N = 0, idf = new Map<number, number>(), size = new WeakMap<Recipe, [number, number]>();
function weigh(R: Recipe[]) {
  if (N === R.length) return;
  const n = new Map<number, number>();
  for (const r of R) for (const [p] of r.lines) n.set(p, (n.get(p) || 0) + 1);
  N = R.length; idf = new Map([...n].map(([p, c]) => [p, Math.log(N / c)])); size = new WeakMap();
}
const part = (p: number, g: number, sum: number) => (idf.get(p) || 0) * Math.sqrt(g / sum);
/** The weight of a card and the length of its vector: counted once per card, every opened recipe asks for all of them. */
function sizeOf(r: Recipe): [number, number] {
  let s = size.get(r); if (s) return s;
  let sum = 0, len = 0; for (const l of r.lines) sum += l[1];
  sum ||= 1; for (const l of r.lines) { const w = part(l[0], l[1], sum); len += w * w; }
  size.set(r, (s = [sum, Math.sqrt(len) || 1])); return s;
}
export function similar(r: Recipe, R: Recipe[], n = 4, skip: (x: Recipe) => boolean = () => false): Recipe[] {
  if (!r.lines.length || r.mine) return [];
  weigh(R);
  const [sum, len] = sizeOf(r), a = new Map(r.lines.map(([p, g]) => [p, part(p, g, sum)])), hits: [number, Recipe][] = [];
  for (const x of R) {
    if (x.id === r.id || x.mine || x.diet < r.diet) continue;
    let dot = 0; for (const l of x.lines) { const w = a.get(l[0]); if (w) dot += w * part(l[0], l[1], sizeOf(x)[0]); }
    if (!dot) continue;
    let s = dot / (len * sizeOf(x)[1]);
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
