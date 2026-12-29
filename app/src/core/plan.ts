// Prep plan by day for an event: what to start two days before, the day before and on the service day.
// Built from the tech cards: long steps (brines, stocks, overnight sets) move earlier, the last component is finished on the day.
import { partOf } from "./util";
import type { PrepItem } from "./pdfs";
import { byId, headIn, type Detail } from "./catalog";
import { rt } from "./i18n.svelte";

export type Day = -2 | -1 | 0;
export interface Task { k: string; day: Day; kind: "thaw" | "semi" | "buy" | "comp" | "start" | "serve"; id: string; dish: string; what: string; g: number; hrs: number }

const isY = (n: string) => /^(cooked )?yield/i.test(n);
const NUM = String.raw`(\d+(?:[.,]\d+)?)`;
const H_RE = new RegExp(NUM + String.raw`(?:\s*(?:–|-|to)\s*` + NUM + String.raw`)?\s*(?:h|hr|hrs|hours?)\b`, "gi");
const D_RE = new RegExp(NUM + String.raw`(?:\s*(?:–|-|to)\s*` + NUM + String.raw`)?\s*days?\b`, "gi");

/** Longest wait a list of steps asks for, in hours ("overnight" counts as 12). Storage lines ("keeps 3 days") are skipped. */
export function stepHours(steps: string[]) {
  let h = 0;
  for (const s0 of steps) {
    const s = s0.replace(/(keeps?|store[sd]?|use within|shelf life|hold(?:s|ing)?(?: hot)?|label|use[- ]by)[^.;]*/gi, "");
    for (const m of s.matchAll(H_RE)) h = Math.max(h, Number((m[2] || m[1]).replace(",", ".")));
    for (const m of s.matchAll(D_RE)) h = Math.max(h, 24 * Number((m[2] || m[1]).replace(",", ".")));
    if (/overnight/i.test(s)) h = Math.max(h, 12);
  }
  return Math.min(h, 96);
}
const COOK = /\b(roast|bake|braise|simmer|boil|fry|fried|poach|grill|sear|blanch|toast|oven|reduce|stew|confit|smoke|steam|cook)/i;
/** Fresh, uncooked parts with no long wait (tartare, salsa, cut herbs) are made on the service day; cooked or long ones the day before. */
const compDay = (h: number, steps: string[]): Day => (h >= 20 ? -2 : h >= 2 || COOK.test(steps.join(" ")) ? -1 : 0);

/** Details of the prep cards the plan links to, loaded by the screen before it builds the plan (so long preps move earlier). */
export const prepDetail = new Map<string, Detail>();
/** House preps the kitchen buys ready-made (make/buy, analysis 10.12 item 2): bb-buy, a list of card ids. Read raw, no store import. */
export function bought(): Set<string> { try { const a = JSON.parse(localStorage.getItem("bb-buy") || "[]"); return new Set(Array.isArray(a) ? a : []); } catch { return new Set(); } }
export function setBought(id: string, buy: boolean) { const s = bought(); if (buy) s.add(id); else s.delete(id); try { localStorage.setItem("bb-buy", JSON.stringify([...s])); } catch { /* full */ } }

export function dayPlan(P: PrepItem[]): Task[] {
  const out: Task[] = [], thaw = new Map<string, number>();
  const semi = new Map<string, number>();
  P.forEach(({ r, p }) => (r.semis || []).forEach(([id, g]) => semi.set(id, (semi.get(id) || 0) + g * p)));
  P.forEach(({ r, d, p }) => {
    const f = p / r.N;
    const comps = (d?.c || []).filter((c) => c[2].length || c[3].length);
    comps.forEach((c) => c[2].forEach(([n, q]) => {
      if (typeof q !== "number") return;
      if (/\bfrozen\b/i.test(n)) thaw.set(n, (thaw.get(n) || 0) + q * f);
      // a house prep the library has its own card for (chicken stock, puff pastry, curry paste): make it first
      const id = d?.li?.[n]; if (id && byId.has(id)) semi.set(id, (semi.get(id) || 0) + q * f);
    }));
    const withIng = comps.filter((c) => c[2].some((x) => !isY(x[0])));
    if (!withIng.length) { out.push({ k: "v" + r.id, day: 0, kind: "serve", id: r.id, dish: rt(r), what: "Cook and serve", g: (r.pg || 0) * p, hrs: 0 }); return; }
    const last = withIng[withIng.length - 1];
    withIng.forEach((c, ci) => {
      const yl = c[2].find((x) => isY(x[0]));
      const g = yl && typeof yl[1] === "number" ? yl[1] * f : c[2].reduce((a, x) => a + (!isY(x[0]) && typeof x[1] === "number" ? x[1] : 0), 0) * f;
      const hrs = stepHours(c[3]), name = partOf(headIn(d, c), Math.abs(f - 1) > 1e-6) || "Ingredients";
      if (c === last) {
        if (hrs >= 12) out.push({ k: r.id + ".a" + ci, day: hrs >= 36 ? -2 : -1, kind: "start", id: r.id, dish: rt(r), what: name + ": start", g, hrs });
        out.push({ k: r.id + "." + ci, day: 0, kind: "serve", id: r.id, dish: rt(r), what: withIng.length > 1 ? "Finish and plate: " + name : "Cook and serve", g: (r.pg || 0) * p || g, hrs: hrs >= 12 ? 0 : hrs });
      } else { const dd = compDay(hrs, c[3]); out.push({ k: r.id + "." + ci, day: dd, kind: "comp", id: r.id, dish: rt(r), what: dd === 0 ? name + ", morning mise en place" : name, g, hrs }); }
    });
  });
  const buy = bought();
  semi.forEach((g, id) => { const s = byId.get(id); if (s && buy.has(id)) { out.push({ k: "b" + id, day: -1, kind: "buy", id, dish: rt(s), what: "Bought ready-made: check the delivery", g, hrs: 0 }); return; } if (s) { const sd = prepDetail.get(id); const h = sd ? stepHours(sd.c.flatMap((c) => c[3])) : 0; out.push({ k: "s" + id, day: h >= 20 ? -2 : -1, kind: "semi", id, dish: rt(s), what: "Sub-recipe, make first", g, hrs: h }); } });
  thaw.forEach((g, n) => out.push({ k: "t" + n, day: -2, kind: "thaw", id: "", dish: n, what: "Move to the chiller to thaw at 0–4 °C", g, hrs: 24 }));
  const ord = { thaw: 0, buy: 1, semi: 1, start: 2, comp: 3, serve: 4 };
  return out.sort((a, b) => a.day - b.day || ord[a.kind] - ord[b.kind]);
}

export const DAY_NAME: Record<Day, string> = { [-2]: "Two days before", [-1]: "The day before", 0: "Service day" };
/** "Thu 10 Dec" for a day relative to the event date, or "" without a date. */
export function dayDate(date: string, day: Day, loc = "en-GB") {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || "")) return "";
  const t = new Date(date + "T12:00:00"); t.setDate(t.getDate() + day);
  return t.toLocaleDateString(loc, { weekday: "short", day: "numeric", month: "short" });
}
export const hrsText = (h: number) => (h >= 24 ? Math.round(h / 24) + " d" : h >= 1 ? Math.round(h) + " h" : "");
