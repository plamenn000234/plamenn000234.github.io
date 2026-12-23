// The cook's week (bb-week): saved on the device and synced like orders.
import { Persisted, KEYS } from "./store.svelte";
import { byId, detail, type Detail, type Recipe } from "./catalog";
import { nextSunday, offset, suggestDays, weekTasks, type WeekDish, type WeekPlan, type WeekTask } from "./week";
import { track } from "./cloud.svelte";

export const blankWeek = (people = 2): WeekPlan => ({ start: nextSunday(), people, items: [], done: [] });
export const wk = new Persisted<WeekPlan>(KEYS.week, blankWeek());
if (!wk.v || !Array.isArray(wk.v.items) || !/^\d{4}-\d{2}-\d{2}$/.test(wk.v.start || "")) wk.set(blankWeek());
if (!Array.isArray(wk.v.done)) wk.v.done = [];
// an empty plan never points at a Sunday that has passed
if (!wk.v.items.length && offset(wk.v.start) > 0) wk.v.start = nextSunday();

export const inWeek = (id: string) => wk.v.items.some((x) => x.id === id);
/** Puts a dish into the week on the evenings that suit it, or takes it out. True when it was added. */
export function toggleWeek(id: string) {
  const r = byId.get(id); if (!r) return false;
  if (inWeek(id)) { wk.v.items = wk.v.items.filter((x) => x.id !== id); wk.save(); return false; }
  if (offset(wk.v.start) > 6) wk.set(blankWeek(wk.v.people)); // last week is over: start a new one
  wk.v.items.push({ id, days: suggestDays(r, wk.v.items, (x) => byId.get(x)) });
  wk.save(); track("week:add"); return true;
}
export const weekDishes = () => wk.v.items.map((x) => ({ r: byId.get(x.id) as Recipe, days: x.days })).filter((x) => x.r);
export async function loadWeek(): Promise<WeekDish[]> {
  const out: WeekDish[] = [];
  for (const { r, days } of weekDishes()) { let d: Detail | null = null; try { d = await detail(r); } catch { /* offline: the plan still shows the evenings */ } out.push({ r, d, days }); }
  return out;
}
/** Today's jobs from the week, for the Today screen; null when the week has nothing for today. */
export async function weekToday(): Promise<{ off: number; tasks: WeekTask[] } | null> {
  const off = offset(wk.v.start); if (!wk.v.items.length || off < -2 || off > 6) return null;
  const tasks = weekTasks(await loadWeek(), wk.v.people).filter((t) => t.day === off && !wk.v.done.includes(t.k));
  return { off, tasks };
}
