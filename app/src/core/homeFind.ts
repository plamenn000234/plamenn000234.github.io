// Finding a home dish by its name or by what is in the fridge: "chicken leek", "cream, spinach", "patatas".
import { fold } from "./util";
import { loc, type HomeDish } from "./home";
import type { Lang } from "./i18n.svelte";
interface Hay { name: string; /** what its name says it is made without */ no: string; fresh: [string, string][]; dry: [string, string][] }
export interface Hit { id: string; uses: string[] }
// each word is looked up in the plain English, in the words of the region and in Spanish
const words = (s: string) => fold(s).split(/[^a-z0-9]+/).filter(Boolean);
/** A word matches from its first letters. In the English app a Spanish word matches only whole (marked ~word~): "jam" is not jamón. */
const text = (x: [string, string], l: Lang) => " " + words(x[0] + " " + loc(x, l)).join(" ") + " " + (l === "es" ? "" : words(x[1]).map((w) => "~" + stem(w) + "~").join(" "));
const shown = (x: [string, string], l: Lang) => loc(x, l).replace(/,.*$|\s*\(.*\)/g, "");
const cache = new WeakMap<HomeDish, Record<string, Hay>>();
function hay(h: HomeDish, l: Lang): Hay {
  const c = cache.get(h) || {}; cache.set(h, c);
  const no = (i: 0 | 1, re: RegExp) => re.exec(h.n[i])?.[1] || "";
  return (c[l] ||= {
    no: text([no(0, /\bwithout (.+)$/i), no(1, /\bsin (.+)$/i)], l),
    name: text(h.n, l) + (h.c === "b" ? " breakfast brunch snack desayuno" : h.c === "s" ? " dessert sweet snack postre dulce merienda" : ""),
    // chicken stock is not chicken, and nobody looks for a dinner by its black pepper: these count only when nothing fresh answers
    ...h.i.reduce((a, x) => { const n: [string, string] = [x[5], x[6]]; a[x[3] === "p" || x[4] === 6 || /\bstock\b/i.test(x[5]) ? "dry" : "fresh"].push([shown(n, l), text(n, l)]); return a; }, { fresh: [] as [string, string][], dry: [] as [string, string][] }),
  });
}
/** "onions" also finds onion, "tomates" tomate, "potatoes" potato. */
function stem(w: string) { return w.length > 3 ? w.replace(/(?<=o)es$|s$/, "") : w; }
/** Pork chops are not chopped tomatoes, spring rolls are not rolled pastry. */
const NOUN = /^(chop|roll)$/;
/** Roast chicken is not noodles with chicken and roasted peanuts: these words count only in the name of a dish. */
const WAY = /^(roast|fried|grilled|stuffed|asado|asada|frito|frita)$/;
export const queryWords = (q: string) => fold(q).split(/[^a-z0-9]+/).filter((w) => w.length > 1 && !/^(and|with|or|con|de|la|el|los|las|al|del|en)$/.test(w)).map(stem);
/** Dishes that have every word of the query, with the products that answered it. */
export function findHome(list: [string, HomeDish][], q: string, l: Lang): Hit[] {
  const ws = queryWords(q); if (!ws.length) return list.map(([id]) => ({ id, uses: [] }));
  const H = list.map(([id, h]) => ({ id, y: hay(h, l) })), has = (t: string, w: string) => (NOUN.test(w) ? new RegExp(` ${w}s? `).test(t + " ") : t.includes(" " + w) || t.includes("~" + w + "~"));
  const wide = ws.map((w) => !H.some(({ y }) => y.fresh.some((x) => has(x[1], w))));
  const wo = ws.some((w) => w === "without" || w === "sin");
  return H.flatMap(({ id, y }) => {
    if (!wo && ws.some((w) => has(y.no, w))) return []; // a cake without eggs is no answer to "eggs"
    const uses = new Set<string>();
    const ok = ws.every((w, i) => { if (ws.length > 1 && WAY.test(w)) return has(y.name, w); const got = (wide[i] ? y.dry : y.fresh).filter((x) => has(x[1], w)); for (const x of got) uses.add(x[0]); return got.length > 0 || has(y.name, w); });
    return ok ? [{ id, uses: [...uses], named: ws.filter((w) => has(y.name, w)).length }] : [];
  }).sort((a, b) => b.named - a.named).map(({ id, uses }) => ({ id, uses })); // the words in its name: "tomato soup" is tomato soup first
}
/** "What can I cook?" for the home dishes, by their own products: how many of the picks each uses and how many products are still to buy (the store cupboard does not count). */
export function homeHave(list: [string, HomeDish][], picks: ((name: string) => boolean)[]): { id: string; hit: number; miss: number }[] {
  return list.map(([id, h]) => { const names = h.i.map((x) => x[5]); return { id, hit: picks.filter((p) => names.some(p)).length, miss: h.i.filter((x) => x[3] !== "p" && !picks.some((p) => p(x[5]))).length }; })
    .filter((x) => x.hit).sort((a, b) => b.hit - a.hit || a.miss - b.miss);
}
