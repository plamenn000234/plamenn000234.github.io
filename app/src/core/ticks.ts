// What is ticked off in an order: the prep plan, the dishes and the shopping. The amount made is kept beside the tick, so when
// the guests go from 120 to 150 the line opens again and says how much is missing. Pure, so it is unit-tested.
export type Ticks = Record<string, number>;
export function ticked(t: Ticks | undefined, k: string, now: number): { done: boolean; more: number } {
  const had = t?.[k]; if (had === undefined) return { done: false, more: 0 };
  return had >= now * 0.98 ? { done: true, more: 0 } : { done: false, more: now - had };
}
export function toggle(t: Ticks | undefined, k: string, now: number): Ticks {
  const n = { ...t }; if (ticked(t, k, now).done) delete n[k]; else n[k] = now; return n;
}
/** An event whose day has passed gets a new date: it is cooked again, from the start. A date half typed (year 0202) is no date. */
export const again = (was: string, date: string, today: string) => was > "2000" && was < today && date >= today;
