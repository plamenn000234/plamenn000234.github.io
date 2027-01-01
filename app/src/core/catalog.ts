// The recipe library: index.json, the per-collection r/*.json files, and the cook's own recipes (bb-mine).
// Logic ported from the 2.x app so numbers stay identical.
import { homeTime, type HomeDish } from "./home";
import { SAME } from "./sameProduct";
import { fold, key, splitName, shelf, stepPieces } from "./util";
import { dec } from "./dec";
import { read, write, KEYS } from "./store.svelte";

import { dishArt } from "./dishArt";
import { ROOT } from "./root";
export { ROOT };
import { getData } from "./data";
import { knownScore } from "./known";
import { NO_FACTS, isDinner, type WeekFacts } from "./week";
import { findHome, queryWords, type Hit } from "./homeFind";
import { lang, names, namesReady, rt, titles, titlesFrom, titlesReady } from "./i18n.svelte";
import { esStart, esToEn, guests, maxMin, potWords, relax, wantsIdeas } from "./plainSearch";
export type Product = [name: string, sec: number, unit: string, k: number, per: number, note: string];
export interface Recipe {
  id: string; name: string; t: string; s: string; f: number; sub: string; N: number; pg: number; pu: string;
  algs: number[]; kcal: number; also: number[]; lines: [number, number][]; diet: number;
  hay: string; tl: string; tg: [course: number, main: number, cuisine: number]; w: WeekFacts;
  mine?: boolean; semi?: boolean; y?: number; semis?: [string, number][];
  /** set only on the copy My week uses for a home version of the card (core/home.ts) */
  home?: HomeDish;
  /** the Spanish name, folded for the search */
  te?: string;
}
export interface Detail { yl?: string; c: [string, string[], [string, number | string][], string[]][]; st?: string; al?: string; nu?: { p?: number[]; h?: number[] } | null; ln?: string[]; li?: Record<string, string>; es?: EsCard }
/** The Spanish text of a tech card (es/<collection>.json, the same files the website uses): name, yield, [heading, steps] of each part, storage, allergens. */
export interface EsCard { n: string; yl: string; c: [string, string[]][]; st: string; al: string }
export interface Mine { id: string; name: string; N: number; pg?: number; kcal?: number; diet?: number; algs: number[]; av?: number; ing: [string, number | string][]; steps: string[]; st?: string; semi?: boolean; y?: number; up?: number; updatedAt?: number; from?: string; ver?: number; /** the web page it came from */ src?: string }

export const MINE_SLUG = "__mine", OTHER_SEC = "Other (my products)";
export const D = { v: "", sections: [] as string[], folders: [] as [string, string][], products: [] as Product[] };
export let R: Recipe[] = [];
export const byId = new Map<string, Recipe>();
export let folderCount: number[] = [];
export const courseCount = (c: number) => R.reduce((n, r) => n + (r.tg[0] === c ? 1 : 0), 0);
let prodHay: string[] = [];
let MINE_F = -1;
let mine: Mine[] = [];
const userProd = new Map<string, number>();
let PNAME: Map<string, number> | null = null;
let SEMI = new Map<string, Mine>();
const cache = new Map<string, Promise<Record<string, Detail>>>();

export const mineFolder = () => MINE_F;
export const mineList = () => mine;
/** The subsection of a card without its original name: "Soups (Zuppe)" → "Soups". */
export const subOf = (r: Recipe) => r.sub.replace(/ \(.+\)$/, "");
/** Subsections of a collection in the order of the library, with their number of cards. Cards borrowed from other collections have none here. */
export function subsOf(f: number): [string, number][] { const m = new Map<string, number>(); for (const r of R) if (r.f === f && r.sub) m.set(subOf(r), (m.get(subOf(r)) || 0) + 1); return [...m]; }
/** Library collections, without the cook's own "My recipes" (same number as the website). */
export const libCollections = () => D.folders.length - (MINE_F >= 0 ? 1 : 0);

// the search reads the Spanish card names too; they come before or after the library, whichever file is faster
const nameEs = (t: Record<string, string>) => { for (const o of R) if (t[o.id] && !o.te) { o.te = fold(splitName(t[o.id])[0]); o.hay += " " + fold(t[o.id]); } forget(); };
titlesFrom(() => getData("es/titles.json").then((x) => { if (!x.ok) throw new Error("http"); return x.json(); }), nameEs);
export async function load() {
  const [res] = await Promise.all([getData("index.json"), namesReady(), titlesReady()]);
  if (!res.ok) throw new Error("index.json " + res.status);
  const j = await res.json();
  D.v = j.v; D.sections = j.sections; D.folders = j.folders; D.products = j.products;
  folderCount = D.folders.map(() => 0);
  prodHay = D.products.map((p) => fold(p[0]));
  R = j.r.map((a: any[]) => {
    const [t, s] = splitName(a[1]);
    const o: Recipe = { id: a[0], name: a[1], t, s, f: a[2], sub: a[3], N: a[4] || 1, pg: a[5], pu: a[6], algs: a[7], kcal: a[8], also: a[9], lines: a[10], diet: a[11], hay: "", tl: "", tg: a[12] || [-1, -1, -1], w: a[13] || NO_FACTS };
    o.hay = fold(a[1] + " " + a[3] + " " + D.folders[a[2]][0]); o.tl = fold(t);
    folderCount[a[2]]++; o.also.forEach((x) => folderCount[x]++);
    byId.set(o.id, o); return o;
  });
  // cards merged into another card keep working for favourites, notes, plans and old links
  for (const [old, keep] of Object.entries((j.gone || {}) as Record<string, string>)) { const k = byId.get(keep); if (k && !byId.has(old)) byId.set(old, k); }
  MINE_F = D.folders.findIndex((f) => f[0] === "My recipes");
  if (MINE_F < 0) { D.folders.push(["My recipes", MINE_SLUG]); MINE_F = D.folders.length - 1; folderCount.push(0); }
  if (!D.sections.includes(OTHER_SEC)) D.sections.push(OTHER_SEC);
  mineSync();
  if (titles.v) nameEs(titles.v);
}

// The public page of a library tech card on toquebook.app (same slug as tools/build_site.py), or the home page for own recipes.
export const SITE = "https://toquebook.app";
export function webUrl(r: Recipe | null | undefined) {
  if (!r || r.mine || r.id.length !== 8) return SITE + "/";
  const TR: Record<string, string> = { "œ": "oe", "Œ": "Oe", "æ": "ae", "Æ": "Ae", "ø": "o", "Ø": "O", "ß": "ss", "đ": "d", "Đ": "D", "ł": "l", "Ł": "L", "þ": "th", "ð": "d", "ı": "i" };  // same as the site's slug()
  const slug = (n: string) => n.replace(/[œŒæÆøØßđĐłŁþðı]/g, (c) => TR[c]).normalize("NFKD").replace(/[^\x00-\x7f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 70) || "recipe";
  const es = lang.v === "es" && titles.v?.[r.id]; // the Spanish page of the card
  return es ? `${SITE}/es/r/${slug(splitName(es)[0])}-${r.id}/` : `${SITE}/r/${slug(splitName(r.name)[0])}-${r.id}/`;
}

export function prodIndex(name: string) {
  if (!PNAME) { PNAME = new Map(); D.products.forEach((p, i) => { const k = fold(p[0]); if (!PNAME!.has(k)) PNAME!.set(k, i); }); }
  const f = key(name); if (!f) return -1;
  for (const v of [f, f.replace(/\s*\([^)]*\)/g, "").trim(), f.split(",")[0].trim()]) if (PNAME.has(v)) return PNAME.get(v)!;
  if (userProd.has(f)) return userProd.get(f)!;
  D.products.push([name.trim(), D.sections.indexOf(OTHER_SEC), "kg", 1, 1000, "My product"]); prodHay.push(f);
  const i = D.products.length - 1; userProd.set(f, i); PNAME.set(f, i); return i;
}

/* ---------- own recipes and semi-finished products ---------- */
export function semiYield(u: Mine) { if (Number(u.y) > 0) return Number(u.y); let t = 0; for (const [, q] of u.ing) if (typeof q === "number" && q > 0) t += q; return t; }
function semiOf(n: string, self: string) { const s = SEMI.get(key(n)); return s && s.id !== self ? s : null; }
function mineExpand(u: Mine, k: number, acc: Map<number, number>, info: any, depth: number, seen: Set<string>) {
  for (const [n, q] of u.ing) {
    if (!(typeof q === "number" && q > 0)) continue;
    const sm = depth < 3 ? semiOf(String(n), u.id) : null;
    if (sm && !seen.has(sm.id)) {
      const y = semiYield(sm); if (!(y > 0)) continue;
      sm.algs.forEach((a) => info.algs.add(a)); info.diet = Math.min(info.diet, Number(sm.diet) || 0);
      if (!depth) info.semis.push([sm.id, q]);
      seen.add(sm.id); mineExpand(sm, (k * q) / y, acc, info, depth + 1, seen); seen.delete(sm.id); continue;
    }
    const pi = prodIndex(String(n)); if (pi < 0) continue; acc.set(pi, (acc.get(pi) || 0) + q * k);
  }
}
/** Own cards: the chilled time written in the storage note, 72 h at most. No note = cook it that evening. */
function mineFacts(st?: string): WeekFacts {
  const s = shelf(st), t = s.temp.match(/-?\d+/g)?.map(Number) || [], h = s.ms && t.length && Math.max(...t) <= 8 ? Math.min(Math.floor(s.ms / 36e5), 72) : 0;
  return h >= 24 ? [2, h, 0, 0, 0] : NO_FACTS;
}
function mineToR(u: Mine): Recipe {
  const N = Math.max(1, Number(u.N) || 1), acc = new Map<number, number>(), info = { algs: new Set(u.algs), diet: Number(u.diet) || 0, semis: [] as [string, number][] };
  mineExpand(u, 1 / N, acc, info, 0, new Set([u.id]));
  const [t, s0] = splitName(u.name);
  const o: Recipe = { id: u.id, name: u.name, t, s: s0, f: MINE_F, sub: u.semi ? "Sub-recipe" : "", N, pg: Number(u.pg) || 0, pu: "g",
    algs: [...info.algs].sort((a, b) => a - b), kcal: Number(u.kcal) || 0, also: [], lines: [...acc].map(([pi, g]) => [pi, g] as [number, number]), diet: info.diet, mine: true,
    semi: !!u.semi, y: u.semi ? semiYield(u) : 0, semis: info.semis.map(([id, q]) => [id, q / N] as [string, number]), hay: "", tl: "", tg: [u.semi ? 7 : -1, -1, -1], w: mineFacts(u.st) };
  o.hay = fold(u.name + " My recipes " + (u.semi ? "semi-finished prep " : "") + u.ing.map((x) => x[0]).join(" ")); o.tl = fold(t);
  return o;
}
export function mineSync() {
  forget(); fixCache.clear();
  const all = read<Mine[]>(KEYS.mine, []);
  if (Array.isArray(all) && all.some((u) => u && typeof u === "object" && u.av !== ALG_V)) { all.forEach((u) => u && typeof u === "object" && euAlgs(u)); write(KEYS.mine, all); }
  mine = (Array.isArray(all) ? all : []).filter((u) => u && u.id && u.name && Array.isArray(u.ing));
  SEMI = new Map(); for (const u of mine) if (u.semi) SEMI.set(key(u.name), u);
  R = R.filter((r) => !r.mine); for (const [id, r] of byId) if (r.mine) byId.delete(id);
  for (const u of mine) { const o = mineToR(u); R.push(o); byId.set(o.id, o); }
  folderCount[MINE_F] = mine.length;
}

export async function detail(r: Recipe): Promise<Detail> {
  const slug = D.folders[r.f][1];
  if (slug === MINE_SLUG) {
    const u = mine.find((x) => x.id === r.id); if (!u) return { c: [] };
    return { yl: "", c: u.ing.length || u.steps.length ? [["", [], u.ing.map((x) => [x[0], x[1]] as [string, number | string]), u.steps]] : [], st: u.st || "", al: "", nu: null };
  }
  if (!cache.has(slug)) cache.set(slug, getData("r/" + slug + ".json").then((x) => { if (!x.ok) throw new Error("http"); return x.json(); }).catch((e) => { cache.delete(slug); throw e; }));
  const all = await cache.get(slug)!;
  if (!all[r.id]) { // a saved copy older than index.json: ask the network once
    const x = await getData("r/" + slug + ".json", true).then((y) => (y.ok ? y.json() : null)).catch(() => null);
    if (x) { cache.set(slug, Promise.resolve(x)); return inSpanish(x[r.id], slug, r.id); }
  }
  return inSpanish(all[r.id], slug, r.id);
}
/* The Spanish text sits beside the English one: grams, scaling, shelf life and the plan are read from the English card. */
let esNotes: Promise<unknown> | null = null, NOTES: Record<string, string> = {};
const json = (p: string) => getData(p).then((x) => { if (!x.ok) throw new Error("http"); return x.json(); });
async function inSpanish(d: Detail, slug: string, id: string): Promise<Detail> {
  if (!d || lang.v !== "es" || !titles.v?.[id]) return d;
  try {
    const k = "es/" + slug; if (!cache.has(k)) cache.set(k, json(k + ".json").catch((e) => { cache.delete(k); throw e; }));
    const [all] = await Promise.all([cache.get(k)!, (esNotes ??= json("es/notes.json").then((n) => { NOTES = n; }, () => { esNotes = null; }))]);
    const es = all[id] as unknown as EsCard | undefined;
    // a translation that is behind the card is not shown: steps must match one to one
    return es && es.c.length === d.c.length && es.c.every((c, i) => c[1].length === d.c[i][3].length) ? { ...d, es } : d;
  } catch { return d; }
}
type Comp = Detail["c"][number];
type D0 = Detail | null | undefined;
const esOf = (d: D0) => (lang.v === "es" ? d?.es : undefined);
const esPart = (d: D0, c: Comp) => esOf(d)?.c[d!.c.indexOf(c)];
/** Is the text of this card shown in Spanish? */
export const isEs = (d: D0): boolean => !!esOf(d);
/** Heading and steps of a part, storage and allergen line, in the language of the app. */
export const headIn = (d: D0, c: Comp): string => esPart(d, c)?.[0] || c[0];
export const stepsIn = (d: D0, c: Comp): string[] => esPart(d, c)?.[1] || c[3];
export const storeIn = (d: D0): string => esOf(d)?.st || d?.st || "";
export const algsIn = (d: D0): string => esOf(d)?.al || d?.al || "";
/** The small note of a part ("Yield ≈ 1200 g"): the pattern is in es/notes.json, the numbers come from the card. */
export function noteIn(d: D0, s: string): string {
  if (!esOf(d)) return s;
  const n: string[] = [], e = NOTES[s.replace(/\d[\d.,]*\d|\d/g, (x) => (n.push(x), "#"))];
  return e ? e.replace(/#/g, () => dec(n.shift() ?? "")) : s;
}
/** Pieces of a step with the word the Spanish step uses: "Shape 20 patties" / "Formar 20 hamburguesas". */
export const piecesIn = (d: D0, c: Comp, i: number, N: number, p: number): [number, string][] =>
  stepPieces(c[3][i], N, p).map(([q, w]) => { const e = esPart(d, c)?.[1][i], m = e && new RegExp("(?<![\\d.,])" + Math.round((q / p) * N) + " (\\p{L}+)", "u").exec(e); return [q, m ? m[1] : w]; });

/* ---------- search ---------- */
export const inColl = (r: Recipe, c: number) => r.f === c || r.also.includes(c);
export interface Filter { q: string; coll: number; diet: number; free: Set<number>; low: boolean; sort: "rel" | "az" | "kcal"; only?: Set<string> | null; not?: Set<number> | null; course?: number; main?: number; cui?: number; sub?: string; home?: boolean; /** without a search: known dishes first, then these (the open holiday) */ lead?: Set<string> | null }
// Search that understands cooks from everywhere: US and UK names, plurals and one typo.
// Each group lists names of the same thing; the first is the one used in the tech cards.
const SYN: string[][] = [
  ["coriander", "cilantro"], ["aubergine", "eggplant"], ["courgette", "zucchini"], ["rocket", "arugula", "roquette"],
  ["spring onion", "scallion", "green onion"], ["prawn", "shrimp"], ["double cream", "heavy cream", "whipping cream"],
  ["single cream", "light cream"], ["icing sugar", "powdered sugar", "confectioners sugar", "confectioners"], ["caster sugar", "superfine sugar"],
  ["minced", "ground"], ["mince", "ground meat"], ["chickpea", "garbanzo"], ["cornflour", "cornstarch", "corn starch"], ["plain flour", "all-purpose flour", "all purpose flour", "ap flour"],
  ["strong flour", "bread flour"], ["beetroot", "beet"], ["swede", "rutabaga"], ["mangetout", "snow pea"], ["broad bean", "fava"], ["butter bean", "lima bean"],
  ["romaine", "cos"], ["lasagne", "lasagna"], ["biscuit", "cookie"], ["savoiardi", "ladyfinger"], ["fillet", "filet"], ["yoghurt", "yogurt"], ["chilli", "chili"],
  ["pepper", "capsicum", "bell pepper"], ["grill", "broil"], ["crisps", "potato chips"], ["chips", "fries"], ["tomato puree", "tomato paste"], ["passata", "tomato sauce"],
  ["bicarbonate of soda", "baking soda"], ["dark chocolate", "bittersweet chocolate", "semisweet chocolate"], ["treacle", "molasses"], ["golden syrup", "light corn syrup"],
  ["stock", "broth"], ["beef mince", "ground beef", "minced beef", "hamburger meat"], ["pork mince", "ground pork", "minced pork"], ["turkey mince", "ground turkey", "minced turkey"], ["chicken mince", "ground chicken", "minced chicken"], ["lamb mince", "ground lamb", "minced lamb"], ["clingfilm", "plastic wrap"], ["greaseproof paper", "parchment"], ["porridge", "oatmeal"],
  ["pak choi", "bok choy"], ["sweetcorn", "corn"], ["mushroom", "champignon"], ["squid", "calamari"], ["langoustine", "scampi", "dublin bay prawn"],
  // Chef's words: the same dish or component under a French, Italian, English or local name, or another spelling (06.12.2026).
  ["espuma", "foam"], ["tuile", "crisp", "wafer"], ["coulis", "fruit sauce"], ["brown butter", "beurre noisette"], ["tartare", "tartar"],
  ["dauphinois", "dauphinoise"], ["fondant au chocolat", "lava cake", "molten chocolate cake", "molten cake"],
  ["ile flottante", "floating island", "floating islands", "oeufs a la neige"], ["canele", "cannele"],
  ["knafeh", "kunafa", "kunafeh", "kanafeh"], ["pastilla", "bastilla", "bstilla"], ["tawook", "taouk", "tavuk"],
  ["sugar syrup", "simple syrup", "stock syrup", "gomme syrup"], ["beef cheek", "ox cheek"], ["calf's liver", "calves liver", "calf liver", "veal liver"],
  ["rib of beef", "cote de boeuf", "prime rib"], ["gugelhupf", "kugelhopf", "kouglof", "gugelhopf"], ["zhoug", "zhug", "skhug"],
  ["black pudding", "boudin noir", "blood sausage"], ["brown sauce", "hp sauce"], ["frangipane", "creme d'amande", "almond cream"],
  ["creme anglaise", "custard sauce", "vanilla sauce", "pouring custard"], ["creme patissiere", "pastry cream", "creme pat"], ["chantilly", "whipped cream"],
  ["pommes puree", "mashed potato", "mashed potatoes", "mash", "potato puree"], ["consomme", "clear soup"], ["bechamel", "white sauce"], ["jus", "gravy"],
  ["demi-glace", "demi glace", "demiglace"], ["sous-vide", "sous vide", "sousvide"], ["mille-feuille", "millefeuille", "mille feuille", "napoleon"],
  ["profiteroles", "cream puffs", "cream puff"], ["panna cotta", "pannacotta"], ["ceviche", "cebiche", "seviche"], ["shawarma", "shawerma", "chawarma"],
  ["hummus", "houmous", "humus"], ["baba ganoush", "baba ghanoush", "baba ghanouj", "moutabal", "mutabal"], ["falafel", "felafel"],
  ["kofta", "kofte", "kufta"], ["biryani", "biriyani", "briyani"], ["dal", "dhal", "daal"], ["gyoza", "potsticker", "potstickers", "jiaozi"],
  ["dim sum", "dimsum"], ["schnitzel", "escalope"], ["mayonnaise", "mayo"], ["vinaigrette", "french dressing"], ["aioli", "allioli"],
  ["ketchup", "catsup"], ["sorbet", "sorbetto"], ["ice cream", "gelato"], ["sweetbreads", "ris de veau"],
  ["scallop", "coquille saint-jacques", "saint jacques", "st jacques"], ["monkfish", "lotte", "anglerfish"],
  ["sea bass", "seabass", "branzino", "loup de mer"], ["sea bream", "dorade", "orata"], ["john dory", "saint pierre", "st pierre"],
  ["octopus", "pulpo", "polpo"], ["celeriac", "celery root"], ["jerusalem artichoke", "sunchoke", "topinambur"],
  ["porcini", "cep", "ceps", "penny bun"], ["girolle", "chanterelle"], ["morel", "morille"], ["filo", "phyllo", "fillo"],
  ["puff pastry", "pate feuilletee"], ["pate brisee", "shortcrust"], ["pate sucree", "sweet pastry"], ["genoise", "genoese"],
  ["doughnut", "donut"], ["gianduja", "gianduia"], ["shichimi", "togarashi"], ["courgette flower", "zucchini blossom", "squash blossom"],
  ["taramosalata", "taramasalata", "tarama"], ["baked alaska", "omelette norvegienne"], ["black rice", "forbidden rice"], ["cod", "skrei", "cabillaud"],
  ["grazing table", "charcuterie board", "charcuterie platter", "grazing board"],
];
const SYN_MAP = new Map<string, string[]>();
for (const g of SYN) for (const w of g) SYN_MAP.set(fold(w), g.map(fold).filter((x) => x !== fold(w)));
const SYN_RE: [RegExp, string[]][] = [...SYN_MAP].filter(([k]) => k.length > 2).map(([k, a]) => [new RegExp(`(^|[^\\p{L}])${k}(?=[^\\p{L}]|$)`, "u"), a]);
const stem = (t: string) => /^(tomat|potat)oe$/.test(t) ? t.slice(0, -1) : t.length > 4 && /ies$/.test(t) ? t.slice(0, -1) + "|" + t.slice(0, -3) + "y" : t.length > 4 && /(oes|shes|ches|xes|sses|zes)$/.test(t) ? t.slice(0, -2) : t.length > 3 && /[^su]s$/.test(t) ? t.slice(0, -1) : t; // only ever shortens a word, so a match can only widen
let VOCAB: Set<string> | null = null, vgen = 0;
function forget() { VOCAB = null; vgen++; }
const SHORT = new Set<string>(); // the words of three letters and less
const WORD = /[^\p{L}\p{N}]+/u;
const addWords = (V: Set<string>, text: string) => { for (const w of text.split(WORD)) (w.length > 3 ? V : SHORT).add(w); };
function vocab() {
  if (!VOCAB) { const V = (VOCAB = new Set<string>()); for (const r of R) addWords(V, r.hay); for (const h of prodHay) addWords(V, h); for (const k of SYN_MAP.keys()) addWords(V, k); }
  return VOCAB;
}
/** The words of 8,900 cards, read in small parts while the phone is idle: the first search does not have to wait for them. */
export async function warmSearch(rest: () => Promise<void>) {
  const V = new Set<string>(), n = R.length, g = vgen;
  for (let i = 0; i < n; i += 600) { await rest(); if (VOCAB || g !== vgen) return; for (let j = i; j < Math.min(n, i + 600); j++) addWords(V, R[j].hay); }
  await rest(); if (VOCAB || g !== vgen) return;
  for (const h of prodHay) addWords(V, h); for (const k of SYN_MAP.keys()) addWords(V, k); VOCAB = V;
}
function near(a: string, b: string, max: number) { // edit distance <= max (insert, delete, change, swap)
  if (Math.abs(a.length - b.length) > max) return false;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j), pp: number[] = [];
  for (let i = 1; i <= a.length; i++) {
    const cur = [i]; let best = i;
    for (let j = 1; j <= b.length; j++) {
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, pp[j - 2] + 1);
      cur.push(v); if (v < best) best = v;
    }
    if (best > max) return false; pp = prev; prev = cur;
  }
  return prev[b.length] <= max;
}
const fixCache = new Map<string, string>();
function fixTypo(t: string) { // a word that appears nowhere: the closest word that does
  if (t.length < 3 || /\d/.test(t)) return t;
  if (fixCache.has(t)) return fixCache.get(t)!;
  const V = vocab(); let out = t;
  if (t.length < 5) { // "egs": only when no word starts with it, and only to a word with the same first letter
    if (!SHORT.has(t) && ![...V].some((w) => w.startsWith(t))) out = [...V].filter((x) => x[0] === t[0] && x.length >= t.length && near(t, x, 1)).sort((a, b) => a.length - b.length)[0] || t;
    fixCache.set(t, out); return out;
  }
  if (![...V].some((w) => w.includes(t))) for (const max of t.length >= 8 ? [1, 2] : [1]) { const w = [...V].find((x) => near(t, x, max)); if (w) { out = w; break; } } // one slip before two
  fixCache.set(t, out); return out;
}
const FILLER = new Set(["and", "with", "the", "of", "con", "de", "del"]); // "chicken and rice": "and" was found in "sandwich"
/** The folded text, in English when it is Spanish, and with US/UK names swapped. */
function variants(q: string): string[] {
  // a slip is put right first, so that "zuchini" is courgette too; a Spanish word is not a slip
  const base = fold(q).trim().split(/\s+/).map((w) => (esToEn(w) === w && /^\p{L}+$/u.test(w) ? fixTypo(w) : w)).join(" "), strs = new Set([base]), en = esToEn(base); if (en) strs.add(en);
  for (const [re, alts] of SYN_RE) if (re.test(base) || re.test(en)) for (const a of alts) for (const s0 of [...strs]) if (strs.size < 10) strs.add(s0.replace(re, `$1${a}`));
  return [...strs];
}
/** Versions of the query to try: as typed (plurals stemmed, typos fixed) and with US/UK names swapped. */
export function queryAlts(q: string): string[][] {
  return variants(q).map((s1) => s1.split(/[^\p{L}\p{N}%]+/u).filter((t, _i, a) => (t.length > 1 || /\d/.test(t)) && !(a.length > 1 && FILLER.has(t))).map(stem));
}

const DIET: [RegExp, (h: HomeDish) => boolean][] = [
  [/(^| )(vegan[oa]?s?|plant[ -]based)(?= |$)/, (h) => h.dt > 1], [/(^| )(vegetarian[oa]?s?|veggie|meatless|meat[ -]free|sin carne)(?= |$)/, (h) => h.dt > 0],
  [/(^| )(gluten[ -]free|sin gluten)(?= |$)/, (h) => !h.al.includes(1)], [/(^| )(dairy[ -]free|lactose[ -]free|sin lactosa)(?= |$)/, (h) => !h.al.includes(7)]];
/** Home dishes for a search, for how many people it is asked and how much time there is: "quick pasta for 6". Nothing that quick: the quickest there are. */
export function homeHits(list: [string, HomeDish][], q: string, l: "en" | "es"): Hit[] {
  const q1 = guests(q).q, m = maxMin(q1); if (!m) return homeHits1(list, q1, l);
  const d = new Map(list), hits = homeHits1(list, relax(q1) ?? q1, l).map((x) => ({ x, t: homeTime(d.get(x.id)!).total })).sort((a, b) => a.t - b.t), fit = hits.filter((x) => x.t <= m);
  return (fit.length ? fit : hits).map((x) => x.x);
}
/** A slip in a word, the US, UK or Spanish name, and "vegan dinner" as any vegan dish. */
function homeHits1(list: [string, HomeDish][], q: string, l: "en" | "es"): Hit[] {
  let t = fold(q).replace(/\s+/g, " ").trim();
  for (const [re, ok] of DIET) if (re.test(t)) { list = list.filter(([, h]) => ok(h)); t = t.replace(re, "$1").replace(/ +/g, " ").trim(); t = relax(t) ?? t; }
  if (!queryWords(t).length) return findHome(list, "", l);
  for (const v of variants(t)) { const h = findHome(list, v, l); if (h.length) return h; }
  return [];
}

const SOFT = "Texture-Modified Meals (IDDSI)"; // for people who cannot chew: "ground beef" must not start with "Minced & Moist"
const EVERYDAY = new Set(["Healthy", "Meal Prep & Grab & Go", "Staff Canteen"]);
/** Among equal matches a home cook sees first what makes a dinner and keeps for the week, and last a batch for a canteen. */
const homeFit = (r: Recipe) => (r.w[0] === 2 ? 1 : 0) + (isDinner(r) ? 1 : 0) - (r.N >= 40 ? 2 : 0);
/** The same search, and when nothing has all the words, a search without "easy", "air fryer" or "dinner". `q` = the words it was done with, "" = dinners in general.
 *  `n` = the guests named in it ("beef for 100 guests"), 0 when none are. */
export function search(f: Filter): { list: Recipe[]; q: string | null; n: number } {
  const g = guests(f.q), ui = g.n ? { ...f, q: g.q } : f, s = search1(ui); if (s.list.length || !ui.q.trim()) return { ...s, n: g.n };
  // still nothing: leave out the words no card has, then one word at a time. In English the last word is the dish ("spicy mango chicken"), in Spanish the first
  const ws = [...new Set((relax(ui.q) ?? fold(ui.q)).split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 2 && !FILLER.has(w)))].slice(0, 6), known1 = ws.filter((w) => filtered({ ...ui, q: w }).length);
  const tries = known1.length < ws.length ? [known1] : []; if (known1.length > 1) for (const i of known1.keys()) tries.push(known1.filter((_, k) => k !== (lang.v === "es" ? known1.length - 1 - i : i)));
  for (const t of tries) { const q = t.map((w) => queryAlts(w)[0]?.[0]?.split("|")[0] || w).join(" "), list = q ? filtered({ ...ui, q }) : []; if (list.length) return { list, q, n: g.n }; }
  return { list: [], q: null, n: g.n };
}
function search1(ui: Filter): { list: Recipe[]; q: string | null } {
  const ideas = !!ui.home && (wantsIdeas(ui.q) || potWords(ui.q)), list = ideas ? [] : filtered(ui); if (list.length || !ui.q.trim()) return { list, q: null };
  const q = relax(ui.q); if (q === null) return { list, q };
  const more = filtered({ ...ui, q }); if (q) return { list: more, q };
  const any = more.filter((r) => (r.tg[0] === 3 || r.tg[0] === 4) && r.w[0] === 2 && r.N < 40 && r.kcal >= 250 && D.folders[r.f][0] !== SOFT);
  const plain = (r: Recipe) => (EVERYDAY.has(D.folders[r.f][0]) ? 0 : r.lines.length < 6 ? 2 : 1); // under six products it is a noodle dough or a cheese sauce
  return { list: ui.sort === "rel" ? any.sort((a, b) => plain(a) - plain(b)) : any, q };
}
export function filtered(ui: Filter): Recipe[] {
  const alts = ui.q.trim() ? queryAlts(ui.q) : [], soft = /iddsi|dysphagia|moist|puree|texture|level/i.test(ui.q);
  // the words next to each other ("fried rice", "beef mince") and as whole words ("carb" is not Carbonada) come first
  const words = alts.map((toks) => toks.map((t) => new RegExp(`(^|[^a-z0-9])(${t})[a-z]{0,2}([^a-z0-9]|$)`)));
  const near2 = alts.map((toks) => { if (toks.length < 2) return null; const run = (a: string[]) => a.map((t) => `(${t})[a-z]{0,2}`).join("[ ,-]+"); // two words in any order: "pollo asado" is "chicken roast"
    return new RegExp(`(^|[^a-z0-9])(${run(toks)}${toks.length === 2 ? "|" + run([toks[1], toks[0]]) : ""})([^a-z0-9]|$)`); });
  const typed = fold(ui.q).trim();
  const out: [Recipe, number][] = [];
  for (const r of R) {
    if (ui.only && !ui.only.has(r.id)) continue;
    if (ui.coll >= 0 && !inColl(r, ui.coll)) continue;
    if (ui.sub && (r.f !== ui.coll || subOf(r) !== ui.sub)) continue;
    if (ui.course != null && ui.course >= 0 && r.tg[0] !== ui.course) continue;
    if (ui.main != null && ui.main >= 0 && r.tg[1] !== ui.main) continue;
    if (ui.cui != null && ui.cui > -2 && r.tg[2] !== ui.cui) continue; // -2 any cuisine, -1 international
    if (ui.diet && r.diet < ui.diet) continue;
    if (ui.free.size && r.algs.some((a) => ui.free.has(a))) continue;
    if (ui.low && !(r.kcal > 0 && r.kcal <= 400)) continue;
    if (ui.not?.size && r.lines.some((l) => ui.not!.has(l[0]))) continue;
    let score = -1;
    if (alts.length) {
      for (const [n, toks] of alts.entries()) {
        let sc = 0, ok = toks.length > 0, inT = ok;
        for (const [k, t] of toks.entries()) {
          const o = t.includes("|") ? t.split("|") : [t], has = (h: string) => o.some((x) => h.includes(x)); // "cookies": cookie or cooky
          if (has(r.tl) || (r.te && has(r.te))) { const T = has(r.tl) ? r.tl : r.te!; const w = words[n][k].test(T); sc += (o.some((x) => T.startsWith(x)) ? 6 : 4) - (w ? 0 : 2); inT &&= w; } else if (has(r.hay)) { sc += 2; inT = false; }
          else if (r.lines.some((l) => has(prodHay[l[0]]))) { sc += 1; inT = false; } else { ok = false; break; }
        }
        const both = near2[n];
        if (ok && both) { if (both.test(r.tl)) sc += 4; else if (both.test(r.hay)) sc += 2; else if (r.lines.some((l) => both.test(prodHay[l[0]]))) sc += 3; }
        // one word finds hundreds: the dishes people mean come first, and the name typed in full before them all
        if (ok && inT) sc += KNOWN_UP[known(r)] + (r.tl === typed || r.te === typed ? 8 : 0);
        if (ok && n) sc = Math.max(0, sc - 2.5); // another name of the same thing: "gravy" is gravy before jus
        if (ok && sc > score) score = sc;
      }
      if (score < 0) continue;
      if (!soft && D.folders[r.f][0] === SOFT) score -= 5;
      if (ui.home) score += homeFit(r) / 2;
    } else score = 0;
    out.push([r, score]);
  }
  if (ui.sort === "az") out.sort((a, b) => rt(a[0]).localeCompare(rt(b[0])));
  else if (ui.sort === "kcal") out.sort((a, b) => (a[0].kcal || 9999) - (b[0].kcal || 9999));
  else if (alts.length) {
    out.sort((a, b) => b[1] - a[1] || rt(a[0]).localeCompare(rt(b[0])));
    // the second card of one name waits behind the other dishes, so that the first screen shows a choice
    const seen = new Set<string>(); for (const x of out) { const h = headName(x[0]); if (seen.has(h)) x[1] -= 4; seen.add(h); }
    out.sort((a, b) => b[1] - a[1]);
  }
  else { out.sort((a, b) => rt(a[0]).localeCompare(rt(b[0]))); if (ui.lead) return knownFirst(out.map((x) => x[0]), ui.lead); }
  return out.map((x) => x[0]);
}
let KN: { n: number; many: Map<string, number>; at: Map<string, number> } | null = null;
const KNOWN_UP = [0, 1, 1, 4, 6];
const headName = (r: Recipe) => r.name.split(" · ")[0].toLowerCase();
/** How well people know the dish, 0 to 4 (known.ts); counted when a list first meets it. */
export function known(r: Recipe): number {
  if (KN?.n !== R.length) { const many = new Map<string, number>(); for (const x of R) many.set(headName(x), (many.get(headName(x)) || 0) + 1); KN = { n: R.length, many, at: new Map() }; }
  let s = KN.at.get(r.id); if (s === undefined) KN.at.set(r.id, (s = knownScore(r.name, KN.many.get(headName(r))!))); return s;
}
/** A list by the alphabet with the dishes people know in front, then those of the open holiday; the second card of one name waits behind them. */
function knownFirst(list: Recipe[], season: Set<string>): Recipe[] {
  const seen = new Set<string>(), rank = new Map(list.map((r) => { const s = known(r), again = seen.has(headName(r)); seen.add(headName(r)); return [r, Math.max(again ? Math.min(s, 2) : s, season.has(r.id) ? 2.5 : 0)]; }));
  return [...list].sort((a, b) => rank.get(b)! - rank.get(a)!);
}

/* ---------- what can I cook: search by the products you have ---------- */
const STAPLE = new Set(["salt", "sugar", "black pepper, ground", "olive oil", "sunflower oil", "water"]);
/** Products whose name matches the text, the most used first. In Spanish "pollo" is chicken, not pollock. */
let use: number[] | null = null;
export function findProducts(q: string, n = 8, es = false): number[] {
  const t0 = fold(q).trim(); if (t0.length < 2) return [];
  if (!use) { use = D.products.map(() => 0); for (const r of R) for (const [pi] of r.lines) use[pi] = (use[pi] || 0) + 1; }
  const sp = es && names.v ? names.v : null; // in Spanish the Spanish names answer too
  const en = es ? esStart(t0) : "", ts = en ? [en] : variants(t0), rank = new Map<number, number>();
  const see = (i: number, h: string, t: string) => { const st = h.startsWith(t) ? 0 : h.includes(" " + t) ? 1 : h.includes(t) || allWords(h, t) ? 2 : 3; if (st < 3) rank.set(i, Math.min(st, rank.get(i) ?? 3)); };
  prodHay.forEach((h, i) => { if ((use![i] || 0) > 0) { for (const t of ts) see(i, h, t); const n = sp?.[D.products[i][0]]; if (n) see(i, fold(n), t0); } });
  const made = (i: number) => (MADE_OF.test(prodHay[i]) && !ts.some((t) => MADE_OF.test(t)) ? 1 : 0); // the chicken before its stock
  const list = [...rank.keys()].sort((a, b) => rank.get(a)! - rank.get(b)! || made(a) - made(b) || use![b] - use![a]);
  return [...new Set(list.map(leadOf))].slice(0, n); // one product once, not under each of its names
}
/* ---------- one product under two names ---------- */
/** "Flaked almonds" and "Almonds, flaked" are one thing to buy: the same words in another order, or one of many. */
const wordKey = (n: string) => (fold(n).match(/[a-z0-9]+/g) || []).filter((w) => !/^(and|or|the|of)$/.test(w)).map((w) => w.replace(/(es|s)$/, "")).sort().join(" ");
let ALSO: Map<string, string> | null = null; // "minced beef" -> "beef mince": two names for one product, listed in sameProduct.ts
const also = (k: string) => (ALSO ??= new Map(SAME.flatMap((g) => g.map((n): [string, string] => [wordKey(n), wordKey(g[0])])))).get(k) ?? k;
/** Kilograms and litres of one product add up (the library counts 1 L as 1 kg); pieces do not. */
const unitKey = (p: Product) => ((p[2] === "kg" || p[2] === "L") && p[4] === 1000 ? "kg" : p[2]);
const sameKey = (p: Product) => also(wordKey(p[0])) + "|" + unitKey(p);
let TW: { of: Product[]; lead: number[]; all: Map<number, number[]>; at: Map<string, number> } | null = null;
function twinTable() {
  if (TW && TW.of === D.products) return TW;
  const n = D.products.map(() => 0); for (const r of R) for (const [pi] of r.lines) n[pi] = (n[pi] || 0) + 1;
  const by = new Map<string, number[]>(), lead: number[] = [], all = new Map<number, number[]>(), at = new Map<string, number>();
  D.products.forEach((p, i) => { if (p[5] === "My product") return; const k = sameKey(p); by.set(k, [...(by.get(k) || []), i]); });
  for (const g of by.values()) { g.sort((a, b) => n[b] - n[a] || a - b); all.set(g[0], g); for (const i of g) lead[i] = g[0]; }
  D.products.forEach((p, i) => { const j = lead[i] ?? i; if (!at.has(p[0])) at.set(p[0], j); });
  return (TW = { of: D.products, lead, all, at });
}
let LOC: { of: unknown; at: Map<string, string> } | null = null;
/** The library product a cook means by a name typed in Spanish: "mantequilla" is Butter. Of several, the one most cards use. */
export function libName(name: string): string | null {
  const t = twinTable(), d = names.v;
  if (!LOC || LOC.of !== (d || t)) {
    const n = new Map<string, number>(), at = new Map<string, string>(); for (const r of R) for (const [pi] of r.lines) { const k = D.products[pi][0]; n.set(k, (n.get(k) || 0) + 1); }
    for (const p of D.products) { const es = d?.[p[0]]; if (!es) continue; const k = fold(es), was = at.get(k); if (!was || (n.get(p[0]) || 0) > (n.get(was) || 0)) at.set(k, p[0]); }
    LOC = { of: d || t, at };
  }
  return LOC.at.get(fold(name).trim()) ?? null;
}
/** The product that stands for all its twins: the name most cards use. */
export const leadOf = (pi: number) => twinTable().lead[pi] ?? pi;
/** Every name of a product, the leading one first. A name outside the library is alone. */
export function namesOf(name: string): string[] { const t = twinTable(), i = t.at.get(name), g = i == null ? null : t.all.get(i); return g ? [...new Set(g.map((x) => D.products[x][0]))] : [name]; }
const allWords = (h: string, t: string) => t.split(" ").every((w) => h.startsWith(w) || h.includes(" " + w));
export const isStaple = (pi: number) => STAPLE.has(fold(D.products[pi]?.[0] || ""));
export interface Have { r: Recipe; hit: number; miss: number }
export type Pick = number | string; // one product, or a word that stands for every product with it in the name
// having a chicken is not having chicken stock, and rice vinegar does not come out of a bag of rice
const MADE_OF = /\b(stock|broth|bouillon|bones?|carcass(es)?|blood|feet|gizzards|hearts|livers?|starch|flour|syrup|vinegar|paper|powder|noodles?|pasta|pappardelle|tagliatelle|vermicelli|tarhonya|gnocchi|crisps|icing|paste|ketchup|chocolate|peelings|bars|cakes|wafers|wine|pudding|free)\b|(^|[a-z] )fat\b|\bskin\b(?!-)/;
const OTHER: Record<string, RegExp> = { milk: /coconut|almond|oat|soy|condensed/, cream: /cheese|ice cream|coconut|tartar/, butter: /peanut|cocoa|almond|beans?|lettuce/, potato: /sweet/, egg: /garden|wash/, pepper: /black|white|sichuan|ground|cayenne/, bean: /coffee|vanilla|sprout|curd|sauce/, onion: /powder|fried/, cheese: /cake/, bread: /breadfruit|spice/, corn: /corned|corn-fed|cornflour/ };
/** Product indexes a pick stands for; `have` = only what somebody who has it really has (for "without chicken" the stock counts too). */
export function pickSet(k: Pick, have = false): Set<number> {
  if (typeof k === "number") return new Set([k]);
  const t = fold(k).trim(), out = new Set<number>(), no = OTHER[t];
  prodHay.forEach((h, i) => { if (allWords(h, t) && !(have && ((MADE_OF.test(h) && !MADE_OF.test(t)) || no?.test(h)))) out.add(i); });
  return out;
}
/** Does a product name written another way ("Chicken thighs", "Beef mince, 5% fat") answer the pick? For the home recipes, which have their own names. */
export function pickMatch(k: Pick): (name: string) => boolean {
  const word = typeof k === "string", t = (word ? fold(k) : (prodHay[k] || "?").replace(/\(.*?\)|,.*$/g, "")).trim().split(/\s+/).map((w) => (w.length > 3 ? w.replace(/(o|ch|sh|x)es$|s$/, "$1") : w)).join(" "), no = OTHER[t];
  return (name) => { const h = fold(name); return allWords(h, t) && !((MADE_OF.test(h) && !MADE_OF.test(t)) || no?.test(h)); };
}
/** The whole word a typed start stands for: "chick" → "chicken", "mushr" → "mushroom", "ground beef" → "beef mince", in Spanish "poll" → "chicken". */
export function completeWord(q: string, es = false) {
  const t = fold(q).trim(); if (t.length < 3) return "";
  const sp = es ? esStart(t) : ""; if (sp) return sp;
  let best = "", bn = 0;
  if (t.includes(" ")) { for (const w of variants(t)) { const c = pickSet(w, true).size; if (c > bn) { best = w; bn = c; } } return best; }
  const n = new Map<string, number>(), one = (w: string) => (w.length < 4 || /(ss|ies|us)$/.test(w) ? w : w.replace(/(o|ch|sh|x)es$/, "$1").replace(/s$/, ""));
  for (const h of prodHay) for (const w of h.split(/[^\p{L}]+/u)) if (w.startsWith(t)) n.set(one(w), (n.get(one(w)) || 0) + 1);
  for (const [w, c] of n) if (c > bn || (c === bn && w.length < best.length)) { best = w; bn = c; }
  return best;
}
export const pickName = (k: Pick) => (typeof k === "number" ? D.products[k]?.[0] || "" : "Any " + k);
/** Recipes that use the picks. Most picks used first, then the fewest products still to buy (salt, sugar, pepper and oils do not count). */
export function byProducts(picks: Pick[], base: Recipe[]): Have[] {
  if (!picks.length) return [];
  const sets = picks.map((k) => pickSet(k, true)), all = new Set<number>(); sets.forEach((x) => x.forEach((i) => all.add(i)));
  const out: Have[] = [];
  for (const r of base) {
    let miss = 0; const ids = new Set<number>();
    for (const [pi] of r.lines) { ids.add(pi); if (!all.has(pi) && !isStaple(pi)) miss++; }
    let hit = 0; for (const st of sets) { for (const i of st) if (ids.has(i)) { hit++; break; } }
    if (hit) out.push({ r, hit, miss });
  }
  return out.sort((a, b) => b.hit - a.hit || a.miss - b.miss || a.r.t.localeCompare(b.r.t));
}

/* ---------- dish picture ---------- */
/** The drawing of a card, worked out when it is first shown (rules in dishArt.ts). Kept beside the card, not on it:
 *  a screen may hold the card in its own state, which must not change while it is drawn. */
const pics = new WeakMap<Recipe, string>();
export function dishPic(r: Recipe): string {
  const seen = pics.get(r); if (seen) return seen;
  let meat = 0, fish = 0; for (const [pi, g] of r.lines) { const p = D.products[pi]; if (p[2] === "pcs") continue; if (p[1] === 0) meat += g; else if (p[1] === 1) fish += g; }
  const pic = dishArt({ t: r.tl, s: fold(r.s), folder: D.folders[r.f][0], tg: r.tg, semi: r.semi, meat, fish });
  pics.set(r, pic); return pic;
}
import { DISHA, FST, ALG } from "./constants";
import { folderArt } from "./cardArt";
/** Any name from dishArt.ts or cardArt.ts is a file in img/dish (tests check it); DISHA keeps the old names of saved cards. */
export const dishImg = (k: string) => ROOT + "img/dish/" + (DISHA[k] || k || "pot") + ".webp";
export const folderStyle = (i: number): [number, string] => { const n = D.folders[i]?.[0]; return [FST[n]?.[0] ?? 150, folderArt(n) || FST[n]?.[1] || "pot"]; };

/* ---------- the cook's own recipes: save, delete, backup ---------- */
/** Allergen numbers follow the EU order (Reg. 1169/2011 Annex II) since 04.12.2026: 12 Sulphites, 13 Lupin, 14 Molluscs.
 *  Recipes saved before that carry no av and have 12 and 14 the other way round: euAlgs swaps them once and marks them. */
export const ALG_V = 2;
export const swapOld = (a: number) => (a === 12 ? 14 : a === 14 ? 12 : a);
export function euAlgs<T extends { algs?: number[]; av?: number }>(u: T): T {
  if (u && typeof u === "object" && u.av !== ALG_V) { u.algs = (Array.isArray(u.algs) ? u.algs.map(Number) : []).map(swapOld).sort((a, b) => a - b); u.av = ALG_V; }
  return u;
}
export function mineSave(u: Mine) {
  u.av ??= ALG_V;
  // "Mantequilla" from the list is saved as Butter, so its price, allergens and order line work in both languages; a sub-recipe of the cook keeps its name
  u.ing = u.ing.map(([n, q]) => [SEMI.has(key(String(n))) ? n : libName(String(n)) ?? n, q]);
  const a = read<Mine[]>(KEYS.mine, []); const i = a.findIndex((x) => x.id === u.id); u.up = Date.now(); u.updatedAt = u.up;
  u.ver = (i >= 0 ? Number(a[i].ver) || 1 : 0) + 1;
  if (i >= 0) a[i] = u; else a.unshift(u); write(KEYS.mine, a); mineSync();
}
export function mineRemove(id: string) { write(KEYS.mine, read<Mine[]>(KEYS.mine, []).filter((x) => x.id !== id)); mineSync(); }
export const mineBackup = () => JSON.stringify({ app: "chefsheet", kind: "my-recipes", v: 1, recipes: read<Mine[]>(KEYS.mine, []) }, null, 1);
/** Restores a backup file; recipes with the same id are replaced. Returns how many were read, or -1 if the file is not a backup. */
export function mineRestore(text: string) {
  try {
    const j = JSON.parse(text); const list = Array.isArray(j) ? j : j.recipes; if (!Array.isArray(list)) return -1;
    const a = read<Mine[]>(KEYS.mine, []); let n = 0;
    for (const u of list) {
      if (!u || !u.name || !Array.isArray(u.ing)) continue;
      u.id = String(u.id || "u" + Date.now().toString(36) + n); euAlgs(u); u.algs = u.algs.filter((x: number) => (ALG as Record<number, string>)[x]); u.steps = Array.isArray(u.steps) ? u.steps.map(String) : [];
      const i = a.findIndex((x) => x.id === u.id); if (i >= 0) a[i] = u; else a.push(u); n++;
    }
    write(KEYS.mine, a); mineSync(); return n;
  } catch { return -1; }
}

/** A library recipe as a draft of the cook's own recipe ("Make it mine"). Components are flattened, yield lines and component references are left out. */
export function mineDraft(r: Recipe, d: Detail): Omit<Mine, "id"> {
  const ing: [string, number | string][] = [], steps: string[] = [], many = d.c.length > 1;
  const comps = new Set(d.c.map((c) => fold(c[0] || "")).filter(Boolean)); // a component used in another one is already counted by its own lines
  for (const c of d.c) {
    for (const x of c[2]) { if (/^(cooked |total )?yield/i.test(x[0]) || /\([A-Z]\)\s*$/.test(x[0]) || (many && comps.has(fold(x[0].replace(/\s*\([^)]*\)\s*$/, ""))))) continue; ing.push([x[0], x[1]]); }
    for (const st of stepsIn(d, c)) steps.push(many && c[0] ? headIn(d, c) + ": " + st : st);
  }
  return { name: (isEs(d) && titles.v?.[r.id]) || r.name, N: r.N, pg: r.pu === "g" || !r.pu ? r.pg || 0 : 0, kcal: r.kcal || 0, diet: r.diet || 0, algs: [...r.algs], ing, steps, st: storeIn(d), from: r.id };
}
