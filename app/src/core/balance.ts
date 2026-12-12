// Menu balance check for an event (analysis 10.12 item 11): pure, so it is unit-tested.
import { ALG, COURSES, MAINS } from "./constants";
import type { Recipe } from "./catalog";

export interface Note { ok: boolean; t: string }
const SAUCE = new Set([6, 7]); // sauces and bases are parts, not dishes on the menu
const pl = (n: number, w: string) => n + " " + (n === 1 ? w : w.replace(/dish$/, "dishe") + "s");

/** Notes on what the menu offers; kcal = average per guest when portions are known. */
export function menuBalance(list: { r: Recipe; portions: number }[], pax: number): Note[] {
  const dishes = list.filter((x) => !SAUCE.has(x.r.tg[0]));
  const out: Note[] = []; if (dishes.length < 2) return out;
  const n = dishes.length;
  // courses
  const has = (c: number) => dishes.some((x) => x.r.tg[0] === c);
  const by = new Map<number, number>(); dishes.forEach((x) => by.set(x.r.tg[0], (by.get(x.r.tg[0]) || 0) + 1));
  const parts = [...by].filter(([c]) => c >= 0).sort((a, b) => a[0] - b[0]).map(([c, k]) => COURSES[c][0] + " " + k);
  if (parts.length) out.push({ ok: true, t: "Courses: " + parts.join(", ") });
  if (n >= 3 && !has(4)) out.push({ ok: false, t: "No main course on the menu" });
  if (n >= 4 && !has(8)) out.push({ ok: false, t: "No dessert yet" });
  // vegetarian and vegan choices
  const veg = dishes.filter((x) => x.r.diet >= 1).length, vegan = dishes.filter((x) => x.r.diet === 2).length;
  const mains = dishes.filter((x) => x.r.tg[0] === 4), vegMain = mains.some((x) => x.r.diet >= 1);
  if (!veg) out.push({ ok: false, t: "Nothing vegetarian: add at least one vegetarian dish" });
  else if (mains.length && !vegMain) out.push({ ok: false, t: "No vegetarian main course: " + pl(veg, "vegetarian dish") + " in other courses" });
  else out.push({ ok: true, t: pl(veg, "vegetarian dish") + (vegan ? ", " + vegan + " vegan" : ", none vegan") });
  // the same main ingredient again and again
  const mi = new Map<number, string[]>(); dishes.forEach((x) => { const m = x.r.tg[1]; if (m >= 0 && m !== 9 && m !== 11) mi.set(m, [...(mi.get(m) || []), x.r.t]); });
  for (const [m, ts] of mi) if (ts.length >= 3 || (ts.length === 2 && n <= 5)) out.push({ ok: false, t: MAINS[m] + " in " + ts.length + " dishes: " + ts.join(", ") });
  // an allergen in every dish leaves no choice for that guest
  const every = Object.keys(ALG).map(Number).filter((a) => dishes.every((x) => x.r.algs.includes(a)));
  if (every.length) out.push({ ok: false, t: "Every dish contains " + every.map((a) => ALG[a as keyof typeof ALG]).join(", ") + ": no choice for these guests" });
  const gf = dishes.filter((x) => !x.r.algs.includes(1)).length;
  if (gf && !every.includes(1)) out.push({ ok: true, t: pl(gf, "dish") + " without gluten" });
  // energy per guest
  if (pax > 0) {
    const k = dishes.reduce((t, x) => t + (x.r.kcal || 0) * x.portions, 0) / pax;
    if (k > 0) out.push({ ok: k <= 1800, t: "About " + Math.round(k / 10) * 10 + " kcal per guest" + (k > 1800 ? ": a heavy menu, check portions" : "") });
  }
  return out;
}
