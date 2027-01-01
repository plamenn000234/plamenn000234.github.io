// Ready sets for a week at home: library cards in plain words (tools/sets, tools/build_sets.py -> sets.json, loaded only when needed).
// Pure helpers: amounts for any number of people, one shopping list, and the order of work when three dishes are cooked in one go.
import type { Lang } from "./i18n.svelte";
import { inches, region } from "./region";
import { usWords } from "./usWords";
import { fmtG0 } from "./util";
import { joinEs } from "./setsLang";

/** [grams for 4, amount, unit, flags (p at home already, e for the evening, d drained), shop section, name, name in Spanish] */
export type HomeIng = [g: number, q: number, u: string, fl: string, sec: number, en: string, es: string];
/** [hands-on minutes, waiting minutes, oven °C or 0, 1 = can start while the step before waits, ingredients used, text, text in Spanish] */
export type HomeStep = [act: number, wait: number, oven: number, par: number, ing: number[], en: string, es: string];
export interface HomeDish { k: string; art: string; n: [string, string]; i: HomeIng[]; s: HomeStep[]; e: [string, string]; d: [string, string] | null; l: [string, string] | null; al: number[]; dt: number; /** meats and alcohol in it: p pork, b beef, l lamb, c chicken and turkey, f fish, a alcohol */ m: string; nu: [number, number, number, number]; fz: number; /** b breakfast, s something sweet: goes beside a week of dinners, not in place of one */ c?: "b" | "s"; /** hours in the fridge when the card allows more than two days */ kp?: number; /** sides that suit it, the usual one first */ sd?: string[] }
export interface HomeSet { id: string; n: [string, string]; x: [string, string]; r: [string, string, string] }
/** `r` by library card id, `sd` = quick sides cooked that evening, by slug. */
/** 52 weeks: which set belongs to which ISO week, north and south of the equator; `w` = the occasion of a week in the year `yr`. */
export interface YearPlan { yr: number; n: string[]; s: string[]; w: Record<string, [string, string]>; wn?: Record<string, [string, string]>; ws?: Record<string, [string, string]> }
export interface HomeData { sets: HomeSet[]; r: Record<string, HomeDish>; sd: Record<string, HomeDish>; y?: YearPlan }

/** The recipes are written for this many portions. */
export const BASE = 4;
/** The steps are written for one pot of 4 portions. What changes when the pot is twice as full or half empty (a key for tx). */
export const sizeNote = (f: number) => f >= 2 ? "This is a big batch. Take your biggest pot or two pots, brown in more rounds and use two trays in the oven. A full pot takes longer, so go by the look and the temperature." : f <= .5 ? "This is a small batch. Take a smaller pot and start checking 5 to 10 minutes early: a small amount cooks faster and dries out sooner." : "";
/** Evenings of the three dishes of a set, counted from the cooking day: A Tue + Thu, B Wed + Fri, C Mon + Tue lunch. */
export const SET_DAYS: [number[], number[], number[]] = [[2, 4], [3, 5], [1, 2]];
/** Home dishes stay in the fridge for two days at most (UK advice: eat leftovers within 48 hours); later evenings come from the freezer. */
export const HOME_KEEP = 48;

let data: Promise<HomeData> | null = null, both: Promise<HomeData> | null = null;
/** The dishes in English; with `es` the Spanish texts are in their places too. Without that file (never saved, no network) the English words stand in. */
export const loadHome = (es = false): Promise<HomeData> => {
  const en = (data ||= import("virtual:sets-en").then((m) => m.default as HomeData, (e) => { data = null; throw e; }));
  return es ? (both ||= Promise.all([en, import("virtual:sets-es")]).then(([d, m]) => joinEs(d, m.default), () => { both = null; return en; })) : en;
};
export const loc = (x: [string, string] | null | undefined, l: Lang) => (x ? (l === "es" && x[1]) || usWords(x[0]) : "");
/** The name of a product on the shopping list. */
export const prodName = (e: { en: string; es: string }, l: Lang) => ((l === "es" && e.es) || usWords(e.en));

/* ---------- amounts ---------- */
const FRAC: [number, string][] = [[0, ""], [0.25, "¼"], [0.5, "½"], [0.75, "¾"], [1, ""]];
/** 1.5 -> "1½", 0.25 -> "¼", 3 -> "3" */
export function frac(x: number, step = 0.25) {
  const v = Math.max(step, Math.round(x / step) * step), w = Math.floor(v + 1e-6);
  const f = FRAC.reduce((a, b) => (Math.abs(b[0] - (v - w)) < Math.abs(a[0] - (v - w)) ? b : a));
  const n = f[0] === 1 ? w + 1 : w; return (n || !f[1] ? String(n) : "") + f[1];
}
const WORD: Record<string, [one: string, many: string, uno: string, muchos: string]> = {
  tbsp: ["tbsp", "tbsp", "cda", "cdas"], tsp: ["tsp", "tsp", "cdta", "cdtas"], clove: ["clove", "cloves", "diente", "dientes"], stick: ["stick", "sticks", "rama", "ramas"],
  can: ["can", "cans", "lata", "latas"], sprig: ["sprig", "sprigs", "ramita", "ramitas"], bunch: ["bunch", "bunches", "manojo", "manojos"], pinch: ["pinch", "pinches", "pizca", "pizcas"],
  leaf: ["leaf", "leaves", "hoja", "hojas"], square: ["small square", "small squares", "onza", "onzas"], slice: ["slice", "slices", "rebanada", "rebanadas"], bottle: ["bottle", "bottles", "botella", "botellas"],
  cup: ["cup", "cups", "taza", "tazas"], quart: ["quart", "quarts", "cuarto de galón", "cuartos de galón"], large: ["large", "large", "grande", "grandes"], small: ["small", "small", "pequeño", "pequeños"], cm: ["cm", "cm", "cm", "cm"], pc: ["", "", "", ""],
};
const five = (x: number) => (x >= 100 ? Math.round(x / 10) * 10 : x >= 20 ? Math.round(x / 5) * 5 : Math.max(1, Math.round(x)));
/** Spanish writes decimals with a comma: "1,25 kg". */
export const comma = (s: string, l: Lang) => (l === "es" ? s.replace(/(\d)\.(?=\d)/g, "$1,") : s);
/** An amount in kitchen words: "2 cloves", "1½ tbsp", "350 ml". Whole things are bought and cut in halves, spoons in quarters. */
export const amount = (q: number, u: string, l: Lang): string => comma(amount0(q, u, l), l);
function amount0(q: number, u: string, l: Lang): string {
  if (!q) return "";
  if (region() === "us" && ["ml", "l", "g", "cm"].includes(u)) return usAmount(q, u, l);
  if (u === "l" && q < 1) { q *= 1000; u = "ml"; }
  if (u === "ml" || u === "g") return q >= 1000 ? Math.round(q / 10) / 100 + (u === "g" ? " kg" : " l") : five(q) + " " + u;
  if (u === "l") return Math.round(q * 10) / 10 + " l";
  if (u === "tsp" && q >= 3) { q /= 3; u = "tbsp"; }
  const n = u === "tbsp" || u === "tsp" ? frac(q, q >= 2 ? 0.5 : 0.25) : q >= 3 ? String(Math.round(q)) : u === "can" || u === "clove" || !u || u === "large" || u === "small" ? frac(q, 0.5) : String(Math.max(1, Math.round(q)));
  const w = WORD[u]; if (!w) return n;
  const many = !/^(1|½|¼|¾)$/.test(n), t = w[(l === "es" ? 2 : 0) + (many ? 1 : 0)]; return t ? n + " " + t : n;
}
/** Pounds, and ounces in halves: "1.8 lb", "10½ oz". `up` = never less than the recipe needs. */
function usWeight(g: number, up = false): string {
  if (g >= 453.6) return Math.round((g / 453.592) * 10 + (up ? 0.4 : 0)) / 10 + " lb";
  const oz = g / 28.3495; return g < 28 ? "" : frac(up ? Math.ceil(oz * 2 - 0.2) / 2 : oz, 0.5) + " oz";
}
/** Under an ounce in quarters: "¾ oz". Under a quarter the grams stay. */
const ounces = (g: number) => (g >= 6 ? frac(g / 28.3495) + " oz" : five(g) + " g");
/** The same amount for a kitchen in the US: cups and spoons, pounds and ounces, inches. */
function usAmount(q: number, u: string, l: Lang): string {
  if (u === "g") return usWeight(q) || ounces(q);
  if (u === "cm") return inches(q) + (l === "es" ? " pulg." : " in");
  const ml = u === "l" ? q * 1000 : q;
  const [n, w] = ml < 55 ? [frac(ml / 15, 0.5), "tbsp"] : ml < 1900 ? [frac(ml / 240), "cup"] : [frac(ml / 946, 0.5), "quart"];
  return n + " " + WORD[w][(l === "es" ? 2 : 0) + (/^(1|½|¼|¾)$/.test(n) ? 0 : 1)];
}
/** One ingredient row as two texts: what to measure, and the weight beside it ("" when the first already says it). */
export function ingText(x: HomeIng, f: number, l: Lang): [string, string] { const [a, b] = ingText0(x, f, l); return [comma(a, l), comma(b, l)]; }
function ingText0(x: HomeIng, f: number, l: Lang): [string, string] {
  const [a, g] = ingAmount(x, f, l), us = region() === "us", lb = usWeight(x[0] * f);
  // nobody counts out 24 spoons of sugar: over 8 it is weighed, and in the US measured in cups
  const sp = x[1] * f / (x[2] === "tsp" ? 3 : x[2] === "tbsp" ? 1 : Infinity);
  if (sp > 8) return us ? [usAmount(sp * 15, "ml", l), lb || fmtG0(g)] : [fmtG0(g), ""];
  if (a && us && (x[2] === "g" || x[2] === "ml")) return [a, x[2] === "g" ? fmtG0(x[0] * f) : five(x[1] * f) + " ml"];
  if (a) return [a, g ? (us && lb ? lb : fmtG0(g)) : ""];
  return us && (lb || g >= 6) ? [lb || ounces(g), fmtG0(g)] : [fmtG0(g), ""];
}
/** The kitchen amount and the grams (0 when the amount already says them). */
export function ingAmount(x: HomeIng, f: number, l: Lang): [string, number] {
  const [g, q, u] = x; let a = amount(q * f, u, l);
  if (l === "es" && u === "small" && /^(Cebolla|Zanahoria|Patata|Calabaza|Guindilla)/.test(x[6])) a = a.replace("pequeño", "pequeña");
  return [a, u === "ml" || u === "g" ? 0 : u === "pc" || u === "pinch" ? 0 : g * f];
}
/** "Brown them in {2 tbsp} oil" for these portions. */
export const fill = (s: string, f: number, l: Lang) => s.replace(/\{([\d.]*[½¼¾]?)\s*([a-z]*)\}/g, (_, n: string, u: string) => {
  const m = /^([\d.]*)([½¼¾]?)$/.exec(n)!, v = (Number(m[1]) || 0) + ({ "½": 0.5, "¼": 0.25, "¾": 0.75 }[m[2]] || 0);
  return u === "ml" && v * f >= 1000 ? amount((v * f) / 1000, "l", l) : amount(v * f, u, l);
}).replace(/(\d) °C/g, "$1\u00a0°C"); // "75" and "°C" stay on one line

/* ---------- one shopping list ---------- */
/** `id` = the line comes from library cards only and is ticked under this key. */
export interface ShopLine { id?: string; k: string; sec: number; en: string; es: string; g: number; q: number; u: string; fl: string; /** the same in teaspoons, when every dish measures it with a spoon */ sp?: number; /** the weight of one bunch, for vegetables sold that way: chard, spring onions (herbs: 30 g) */ bw?: number }
const bunches = (e: ShopLine) => (e.bw ? Math.ceil(e.g / e.bw - 0.1) : Math.max(1, Math.round(e.g / 30)));
const TSP: Record<string, number> = { tsp: 1, tbsp: 3, pinch: 1 / 16 };
/** Two spoons of lemon juice are bought as a lemon, about 30 g of juice in one; a strip of orange peel is an orange. */
const whole = (x: HomeIng): HomeIng => { if (x[5] === "Orange peel") return [x[0], 1, "", x[3], x[4], "Orange", "Naranja"]; const m = /^(Lemon|Lime) juice$/.exec(x[5]); return m ? [x[0], x[0] / 30, "", x[3], x[4], m[1], m[1] === "Lime" ? "Lima" : "Limón"] : x; };
/** "Onion, medium", "Onions" and "Onion, small" are one line in the shop. */
export const prodKey = (en: string) => en.toLowerCase().replace(/,.*$/, "").replace(/\s*\(.*\)/, "").replace(/(?<=[a-z]{3})(?:oes)$/, "o").replace(/ves$/, "f").replace(/(?<=[a-z]{2}[^s])s$/, "") + (/^(mince|chicken thigh)/i.test(en) ? en.toLowerCase() : "");
/** Adds up the ingredients of several dishes. The same product in two dishes is one line; unlike units fall back to grams. */
export function shopping(list: { dish: HomeDish; p: number }[]): { secs: ShopLine[][]; home: ShopLine[] } {
  const acc = new Map<string, ShopLine>();
  for (const { dish, p } of list) for (const row of dish.i) {
    const [g, q, u0, fl, sec, en, es] = whole(row);
    const k = prodKey(en);
    const f = p / BASE, u = u0 === "large" || u0 === "small" ? "" : u0, e = acc.get(k), sp = q * f * (TSP[u] || 0), bw = u === "bunch" && g / q > 40 ? g / q : 0;
    if (!e) { acc.set(k, { sp, bw, k, sec, en: en.replace(/, (medium|small bunch|cleaned)$/, ""), es: es.replace(/ (medianas?)$|, manojo pequeño$/, ""), g: g * f, q: q * f, u, fl }); continue; }
    e.sp = e.sp && sp ? e.sp + sp : 0; e.g += g * f; e.q = e.u === u && e.q ? e.q + q * f : 0;
    if (!fl.includes("p")) e.fl = e.fl.replace("p", "");
  }
  // nobody buys two hard cheeses for one week: with Parmesan on the list, the vegetarian one joins it
  const pa = acc.get("parmesan");
  if (pa) for (const [k, e] of acc) if (e !== pa && k.includes("hard cheese")) { pa.g += e.g; pa.q = 0; acc.delete(k); }
  const secs: ShopLine[][] = Array.from({ length: 8 }, () => []), home: ShopLine[] = [];
  for (const e of acc.values()) (e.fl.includes("p") ? home : secs[e.sec]).push(e);
  const by = (a: ShopLine, b: ShopLine) => usWords(a.en).localeCompare(usWords(b.en));
  secs.forEach((s) => s.sort(by)); home.sort(by); return { secs, home };
}
/** What to take from the shelf: whole cans, whole onions, else grams rounded up. */
export const buyText = (e: ShopLine, l: Lang): string => comma(buyText0(e, l), l);
const spoons = (t: number, l: Lang) => t < 0.2 ? amount(1, "pinch", l) : t <= 2.5 ? amount(Math.ceil(t * 4 - 0.01) / 4, "tsp", l) : amount(Math.ceil(t / 1.5 - 0.01) / 2, "tbsp", l);
function buyText0(e: ShopLine, l: Lang): string {
  const us = region() === "us", up = (g: number) => us ? usWeight(g, true) || frac(g / 28.35, 0.5) + " oz" : (g >= 1000 ? (Math.ceil(g / 50) / 20).toLocaleString("en") + " kg" : (g >= 100 ? Math.ceil(g / 10 - 1e-6) * 10 : g < 5 && e.id ? Math.max(1, Math.round(g)) : Math.ceil(g / 5 - 1e-6) * 5) + " g");
  // at home nobody weighs a bay leaf or two spoons of oil: the cook looks whether that much is left in the jar
  if (e.fl.includes("p")) {
    if (e.u === "pc" && e.q) return String(Math.ceil(e.q - 1e-6));
    if (e.sp && e.sp <= 24) return spoons(e.sp, l);
  }
  if (e.u === "bunch") return amount(bunches(e), "bunch", l);
  if (e.u === "ml" && e.q) return e.q >= 1000 && !us ? Math.round(e.q / 100) / 10 + " l" : amount(e.q, "ml", l);
  // a jar at home may still have three spoons of soy sauce in it: the spoons first, the weight for choosing a jar
  if ((e.sec === 5 || e.sec === 6) && e.sp && e.sp <= 24) return spoons(e.sp, l) + (e.g < 10 ? "" : " (" + up(e.g) + ")");
  if (!e.q || ["tbsp", "tsp", "cm", "pinch", "g", "square"].includes(e.u)) return e.q && (e.u === "square" || e.u === "cm") ? amount(e.q, e.u, l) : up(e.g);
  const n = Math.ceil(e.q - 1e-6);
  if (e.k === "lemon" || e.k === "lime" || e.k === "orange") return String(n);
  return ["can", "bunch", "sprig", "bottle", "stick", "clove", "leaf", "slice"].includes(e.u) ? amount(n, e.u, l) : /^(egg|egg yolk|egg white|corn tortilla)$/.test(e.k) || e.g < n * 7 ? String(n) : n + " (" + up(e.g) + ")";
}

/** Beef, chicken and vegetable stock in one week: nobody needs three boxes. (Fish stock stays: it is another taste and another allergen.) */
export const manyStocks = (secs: ShopLine[][]) => secs.flat().filter((e) => /(?<!fish) stock$/.test(e.k)).length > 1;

/** What stays after the week: part of an opened can, or most of a bunch of herbs (a bunch is about 30 g). */
export interface Leftover { e: ShopLine; left: number }
export const leftovers = (secs: ShopLine[][]): Leftover[] => secs.flat().flatMap((e) => {
  const left = e.u === "can" && e.q ? Math.ceil(e.q - 1e-6) - e.q : e.u === "bunch" ? bunches(e) - e.g / (e.bw || 30) : 0;
  return left >= (e.u === "bunch" ? 0.5 : 0.2) ? [{ e, left }] : [];
});

/** Hands-on minutes and the whole time of one dish. */
export const homeTime = (h: HomeDish) => ({ active: h.s.reduce((a, s) => a + s[0], 0), total: session([h]).total });

/* ---------- cook several dishes in one go ---------- */
export interface Job { dish: number; step: number; at: number; act: number; wait: number; oven: number }
export interface Session { jobs: Job[]; total: number; hands: number; ovens: { at: number; t: number }[] }
/** The order of work for one cook: the dish with the longest way to go starts, and its waiting time is filled with the others.
 *  One pair of hands, one oven at one temperature at a time. */
export function session(dishes: HomeDish[]): Session {
  const n = dishes.length, next = dishes.map(() => 0), soft = dishes.map(() => 0), own = dishes.map(() => 0), hard = dishes.map(() => 0);
  const left = dishes.map((d) => d.s.map((_, i) => d.s.slice(i).reduce((a, x) => a + x[0] + x[1], 0)));
  const jobs: Job[] = [], oven: { d: number; a: number; b: number; t: number; late?: boolean }[] = [];
  // a dish that goes back into the oven (glaze, lid off) keeps it until it is done: no other temperature in between
  const bakes = (i: number, k: number, at: number) => {
    const o: typeof oven = [];
    for (let s = dishes[i].s[k], first = k; s?.[2] && (k === first || !s[3]); s = dishes[i].s[++k]) { at += s[0]; o.push({ d: i, a: at, b: at += s[1], t: s[2] }); }
    return o;
  };
  // taken out only for a moment: the next step puts it straight back
  const midBake = (i: number) => { const s = dishes[i].s, k = next[i]; return k > 0 && k < s.length && !!s[k - 1][2] && !!s[k][2] && !s[k][3]; };
  let now = 0;
  while (next.some((k, i) => k < dishes[i].s.length)) {
    // the hands were busy and the glazing is late: the oven is kept for it all the same
    for (let i = 0; i < n; i++) if (midBake(i) && now > hard[i]) {
      for (let j = oven.length; j--;) if (oven[j].d === i && oven[j].a >= hard[i]) oven.splice(j, 1);
      oven.push(...bakes(i, next[i], now).map((o) => ({ ...o, late: true })));
    }
    let best = -1, bestAt = Infinity, soon = Infinity;
    for (let i = 0; i < n; i++) {
      if (next[i] >= dishes[i].s.length) continue;
      const s = dishes[i].s[next[i]];
      let at = Math.max(now, s[3] === 2 ? own[i] : s[3] ? soft[i] : hard[i]);
      // the oven is busy at another temperature: this dish waits for it
      if (s[2]) for (const o of oven) if ((o.d !== i || s[3]) && !(o.late && midBake(i)) && bakes(i, next[i], at).some((x) => o.t !== x.t && x.a < o.b && x.b > o.a)) at = Math.max(at, o.b - s[0]);
      // no work for another oven temperature in the minutes when a glazing is due: the same hands do both
      if (s[2] && !midBake(i)) for (let d = 0; d < n; d++) if (midBake(d) && dishes[d].s[next[d]][2] !== s[2] && hard[d] < at + s[0]) at = Math.max(at, Math.max(now, hard[d]) + dishes[d].s[next[d]][0]);
      soon = Math.min(soon, at);
      if (at <= now && (best < 0 || (midBake(i) !== midBake(best) ? midBake(i) : left[i][next[i]] > left[best][next[best]]))) { best = i; bestAt = at; }
    }
    if (best < 0) { now = soon; continue; }
    const s = dishes[best].s[next[best]], end = bestAt + s[0];
    jobs.push({ dish: best, step: next[best], at: bestAt, act: s[0], wait: s[1], oven: s[2] });
    if (s[2]) {
      for (let j = oven.length; j--;) if (oven[j].d === best && oven[j].b > bestAt) oven.splice(j, 1);   // the plan made before gives way to the real time
      oven.push(...bakes(best, next[best], bestAt));
    }
    soft[best] = end; own[best] = end + s[1]; hard[best] = Math.max(hard[best], end + s[1]); next[best]++; now = end;
  }
  // the oven is turned a quarter of an hour ahead, but never under a dish that still bakes at the temperature before
  const ovens: { at: number; t: number }[] = []; let free = 0;
  for (const j of jobs) if (j.oven) {
    if (ovens[ovens.length - 1]?.t !== j.oven) ovens.push({ at: Math.max(0, free, j.at + j.act - 15), t: j.oven });
    free = Math.max(free, j.at + j.act + j.wait);
  }
  return { jobs, total: Math.max(0, ...hard), hands: jobs.reduce((a, j) => a + j.act, 0), ovens };
}
export const clock = (m: number) => Math.floor(m / 60) + ":" + String(Math.round(m % 60)).padStart(2, "0");
