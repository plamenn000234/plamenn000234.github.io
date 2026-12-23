// The cook's week (bb-week): saved on the device and synced like orders.
import { Persisted, KEYS } from "./store.svelte";
import { byId, detail, type Detail, type Recipe } from "./catalog";
import { asHome, nextSunday, offset, suggestDays, weekTasks, type WeekDish, type WeekPlan, type WeekTask } from "./week";
import { SET_DAYS, loadHome, loc, type HomeData, type HomeSet } from "./home";
import { lang } from "./i18n.svelte";
import { track } from "./cloud.svelte";

export const blankWeek = (people = 2): WeekPlan => ({ start: nextSunday(), people, items: [], done: [] });
export const wk = new Persisted<WeekPlan>(KEYS.week, blankWeek());
if (!wk.v || !Array.isArray(wk.v.items) || !/^\d{4}-\d{2}-\d{2}$/.test(wk.v.start || "")) wk.set(blankWeek());
if (!Array.isArray(wk.v.done)) wk.v.done = [];
// an empty plan never points at a Sunday that has passed
if (!wk.v.items.length && offset(wk.v.start) > 0) wk.v.start = nextSunday();

/** The ready sets and home recipes, once a screen or the week needs them. */
class Home { d = $state.raw<HomeData | null>(null); async load() { return (this.d ||= await loadHome()); } bySlug(k: string) { const e = Object.entries(this.d?.r || {}).find(([, x]) => x.k === k); return e ? { id: e[0], dish: e[1] } : null; } }
export const home = new Home();
if (wk.v.items.some((x) => x.s)) home.load().catch(() => {});

export const inWeek = (id: string) => wk.v.items.some((x) => x.id === id);
/** Puts a dish into the week on the evenings that suit it, or takes it out. True when it was added. */
export function toggleWeek(id: string) {
  const r = byId.get(id); if (!r) return false;
  if (inWeek(id)) { wk.v.items = wk.v.items.filter((x) => x.id !== id); wk.save(); return false; }
  if (offset(wk.v.start) > 6) wk.set(blankWeek(wk.v.people)); // last week is over: start a new one
  wk.v.items.push({ id, days: suggestDays(r, wk.v.items, (x) => byId.get(x)) });
  wk.save(); track("week:add"); return true;
}
/** A dish of the week as its home version (plain words, spoons), or back to the library card. */
export function setHome(id: string, on: boolean) { const it = wk.v.items.find((x) => x.id === id); if (!it) return; if (on) it.s = 1; else delete it.s; wk.save(); }
/** The whole set goes into a new week: three dishes on their evenings. */
export function useSet(s: HomeSet, people = wk.v.people) {
  const start = wk.v.items.length || offset(wk.v.start) > 0 ? nextSunday() : wk.v.start;
  wk.set({ start, people, done: [], set: s.id, items: s.r.map((id, i) => ({ id, days: [...SET_DAYS[i]], s: 1 as const, ...(i === 2 ? { l: [2] } : {}) })) });
  track("week:set:" + s.id);
}
export const homeOf = (r: Recipe): Recipe => { const h = home.d?.r[r.id]; return h ? asHome(r, h, loc(h.n, lang.v)) : r; };
export const weekDishes = () => wk.v.items.map((x) => { const r = byId.get(x.id) as Recipe; return { r: r && x.s ? homeOf(r) : r, days: x.days }; }).filter((x) => x.r);
export async function loadWeek(): Promise<WeekDish[]> {
  const out: WeekDish[] = [];
  if (wk.v.items.some((x) => x.s)) await home.load().catch(() => null);
  for (const { r, days } of weekDishes()) { let d: Detail | null = null; if (!r.home) try { d = await detail(r); } catch { /* offline: the plan still shows the evenings */ } out.push({ r, d, days }); }
  return out;
}
/** Today's jobs from the week, for the Today screen; null when the week has nothing for today. */
export async function weekToday(): Promise<{ off: number; tasks: WeekTask[] } | null> {
  const off = offset(wk.v.start); if (!wk.v.items.length || off < -2 || off > 6) return null;
  const tasks = weekTasks(await loadWeek(), wk.v.people).filter((t) => t.day === off && !wk.v.done.includes(t.k));
  return { off, tasks };
}
