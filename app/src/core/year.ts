// 52 weeks of dinners: which ready set belongs to which week of the year. Pure (no stores), so it is unit-tested.
import { fitSet, fitSets, eatsAll, type Eat, type Fitted } from "./eat";
import type { HomeData, HomeSet } from "./home";

const DAY = 864e5, at = (d: string) => new Date(d + "T12:00:00Z");
const iso = (t: Date) => t.toISOString().slice(0, 10);
export const plusDays = (d: string, n: number) => iso(new Date(+at(d) + n * DAY));
/** The Monday of a day's week. */
export const mondayOf = (d: string) => plusDays(d, -((at(d).getUTCDay() + 6) % 7));
/** ISO year and week number of a day: week 1 is the one with the first Thursday. */
export function isoWeek(d: string): [year: number, week: number] {
  const thu = at(plusDays(mondayOf(d), 3)), y = thu.getUTCFullYear();
  return [y, Math.floor((+thu - Date.UTC(y, 0, 1)) / DAY / 7) + 1];
}

export interface YearWeek { mon: string; w: number; s: HomeSet; f: Fitted; why?: [string, string] }
/** 52 weeks from the one with `from` in it. A set that needs two or three other dishes for this table gives its week to one that fits, the one that was cooked longest ago. */
export function yearWeeks(d: HomeData, from: string, southern: boolean, eat: Eat): YearWeek[] {
  const y = d.y; if (!y) return [];
  const order = southern ? y.s : y.n, by = new Map(d.sets.map((s) => [s.id, s])), first = mondayOf(from);
  const rows = Array.from({ length: 52 }, (_, i) => { const mon = plusDays(first, i * 7), [yr, w] = isoWeek(mon); return { mon, w, id: order[Math.min(w, 52) - 1], why: yr === y.yr ? (southern ? y.ws : y.wn)?.[w] || y.w[w] : undefined }; });
  const ok = (id: string) => { const s = by.get(id); if (!s) return false; const f = fitSet(d, s, eat); return f.ok && f.out.length < 2; };
  let ids = rows.map((r) => r.id);
  if (!eatsAll(eat) || ids.some((x) => !by.has(x))) {
    const all = fitSets(d, eat), near = all.filter((x) => x.f.out.length < 2), pool = (near.length >= 4 ? near : all).map((x) => x.s.id);
    const place = new Map(pool.map((id) => [id, ids.flatMap((x, i) => (x === id && ok(x) ? [i] : []))]));
    ids = ids.map((id, i) => {
      if (ok(id) || !pool.length) return id;
      const gap = (x: string) => Math.min(99, ...place.get(x)!.map((j) => Math.abs(i - j)));
      const best = pool.reduce((a, b) => (gap(b) > gap(a) ? b : a)); place.get(best)!.push(i); return best;
    });
  }
  return rows.flatMap((r, i) => { const s = by.get(ids[i]); return s ? [{ mon: r.mon, w: r.w, s, f: fitSet(d, s, eat), why: ids[i] === r.id ? r.why : undefined }] : []; });
}

/** Weeks cooked in the last year, and when each set was cooked last. */
export function cookedYear(past: { start: string; set?: string }[], today: string): { n: number; last: Map<string, string> } {
  const seen = new Set<string>(), last = new Map<string, string>(), since = plusDays(today, -364);
  for (const p of past) { if (p.start <= since || p.start > today) continue; seen.add(mondayOf(plusDays(p.start, 1))); if (p.set && (last.get(p.set) || "") < p.start) last.set(p.set, p.start); }
  return { n: Math.min(52, seen.size), last };
}

/** Countries with winter in July, from the time zone. The tropics keep the northern calendar. */
export const isSouth = (z = zone()) => /^(Australia\/(?!Darwin|North)|Antarctica\/|Pacific\/(Auckland|Chatham|Norfolk)|America\/(Argentina|Buenos_Aires|Cordoba|Mendoza|Santiago|Punta_Arenas|Coyhaique|Montevideo|Asuncion|Sao_Paulo|Campo_Grande)|Africa\/(Johannesburg|Maseru|Mbabane|Windhoek|Gaborone|Maputo|Harare)|Indian\/(Mauritius|Reunion))/.test(z);
function zone() { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch { return ""; } }
/** Three sets for the first screen, from a list that starts with this week: the set of the week, and two of the weeks after it that change every day. */
export function seasonFew<T>(weeks: T[], day: number): T[] {
  const [first, ...rest] = [...new Set(weeks)]; if (rest.length < 3) return [...new Set(weeks)].slice(0, 3);
  const pool = rest.slice(0, 5), k = (day * 2) % pool.length; return [first, pool[k], pool[(k + 1) % pool.length]];
}
