// The cooking diary of one kitchen: which home dish was cooked on which day, and "would you cook it again?".
// Pure (no stores), so it is unit-tested; it is kept in bb-diary on this device (diary.svelte.ts).

/** 1 = cook it again, 0 = it was fine, -1 = not again. */
export type Mark = 1 | 0 | -1;
/** `k`: the library card of the dish, or the short name of a side; `d`: the day, 2026-12-29. */
export interface Cooked { k: string; d: string; m?: Mark }
const MAX = 400, DAY = /^\d{4}-\d\d-\d\d$/;

export function cleanDiary(x: unknown): Cooked[] {
  const seen = new Set<string>();
  return (Array.isArray(x) ? x : []).flatMap((e: any) => { const id = e?.k + "|" + e?.d; if (typeof e?.k !== "string" || !DAY.test(e.d) || seen.has(id)) return []; seen.add(id); return [{ k: e.k, d: e.d, ...([1, 0, -1].includes(e.m) ? { m: e.m as Mark } : {}) }]; });
}
/** One line for a dish and a day, however often its last step is ticked. */
export const cooked = (l: Cooked[], k: string, d: string): Cooked[] => (l.some((e) => e.k === k && e.d === d) ? l : [{ k, d }, ...l].slice(0, MAX));
export function history(l: Cooked[], k: string): { n: number; last: string; m: Mark | undefined } {
  const mine = l.filter((e) => e.k === k);
  return { n: mine.length, last: mine.reduce((a, e) => (e.d > a ? e.d : a), ""), m: mine.find((e) => e.m !== undefined)?.m };
}
export function mark(l: Cooked[], k: string, m: Mark, today: string): Cooked[] {
  const i = l.findIndex((e) => e.k === k);
  return i < 0 ? [{ k, d: today, m }, ...l].slice(0, MAX) : l.map((e, n) => (n === i ? { ...e, m } : e));
}
const byMark = (l: Cooked[], m: Mark) => { const seen = new Map<string, Mark>(); for (const e of l) if (e.m !== undefined && !seen.has(e.k)) seen.set(e.k, e.m); return [...seen].filter(([, x]) => x === m).map(([k]) => k); };
export const liked = (l: Cooked[]) => byMark(l, 1);
export const skipped = (l: Cooked[]) => byMark(l, -1);
const days = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
/** The dish to ask about on the first screen: cooked yesterday to a week ago and not answered yet. */
export const ask = (l: Cooked[], today: string) => l.find((e) => { const n = days(e.d, today); return e.m === undefined && n >= 1 && n <= 7; })?.k || "";
export const uncook = (l: Cooked[], k: string, d: string): Cooked[] => l.filter((e) => e.k !== k || e.d !== d);
/** The diary by months, the newest first. */
export function months(l: Cooked[]): { k: string; rows: Cooked[] }[] {
  const out: { k: string; rows: Cooked[] }[] = [];
  for (const e of [...l].sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : 0))) { const k = e.d.slice(0, 7); if (out[out.length - 1]?.k !== k) out.push({ k, rows: [] }); out[out.length - 1].rows.push(e); }
  return out;
}
