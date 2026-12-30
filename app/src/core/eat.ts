// What people at the table do not eat, and swapping dishes inside a week: which home dishes fit an evening, best ones first.
// Pure (no stores), so it is unit-tested. The answer itself is kept in bb-eat (weekState.svelte.ts).
import type { Recipe } from "./catalog";
import { hasAlcohol, hasGelatine, hasPork } from "./menuIdea";
import { SET_DAYS, prodKey, session, type HomeData, type HomeDish, type HomeSet } from "./home";

/** `no`: letters of EAT; `al`: EU allergen numbers (constants.ts ALG); `not`: dishes answered with "not again" in the diary, never kept in bb-eat. */
export interface Eat { no: string; al: number[]; not?: string[] }
export const NO_EAT: Eat = { no: "", al: [] };
/** v = no meat or fish, w = nothing from animals, the rest are the letters of HomeDish.m */
export const EAT: [k: string, name: string][] = [["v", "Meat and fish"], ["w", "Anything from animals"], ["p", "Pork"], ["b", "Beef"], ["l", "Lamb"], ["c", "Chicken and turkey"], ["f", "Fish and seafood"], ["a", "Wine and beer in food"]];
/** The allergens people ask about most come first; the rest open on a tap. */
export const EAT_AL = [7, 1, 3, 8, 5, 6, 9, 10, 11, 4, 2, 14, 12, 13];

export const cleanEat = (x: any): Eat => ({ no: [...new Set(String(x?.no || ""))].filter((c) => EAT.some((e) => e[0] === c)).join(""), al: (Array.isArray(x?.al) ? x.al : []).filter((n: unknown) => EAT_AL.includes(n as number)) });
export const eatsAll = (e: Eat) => !e.no && !e.al.length;
export function fits(h: Pick<HomeDish, "dt" | "m" | "al">, e: Eat) {
  if (e.no.includes("w") ? h.dt < 2 : e.no.includes("v") && h.dt < 1) return false;
  return ![...h.m].some((c) => e.no.includes(c)) && !h.al.some((a) => e.al.includes(a));
}
const KIND: [string, RegExp][] = [["b", /\b(beef|veal|calf|sujuk|oxtail|bresaola|bison|(?:beef|sirloin|rib-?eye|flank|hanger|rump) steak)\b/i], ["l", /\b(lamb|mutton|kid goat)\b/i], ["c", /\b(chicken|turkey|duck|goose|poultry|poussin|capon|quail|guinea fowl|foie gras)\b(?! of the woods)/i]];
/** The same letters for a library card, read from its products (names in English). */
export function cardKinds(r: Recipe, prod: string[]): string {
  const n = r.lines.map(([p]) => prod[p] || "");
  const drink = hasAlcohol(r, prod) ? "a" : ""; if (r.diet > 0) return drink; // the vegetarian mark is checked by hand: "Pork Brine" has no pork
  return (hasPork(r, prod) || hasGelatine(r, prod) ? "p" : "") + KIND.filter(([, x]) => n.some((y) => x.test(y))).map((x) => x[0]).join("") + (r.algs.some((a) => a === 2 || a === 4 || a === 14) ? "f" : "") + drink;
}
export const cardFits = (r: Recipe, prod: string[], e: Eat) => eatsAll(e) || fits({ dt: r.diet, al: r.algs, m: cardKinds(r, prod) }, e);

const SERVE: [RegExp, (e: Eat) => boolean][] = [
  [/yog|cream|feta|cheese|butter|\bmilk|naan|porridge/i, (e) => e.no.includes("w") || e.al.includes(7)],
  [/bread|toast|pasta|spaghetti|tagliatelle|orzo|bulgur|couscous|naan|\brolls?\b|buns|crackers|pitta|porridge/i, (e) => e.al.includes(1)]];
/** "Serve with: bread and feta" is not for a table without milk. Read from the English text. */
export const serveFits = (text: string, e: Eat) => !SERVE.some(([re, no]) => no(e) && re.test(text));

/** An evening after the second day comes from the freezer, so the dish has to freeze. */
export const canServe = (h: HomeDish, days: number[]) => h.fz > 0 || Math.max(0, ...days) <= 2;

/** Bought products (not from the home shelf) that a dish shares with the others: less of a pack is left over. */
export function shared(h: HomeDish, others: HomeDish[]): string[] {
  const have = new Set(others.flatMap((o) => o.i.filter((x) => !x[3].includes("p")).map((x) => prodKey(x[5]))));
  const seen = new Set<string>(), out: string[] = [];
  for (const x of h.i) { const k = prodKey(x[5]); if (!x[3].includes("p") && have.has(k) && !seen.has(k)) { seen.add(k); out.push(k); } }
  return out;
}
const meat = (h: HomeDish) => [...h.m].filter((c) => "pblcf".includes(c));

/** Dishes for these days, best first: shared products, another meat than the rest of the week (none in a week without meat), a soup for a soup. */
export function options(d: HomeData, others: string[], days: number[], eat: Eat, was = "", hist: string[] = [], liked: string[] = []): string[] {
  const rest = others.map((x) => d.r[x]).filter(Boolean), light = new Set(d.sets.map((s) => s.r[2])), soup = was ? light.has(was) : Math.max(0, ...days) <= 2;
  const busy = new Set(rest.flatMap(meat));
  const mark = (id: string) => {
    const h = d.r[id], m = meat(h);
    return shared(h, rest).length * 2 + (light.has(id) === soup ? 6 : 0) + (m.length ? (!busy.size && rest.length > 1 ? -12 : m.some((c) => busy.has(c)) ? -3 : 1) : 1) - (hist.includes(id) ? 3 : 0) + (liked.includes(id) ? 5 : 0)
      - Math.max(0, session([...rest, h]).total - 200) / 8; // two ovens at different temperatures would take the whole Sunday
  };
  return Object.keys(d.r).filter((id) => !d.r[id].c && id !== was && !others.includes(id) && !eat.not?.includes(id) && canServe(d.r[id], days) && fits(d.r[id], eat))
    .map((id) => [id, mark(id)] as const).sort((a, b) => b[1] - a[1] || d.r[a[0]].n[0].localeCompare(d.r[b[0]].n[0])).map((x) => x[0]);
}

/** Dishes and sides that use up a product, the closest amount first; not the ones already in the week. */
export function useUp(d: HomeData, key: string, left: number, have: string[], eat: Eat): HomeDish[] {
  const all = [...Object.entries(d.r).filter(([id]) => !have.includes(id)).map((x) => x[1]), ...Object.values(d.sd)];
  return all.flatMap((h) => { const x = h.i.find((y) => prodKey(y[5]) === key && !y[3].includes("p")); return x && fits(h, eat) ? [{ h, off: Math.abs((x[2] === "can" ? x[1] % 1 || 1 : x[0] / 30) - left) }] : []; })
    .sort((a, b) => a.off - b.off).slice(0, 2).map((x) => x.h);
}

/** A set for this table: dishes that do not fit are replaced. `out` = [taken out, put in]; `ok` = false when nothing fits an evening. */
export interface Fitted { r: string[]; out: [string, string][]; ok: boolean }
let seen = new Map<string, Fitted>(), seenFor = "";
/** The list, its filters and every card ask for the same set: worked out once for one answer. */
export function fitSet(d: HomeData, s: HomeSet, eat: Eat): Fitted {
  const k = [eat.no, eat.al, eat.not || ""].join("|"); if (k !== seenFor) { seen = new Map(); seenFor = k; }
  let f = seen.get(s.id); if (!f) seen.set(s.id, (f = work(d, s, eat))); return f;
}
function work(d: HomeData, s: HomeSet, eat: Eat): Fitted {
  const r: string[] = [...s.r], out: [string, string][] = []; let ok = true;
  if (eatsAll(eat) && !eat.not?.length) return { r, out, ok };
  s.r.forEach((id, i) => {
    if (fits(d.r[id], eat) && !eat.not?.includes(id)) return;
    const to = options(d, [...r.filter((_, j) => j !== i), ...s.r.filter((_, j) => j !== i)], SET_DAYS[i], eat, id)[0];
    if (to) { r[i] = to; out.push([id, to]); } else ok = false;
  });
  return { r, out, ok };
}
/** The sets this table can eat, those with the fewest changed dishes first. */
export const fitSets = (d: HomeData, e: Eat) => d.sets.map((s) => ({ s, f: fitSet(d, s, e) })).filter((x) => x.f.ok).sort((a, b) => a.f.out.length - b.f.out.length);
/** The ids in the address of a set ("?d=a,b,c") when they are three known dishes that suit their evenings. */
export function pickIds(d: HomeData, q: string | null): string[] | null {
  const a = (q || "").split(",");
  return a.length === 3 && new Set(a).size === 3 && a.every((x, i) => d.r[x] && canServe(d.r[x], SET_DAYS[i])) ? a : null;
}
export const setTime = (d: HomeData, ids: string[]) => session(ids.map((x) => d.r[x]));
/** The usual side of a dish that this table eats, "" when it needs none. */
export const usualSide = (d: HomeData, h: HomeDish, e: Eat) => (h.sd || []).find((k) => d.sd[k] && fits(d.sd[k], e)) || "";
/** Sides for a dish: its own first, then the rest. */
export const sides = (d: HomeData, h: HomeDish | undefined, e: Eat) => { const own = h?.sd || []; return [...own, ...Object.keys(d.sd).filter((k) => !own.includes(k))].filter((k) => d.sd[k] && fits(d.sd[k], e)); };
