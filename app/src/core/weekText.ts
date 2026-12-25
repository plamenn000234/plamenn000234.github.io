// Words for the jobs of a week: used on Home and in My week.
import { cap, dloc, lang, t as tx, tp } from "./i18n.svelte";
import { minText } from "./cardinfo";
import { por as porEn } from "./util";
import { withUS } from "./region";
import { BASE, fill, loc, type HomeData, type HomeDish } from "./home";
import { dayOf, plainName, type WeekPlan, type WeekTask } from "./week";
import { D, type Recipe } from "./catalog";
import { ALG } from "./constants";
import { EAT, cardKinds, eatsAll, fits, type Eat } from "./eat";
import { eat } from "./weekState.svelte";

export const por = (n: number) => tp(porEn(n));
/** "Mon" or "Monday 27 December", with a capital in both languages. */
export const dayName = (start: string, off: number, long = false) => cap(dayOf(start, off).toLocaleDateString(dloc(), long ? { weekday: "long", day: "numeric", month: "long" } : { weekday: "short" }));
export const weekday = (start: string, off: number) => dayOf(start, off).toLocaleDateString(dloc(), { weekday: "long" });
/** What to do with one dish that day. */
export function taskText(t: WeekTask): string {
  const parts = t.what.filter((x) => x.toLowerCase() !== plainName(t.r)[0].toLowerCase() && x.toLowerCase() !== t.r.t.toLowerCase()).join(", ");
  switch (t.kind) {
    case "start": return tx("Start early") + (parts ? ": " + parts : "") + " · " + minText(t.min);
    case "thaw": return tx("Move from the freezer to the fridge to thaw");
    case "ahead": return parts ? tx("Make ahead") + ": " + parts : tx("Make the parts ahead");
    case "cook": return tx("Cook") + " · " + por(t.n) + (t.min >= 10 ? " · " + ("≈ " + minText(t.min)).replace(/ /g, "\u00a0") + (t.min >= 480 ? ", " + tx("mostly waiting") : "") : "");
    case "finish": return tx("Finish and serve") + " · " + por(t.n);
    default: return withUS(t.r.home ? fill(loc(t.r.home.e, lang.v), t.n / BASE, lang.v) : tx("Ready. If you serve it hot, reheat to 75 °C all through") + " · " + por(t.n));
  }
}
/** Lunch, breakfast or something sweet; "" for a dinner. */
export function mealWord(w: WeekPlan, t: { r: Recipe; day: number }): string {
  const c = t.r.home?.c; if (c) return tx(c === "b" ? "breakfast" : "something sweet");
  return w.items.find((x) => x.id === t.r.id)?.l?.includes(t.day) ? tx("lunch") : "";
}
/** What of a dish this table said it does not eat: "pork, milk"; "" when it fits. */
export function notIn(h: Pick<HomeDish, "dt" | "m" | "al">, e: Eat): string {
  if (fits(h, e)) return "";
  const food = EAT.filter(([k]) => e.no.includes(k) && (k === "w" ? h.dt < 2 : k === "v" ? h.dt < 1 : h.m.includes(k))).map(([k, n]) => (k === "w" || k === "v" ? tx("meat, fish or something from animals") : tx(n).toLowerCase()));
  return [...new Set([...food, ...e.al.filter((a) => h.al.includes(a)).map((a) => tx((ALG as Record<number, string>)[a]).toLowerCase())])].join(", ");
}
export const notEaten = (r: Recipe) => (eatsAll(eat.v) ? "" : notIn(r.home || { dt: r.diet, al: r.algs, m: cardKinds(r, D.products.map((x) => x[0])) }, eat.v));
export const taskHref = (t: { r: Recipe; n: number }) => (t.r.home ? `#h-${t.r.home.k}?p=${t.n}` : `#r-${t.r.id}?p=${t.n}`);
/** The side of a dish that evening, when it has one. */
export const sideOf = (d: HomeData | null, w: WeekPlan, id: string) => { const k = w.items.find((x) => x.id === id)?.sd; return (k && d?.sd[k]) || null; };
/** The order of a day: early starts and cooking, breakfast, lunch, dinner, something sweet, then what to thaw for tomorrow. In the evening breakfast and lunch are behind you, so they go last. */
export function byMeal(w: WeekPlan, late = false) {
  const at = (t: WeekTask) => (t.kind === "thaw" ? 9 : t.kind !== "warm" ? (t.kind === "finish" ? 3 : 0) : t.r.home?.c === "b" ? (late ? 10 : 1) : w.items.find((x) => x.id === t.r.id)?.l?.includes(t.day) ? (late ? 11 : 2) : t.r.home?.c === "s" ? 4 : 3);
  return (a: WeekTask, b: WeekTask) => at(a) - at(b);
}
