// "Dinner tonight" on the first screen at home: a few dinners that are on the table soon, others every day.
// Pure, so it is unit-tested. Batch cooking has the sets; this is for the evening nobody planned.
import { homeTime, type HomeData } from "./home";
import { fits, type Eat } from "./eat";

/** Minutes from the first cut to the table. */
export const TONIGHT = 45;
/** The same number for a dish and a day everywhere: the order of the day. */
function mix(s: string, day: number) { let h = 2166136261 ^ day; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 13; h = Math.imul(h, 1540483477); return (h ^ (h >>> 15)) >>> 0; }
const MEAT = "pblcf";
/** Ids of up to `n` quick dinners for a day: at most two of one meat, one without meat among the first three; `skip` = the ones this kitchen would not cook again. */
export function tonight(d: HomeData, eat: Eat, day: number, n = 6, skip: string[] = []): string[] {
  const pool = Object.keys(d.r).filter((id) => { const h = d.r[id]; return !h.c && !skip.includes(id) && fits(h, eat) && homeTime(h).total <= TONIGHT; }).sort((a, b) => mix(a, day) - mix(b, day));
  const out: string[] = [], cnt = new Map<string, number>();
  const meats = (id: string) => [...d.r[id].m].filter((c) => MEAT.includes(c));
  const take = (id: string) => { out.push(id); for (const c of meats(id)) cnt.set(c, (cnt.get(c) || 0) + 1); };
  for (const id of pool) {
    if (out.length === n) break;
    if (out.length === 2 && !out.some((x) => d.r[x].dt > 0) && d.r[id].dt === 0) { const v = pool.find((x) => d.r[x].dt > 0 && !out.includes(x)); if (v) { take(v); continue; } }
    if (!out.includes(id) && meats(id).every((c) => (cnt.get(c) || 0) < 2)) take(id);
  }
  return out;
}
