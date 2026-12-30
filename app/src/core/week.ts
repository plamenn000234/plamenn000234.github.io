// My week: cook once, eat for days. Any recipe of the library can go into the week; the card's own storage time decides
// whether it is cooked ahead, half made ahead or cooked that evening (index.json r[13], see tools/week_data.py).
// Pure (no stores), so it is unit-tested; the screen is screens/Week.svelte.
import type { Detail, Recipe } from "./catalog";
import { rt, rs } from "./i18n.svelte";
import { dayPlan } from "./plan";
import { cardTime } from "./cardinfo";
import { region } from "./region";
import { HOME_KEEP, homeTime, type HomeDish } from "./home";

/** [mode 2 whole ahead / 1 parts ahead / 0 that evening, chilled hours, freezer days, equipment bits, 1 = plain English name is second]. */
export type WeekFacts = [mode: number, hours: number, freeze: number, kit: number, plain: number];
export const NO_FACTS: WeekFacts = [0, 0, 0, 0, 0];
/** Special equipment, in the bit order of tools/week_data.py. */
export const WEEK_KIT = ["Water bath (sous-vide)", "Steam oven", "Ice-cream machine", "Siphon", "Smoker", "Deep fryer", "Dehydrator", "Pasta machine", "Mincer", "Tandoor", "Fine scale (0.1 g)"];
export const weekKit = (r: Recipe) => WEEK_KIT.filter((_, i) => (r.w[3] >> i) & 1);

/** The evenings a week covers: the cooking day itself (0) and the six days after it. */
/** Past weeks that can be shown: a real date and a list of dishes. */
export const okWeeks = <T extends { start: string; items: unknown }>(l: T[]) => l.filter((w) => w && !Number.isNaN(Date.parse(w.start)) && Array.isArray(w.items));
export const DAYS = [0, 1, 2, 3, 4, 5, 6];
/** `s: 1` = cook the plain home version of the card (core/home.ts); `l` = the days eaten at lunch, not in the evening; `sd` = the side cooked with it (home.ts sd). */
export interface WeekItem { id: string; days: number[]; s?: 1; l?: number[]; sd?: string }
export interface WeekPlan { start: string; people: number; items: WeekItem[]; done: string[]; set?: string; /** lines added to the shopping list by hand */ own?: string[]; /** the link of the list ticked from two phones: its id, the key that closes it, what the server had last */ sh?: { id: string; w: string; rev: number; h: string; b: { own: string[]; done: string[] } } }

/** The plain name first for a home cook: "Braised Beef Cheeks", with "Joues de Bœuf au Vin Rouge" under it. */
export function plainName(r: Recipe): [string, string] {
  if (!r.w[4] || rt(r) !== r.t) return [rt(r), rs(r)];
  const [first, ...rest] = r.s.split(" · ");
  return [first, [r.t, ...rest].join(" · ")];
}
/** Chilled time the plan may use, in hours. UK advice is to eat leftovers within 48 hours. */
export function keepHours(r: Recipe) { const h = r.w[1]; return region() === "uk" && r.tg[0] <= 5 ? Math.min(h, 48) : h; }
/** Whole evenings after the cooking day that the chilled dish (or its parts) still covers. */
export const reach = (r: Recipe) => Math.floor(keepHours(r) / 24);

/** The library card as its home version: plain name, two days in the fridge, later evenings from the freezer when the card allows it. */
export const asHome = (r: Recipe, h: HomeDish, name: string): Recipe => ({ ...r, t: name, s: "", w: [2, h.kp || HOME_KEEP, h.fz, 0, 0], algs: h.al, diet: h.dt, kcal: h.nu[3], home: h });

export type How = "cook" | "fridge" | "freezer" | "finish";
/** One evening of one dish: how it gets to the table and the day it (or its parts) was made. */
export interface Meal { day: number; how: How; made: number }
/** Where every evening of a dish comes from. Days past the fridge time use the freezer when the card allows it, else a new batch. */
export function mealsOf(r: Recipe, days: number[]): Meal[] {
  const [mode, , fz] = r.w, max = reach(r), out: Meal[] = [];
  let made = -1; // day of the batch in use
  for (const day of [...new Set(days)].sort((a, b) => a - b)) {
    if (mode === 2) {
      if (made < 0) made = max > 0 && day > max && !fz ? day : 0;
      if (day - made > max && !(fz && made === 0)) made = day;
      out.push({ day, made, how: day === made ? "cook" : day - made <= max ? "fridge" : "freezer" });
    } else if (mode === 1) {
      if (made < 0) made = day <= max ? 0 : day - 1;
      if (day - made > max) made = day - 1;
      out.push({ day, made, how: day === made ? "cook" : "finish" });
    } else out.push({ day, made: day, how: "cook" });
  }
  return out;
}

/** Takes an evening: a main, soup, salad, starter, a side as big as a meal, a pie or a pizza. Breakfast, sauces, desserts, bread and drinks go beside a dinner. */
const PIE = /\b(pies?|quiche|pizza|calzone|pide|khachapuri|burek|byrek|börek|lahmacun|lahmajo|empanadas?)\b(?!.*\b(dough|bases?|crust pastry)\b)/i;
export const isDinner = (r: Recipe) => [-1, 1, 2, 3, 4].includes(r.tg[0]) || (r.kcal >= 350 && (r.tg[0] === 5 || (r.tg[0] === 9 && PIE.test(r.name))));
/** The evenings a new dish takes: free ones it can cover without cooking twice; two evenings when it keeps, else one. */
export function suggestDays(r: Recipe, items: WeekItem[], find: (id: string) => Recipe | undefined): number[] {
  const busy = new Set(isDinner(r) ? items.filter((x) => { const y = find(x.id); return !!y && isDinner(y); }).flatMap((x) => x.days) : []);
  const [mode, , fz] = r.w, free = DAYS.slice(1).filter((d) => !busy.has(d));
  const near = mode === 2 && fz ? free : mode ? free.filter((d) => d <= Math.max(1, reach(r))) : free;
  const n = mode === 2 ? 2 : 1;
  return (near.length ? near : free.length ? free : [1]).slice(0, mode === 2 && !near.length ? 1 : n);
}

export interface WeekDish { r: Recipe; d: Detail | null; days: number[] }
export type TaskKind = "start" | "thaw" | "ahead" | "cook" | "finish" | "warm";
/** `day` can be -1 or -2: a brine or a soak that starts before the cooking day. `g` = portions this task makes or serves. */
/** The heading over the jobs of an ordinary day: what is on the plate, or what is left to do for tomorrow. */
export const dayTitle = (t: Pick<WeekTask, "k" | "kind">[], done: Set<string>, late: boolean) => { const l = t.filter((x) => !done.has(x.k)); return !l.length ? "Done for today" : l.every((x) => x.kind === "thaw") ? "For tomorrow" : late ? "Tonight" : "Eat today"; };
export interface WeekTask { k: string; day: number; kind: TaskKind; r: Recipe; n: number; what: string[]; min: number; box?: { fridge: number; freezer: number } }

/** The card's own batch size in a part's name ("BRAISE · 10 PORTIONS") says nothing about this week's portions. */
const BATCH = /\s*(?:[·,(–-]\s*|\bper\s+)(?:for |batch |makes )?\d[\d.,\s]*(?:portions?|pax|covers|guests|plates|pcs|pieces|pc)\b[^·)]*\)?/gi;
const MADE = /\s*· (?:ø ?)?(?:per )?\d[\d.,\s]*(?!\d|[.,:]|\s*(?:%|h\b|hours?|days?|min|°))(?:\s?[^·]*)?$|\s*\((?:≈|about) ?\d[^)]*\)/gi;
export const nice = (s: string) => s.replace(/^(finish and plate: )/i, "").replace(BATCH, "").replace(MADE, "").trim().split(" · ").map((x, i) => { const b = x.replace(/\([^)]*\)/g, ""); return b !== b.toUpperCase() || (i && !/\p{Lu}{3}/u.test(b)) ? x : (i ? x.charAt(0).toLowerCase() : x.charAt(0)) + x.slice(1).toLowerCase(); }).join(" · ");
export function weekTasks(dishes: WeekDish[], people: number): WeekTask[] {
  const out: WeekTask[] = [];
  for (const { r, d, days } of dishes) {
    const meals = mealsOf(r, days), T = r.home ? homeTime(r.home) : cardTime(d);
    for (const made of new Set(meals.map((m) => m.made))) {
      const mine = meals.filter((m) => m.made === made), n = mine.length * people, k = r.id + "." + made;
      // stocks, jams and pastes with a card of their own are bought ready at home: they are on the shopping list. Own sub-recipes are made.
      const plan = (r.home ? [] : dayPlan([{ r, d, l: null, p: n }])).filter((t) => r.mine || (t.kind !== "semi" && t.kind !== "buy"));
      // brines, soaks and overnight sets start one or two days before the day they are needed
      const early = plan.filter((t) => t.kind !== "thaw" && t.hrs >= 12);
      if (r.w[0] === 2 || mine.every((m) => m.how === "cook")) {
        for (const t of early) out.push({ k: k + ".s" + t.k, day: made - (t.hrs >= 36 ? 2 : 1), kind: "start", r, n, what: [nice(t.kind === "semi" ? t.dish : t.what.replace(/: start$/, ""))], min: t.hrs * 60 });
        const later = mine.filter((m) => m.how !== "cook");
        out.push({ k: k + ".c", day: made, kind: "cook", r, n, what: [], min: Math.max(T.active, T.total - early.reduce((a, t) => a + t.hrs * 60, 0)),
          box: later.length ? { fridge: later.filter((m) => m.how === "fridge").length * people, freezer: later.filter((m) => m.how === "freezer").length * people } : undefined });
        for (const m of later) {
          if (m.how === "freezer") out.push({ k: k + ".t" + m.day, day: m.day - 1, kind: "thaw", r, n: people, what: [], min: 0 });
          out.push({ k: k + ".w" + m.day, day: m.day, kind: "warm", r, n: people, what: [], min: 15 });
        }
      } else {
        for (const t of early) if (t.kind === "start") out.push({ k: k + ".s" + t.k, day: Math.min(...mine.map((m) => m.day)) - (t.hrs >= 36 ? 2 : 1), kind: "start", r, n, what: [nice(t.what.replace(/: start$/, ""))], min: t.hrs * 60 });
        const ahead = plan.filter((t) => t.day < 0 && t.kind !== "thaw" && t.kind !== "start");
        if (ahead.length) out.push({ k: k + ".a", day: made, kind: "ahead", r, n, what: [...new Set(ahead.map((t) => nice(t.kind === "comp" ? t.what : t.dish)))], min: 0 });
        for (const m of mine) out.push({ k: k + ".f" + m.day, day: m.day, kind: ahead.length ? "finish" : "cook", r, n: people, what: [], min: ahead.length ? 0 : T.total });
      }
    }
  }
  // the longest cook starts first, small jobs fill its waiting time
  const ord: Record<TaskKind, number> = { thaw: 5, start: 4, cook: 0, ahead: 1, finish: 2, warm: 3 };
  return out.sort((a, b) => a.day - b.day || ord[a.kind] - ord[b.kind] || b.min - a.min || a.r.t.localeCompare(b.r.t));
}

/** Boxes to fill and label after cooking: one line per dish and evening, with the last day to eat it. */
export interface Box { r: Recipe; made: number; day: number; how: "fridge" | "freezer"; n: number }
export function boxes(dishes: { r: Recipe; days: number[] }[], people: number): Box[] {
  return dishes.flatMap(({ r, days }) => mealsOf(r, days).filter((m) => m.how === "fridge" || m.how === "freezer").map((m) => ({ r, made: m.made, day: m.day, how: m.how as Box["how"], n: people })))
    .sort((a, b) => a.made - b.made || b.how.localeCompare(a.how) || a.day - b.day);
}

/** Calendar date of a week day; `off` can be negative. */
export function dayOf(start: string, off: number) { const t = new Date(start + "T12:00:00"); t.setDate(t.getDate() + off); return t; }
export const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
/** The next Sunday, today included: the day most people have time to cook. */
export function nextSunday(now = new Date()) { const t = new Date(now); t.setDate(t.getDate() + ((7 - t.getDay()) % 7)); return iso(t); }
/** Today and the six days after it, to choose the cooking day from. A day chosen further ahead stays in the row as the last one. */
export function cookDays(start: string, now = new Date()): string[] { const t = iso(now), d = [0, 1, 2, 3, 4, 5, 6].map((n) => iso(dayOf(t, n))); return d.includes(start) || start < t ? d : [...d.slice(0, 6), start]; }
/** Days from the cooking day to a date (today): -1 = tomorrow is the cooking day. */
export const offset = (start: string, now = new Date()) => Math.round((+new Date(iso(now) + "T12:00:00") - +new Date(start + "T12:00:00")) / 864e5);
/** The last evening of the week is behind: what comes now belongs to the next one. */
export const isOver = (w: { start: string; items: { days: number[] }[] }, now = new Date()) => offset(w.start, now) > Math.max(0, ...w.items.flatMap((x) => x.days));
