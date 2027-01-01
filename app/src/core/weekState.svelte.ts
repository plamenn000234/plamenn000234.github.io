// The cook's week (bb-week): saved on the device and synced like orders.
import { Persisted, KEYS } from "./store.svelte";
import { D, byId, detail, type Detail, type Recipe } from "./catalog";
import { key } from "./util";
import { asHome, iso, isOver, nextSunday, offset, okWeeks, suggestDays, weekTasks, type WeekDish, type WeekItem, type WeekPlan, type WeekTask } from "./week";
import { SET_DAYS, loadHome, loc, shopping, type HomeData, type HomeDish, type HomeSet } from "./home";
import { addLib } from "./libShop";
import { NO_EAT, cleanEat, usualSide, type Eat } from "./eat";
import { cookedYear, isSouth, mondayOf, plusDays } from "./year";
import { favs, tally } from "./kitchen.svelte";
import { liked, skipped } from "./diary";
import { diary } from "./diary.svelte";
import { lang, onLang } from "./i18n.svelte";
import { track } from "./cloud.svelte";
import { replan } from "./remind";
import { lifeWeek, weekSteps } from "./life";

export const blankWeek = (people = 2): WeekPlan => ({ start: nextSunday(), people, items: [], done: [] });
/** Weeks that were cooked, newest first (bb-weeks): to cook one again and to offer other dishes in a swap. */
export interface PastWeek { start: string; people: number; set?: string; items: WeekItem[] }
export const weeks = new Persisted<PastWeek[]>(KEYS.weeks, []);
{ const ok = okWeeks(weeks.v); if (ok.length !== weeks.v.length) weeks.v = ok; }
/** Every change of the week plans its reminders again. */
const watch: (() => void)[] = [];
/** The shared list and the Android widget listen here for changes of the week. */
export const onWeek = (f: () => void) => { watch.push(f); };
class Week extends Persisted<WeekPlan> { save() { super.save(); replan(); for (const f of watch) f(); lifeWeek(...weekSteps(this.v, weeks.v.length)); } }
export const wk = new Week(KEYS.week, blankWeek());
if (!wk.v || !Array.isArray(wk.v.items) || !/^\d{4}-\d{2}-\d{2}$/.test(wk.v.start || "")) wk.set(blankWeek());
if (!Array.isArray(wk.v.done)) wk.v.done = [];
if (wk.v.own && !Array.isArray(wk.v.own)) delete wk.v.own;
if (wk.v.sh && !(wk.v.sh.id && wk.v.sh.b?.own && wk.v.sh.b?.done)) delete wk.v.sh;
// an empty plan never points at a Sunday that has passed
export const freshStart = () => { if (!wk.v.items.length && offset(wk.v.start) > 0) wk.v.start = nextSunday(); };
freshStart();

if (!Array.isArray(weeks.v)) weeks.v = [];
/** The year so far: weeks cooked before and the one on the table now. */
export const cooked = () => cookedYear([...(wk.v.items.length && offset(wk.v.start) >= 1 ? [wk.v] : []), ...weeks.v], iso(new Date()));
/** Called before another week takes the place of this one. A week counts from the day after its cooking day. */
function keepWeek() {
  const { start, people, set, items } = JSON.parse(JSON.stringify(wk.v)) as WeekPlan;
  if (items.length && offset(start) >= 1) weeks.set([{ start, people, set, items }, ...weeks.v.filter((x) => x.start !== start)].slice(0, 60)); // a year of weeks, for "12 of 52 cooked"
}
/** What was added by hand and not bought yet moves to the next week's list, and so does the link of a shared one. */
const setWeek = (w: WeekPlan) => { keepWeek(); const own = (wk.v.own || []).filter((n) => !wk.v.done.includes("o:" + n)); wk.set({ ...w, ...(own.length ? { own } : {}), ...(wk.v.sh ? { sh: JSON.parse(JSON.stringify(wk.v.sh)) } : {}) }); };
export const newWeek = () => setWeek(blankWeek(wk.v.people));
export function cookAgain(p: PastWeek) { setWeek({ start: nextStart(), people: p.people, done: [], set: p.set, items: JSON.parse(JSON.stringify(p.items)) }); track("week:again"); }
/** Dishes of the last three weeks. */
export const recentIds = () => weeks.v.slice(0, 3).flatMap((x) => x.items.map((y) => y.id));

/** What nobody at this table eats (bb-eat): sets, swaps and ideas keep to it. */
export const eat = new Persisted<Eat>(KEYS.eat, NO_EAT);
eat.v = cleanEat(eat.v);
/** The same with the dishes of the diary nobody wants again: sets, swaps and ideas leave them out too. */
export const table = (): Eat => ({ ...eat.v, not: skipped(diary.v) });
/** Dishes to offer first: the stars and "cook it again". */
export const loved = () => [...favs.v, ...liked(diary.v)];

/** Winter in July: the year of dinners starts half a year later there (bb-south). Guessed from the time zone until somebody says otherwise. */
export const south = new Persisted<boolean>(KEYS.south, isSouth());

/** The ready sets and home recipes, once a screen or the week needs them. */
class Home { d = $state.raw<HomeData | null>(null); failed = $state(false); #es = false;
  /** Loaded once; once more, with the Spanish texts, when the app is in Spanish. */
  async load() { const es = lang.v === "es"; try { if (!this.d || (es && !this.#es)) { const d = await loadHome(es); if (!this.#es || es) this.d = d; this.#es ||= es; } return this.d!; } catch (e) { this.failed = true; throw e; } }
  /** The dishes are here, or will not come: what stands under them can be drawn without jumping down later. */
  get ready() { return !!this.d || this.failed; }
  bySlug(k: string) { const e = Object.entries(this.d?.r || {}).find(([, x]) => x.k === k), s = this.d?.sd[k]; return e ? { id: e[0], dish: e[1] } : s ? { id: "", dish: s } : null; } }
export const home = new Home();
onLang(() => { if (home.d) home.load().catch(() => {}); });
if (wk.v.items.length) home.load().catch(() => {});

type OfWeek = ReturnType<typeof weekDishes>[number];
/** Every home dish and side with its portions: what the shopping list adds up. */
export const homeParts = (l: OfWeek[] = weekDishes()): { dish: HomeDish; p: number }[] => l.flatMap(({ r, days, sd }) => { const p = days.length * wk.v.people, s = sd && home.d?.sd[sd]; return [...(r.home ? [{ dish: r.home, p }] : []), ...(s ? [{ dish: s, p }] : [])]; });
/** The shopping of the week in one list: whole cans and onions, library cards counted the same way. `miss` = cards without product data. */
export const weekShop = (l: OfWeek[] = weekDishes()) => {
  const hs = shopping(homeParts(l)), lib = tally(l.filter((x) => !x.r.home).map(({ r, days }) => ({ r, p: days.length * wk.v.people }))), items = lib.secs.flat();
  return { hs: items.length ? addLib(hs, items, home.d || { sets: [], r: {}, sd: {} }) : hs, miss: lib.miss };
};
/** Which dishes of the week need a product, by ShopLine.k: in the shop you see what you would miss without it. */
export function neededFor(): Map<string, Recipe[]> {
  const m = new Map<string, Recipe[]>(), l = weekDishes();
  if (l.length > 1) for (const x of l) for (const e of weekShop([x]).hs.secs.flat()) for (const k of /hard cheese/.test(e.k) ? [e.k, "parmesan"] : [e.k]) m.set(k, [...(m.get(k) || []).filter((r) => r !== x.r), x.r]);
  return m;
}
/** The shop section the recipes give to a product named like this, -1 = no recipe knows it. */
export function knownSec(n: string): number {
  const f = key(n); for (const h of [...Object.values(home.d?.r || {}), ...Object.values(home.d?.sd || {})]) for (const i of h.i) if (key(i[5]) === f || key(i[6] || "") === f) return i[4];
  return D.products.find((p) => key(p[0]) === f)?.[1] ?? -1;
}
export const lineKey = (e: { id?: string; k: string }) => e.id || "h:" + e.k;
/** Every line of that list with its amount, to see what a change adds. The keys are what wk.v.done keeps. */
const amounts = () => { const m = new Map<string, number>(), { hs } = weekShop(); for (const e of hs.secs.flat()) m.set(lineKey(e), e.g || e.q); for (const n of wk.v.own || []) m.set("o:" + n, 1); return m; };
/** How many products the week needs and how many are not ticked off yet. */
export const toBuy = () => { const ks = [...amounts().keys()], got = new Set(wk.v.done); return { n: ks.length, left: ks.filter((k) => !got.has(k)).length }; };
/** "milk, coffee" becomes two lines of the shopping list. A line that is there already is not doubled: bought before, it goes `back` on the list. */
export function ownLines(text: string | string[], now: string[]) {
  const own = [...now], back: string[] = [];
  for (const raw of typeof text === "string" ? text.split(/[,;\n]/) : text) {
    const s = raw.trim().replace(/\s+/g, " ").slice(0, 60); if (!s) continue;
    const n = s[0].toUpperCase() + s.slice(1), was = own.find((x) => x.toLowerCase() === n.toLowerCase());
    if (was) back.push("o:" + was); else if (own.length < 60) own.push(n);
  }
  return { own, back };
}
export function addOwn(text: string | string[]) { const r = ownLines(text, wk.v.own || []); wk.v.own = r.own; wk.v.done = wk.v.done.filter((k) => !r.back.includes(k)); wk.save(); track("week:own"); }
export function dropOwn(n: string) { wk.v.own = (wk.v.own || []).filter((x) => x !== n); wk.v.done = wk.v.done.filter((k) => k !== "o:" + n); wk.save(); }
/** Changes the week. A product already bought goes back on the list when the change needs more of it. */
export function edit(f: () => void) {
  const was = amounts(); f(); const now = amounts();
  wk.v.done = wk.v.done.filter((k) => !/^[hb]:/.test(k) || (now.get(k) || 0) <= (was.get(k) || 0) * 1.05); wk.save();
}
const side = (id: string) => (home.d?.r[id] && usualSide(home.d, home.d.r[id], eat.v)) || undefined;
/** Another dish on the same evenings. What was ticked off for the old one goes. */
export function swapDish(from: string, to: string) {
  edit(() => { wk.v.items = wk.v.items.map((x) => (x.id === from ? { ...x, id: to, s: 1 as const, sd: side(to) } : x)); wk.v.done = wk.v.done.filter((k) => !k.startsWith(from + ".")); }); track("week:swap");
}
/** The side cooked with a dish that evening; "" = none. */
export const setSide = (id: string, sd: string) => edit(() => { const it = wk.v.items.find((x) => x.id === id); if (it) it.sd = sd || undefined; });
/** Breakfast or something sweet beside the dinners: for as many mornings as it keeps in the fridge. */
export function toggleExtra(id: string) {
  const h = home.d?.r[id]; if (!h) return;
  if (inWeek(id)) { toggleWeek(id); return; }
  if (isOver(wk.v)) newWeek();
  const n = Math.max(1, Math.min(5, Math.floor((h.kp || 48) / 24)));
  edit(() => { wk.v.items = [...wk.v.items, { id, days: Array.from({ length: n }, (_, i) => i + 1), s: 1 }]; }); track("week:extra");
}
export const inWeek = (id: string) => !isOver(wk.v) && wk.v.items.some((x) => x.id === id);
export const dropDish = (id: string) => edit(() => { wk.v.items = wk.v.items.filter((x) => x.id !== id); wk.v.done = wk.v.done.filter((k) => !k.startsWith(id + ".")); });
/** Puts a dish into the week on the evenings that suit it, or takes it out. True when it was added. */
export function toggleWeek(id: string) {
  const r = byId.get(id); if (!r) return false;
  if (inWeek(id)) { dropDish(id); return false; }
  if (isOver(wk.v)) newWeek(); // last week is over: start a new one
  wk.v.items.push({ id, days: suggestDays(r, wk.v.items, (x) => byId.get(x)) });
  wk.save(); track("week:add"); return true;
}
/** A dish of the week as its home version (plain words, spoons), or back to the library card. */
export function setHome(id: string, on: boolean) { const it = wk.v.items.find((x) => x.id === id); if (!it) return; if (on) { it.s = 1; it.sd ??= side(id); } else delete it.s; wk.save(); }
/** The cooking day of the next week. A day chosen by hand stays while it is still ahead. */
export const nextStart = () => { const o = offset(wk.v.start); return o > 0 || (o === 0 && wk.v.items.length) ? nextSunday() : wk.v.start; };
/** The dinners of a cooking day belong to the calendar week of the day after it: is that the week we are in? */
export const thisWeek = (start: string) => mondayOf(plusDays(start, 1)) === mondayOf(iso(new Date()));
/** The whole set goes into a new week: three dishes on their evenings; `ids` when some were changed. */
export function useSet(s: HomeSet, people = wk.v.people, ids: string[] = s.r, start = nextStart()) {
  setWeek({ start, people, done: [], set: s.id, items: ids.map((id, i) => ({ id, days: [...SET_DAYS[i]], s: 1 as const, sd: side(id), ...(i === 2 ? { l: [2] } : {}) })) });
  track("week:set:" + s.id);
}
export const homeOf = (r: Recipe): Recipe => { const h = home.d?.r[r.id]; return h ? asHome(r, h, loc(h.n, lang.v)) : r; };
export const weekDishes = () => wk.v.items.map((x) => { const r = byId.get(x.id) as Recipe; return { r: r && x.s ? homeOf(r) : r, days: x.days, sd: x.sd }; }).filter((x) => x.r);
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
