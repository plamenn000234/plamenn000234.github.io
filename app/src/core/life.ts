// The one number that tells if Toquebook works: how many cooks use a tech card for real work in a week
// (a saved PDF/CSV/label or a finished cook mode). Plus a small funnel: installed → opened a tech card →
// added a dish to an order → did real work → came back on day 1, in week 2, after a month.
// Milestones are kept on this device (outside bb-*, never in a backup) and each one is counted only once,
// as an anonymous event name, and only while "Send anonymous usage counts" is on. No ids leave the device.
import { cloud, track } from "./cloud.svelte";

const K = "cs-life";
const DAY = 86_400_000;
interface Life { first: string; old: boolean; n?: number; hit: Record<string, 1>; sent: Record<string, 1>; wk: Record<string, 1> }

function ymd(t = Date.now()) { const d = new Date(t); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
const dayNo = (s: string) => Math.round(Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / DAY);
/** ISO week like 2026-W49. */
export function week(t = Date.now()) {
  const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7));
  const w1 = new Date(d.getFullYear(), 0, 4);
  return d.getFullYear() + "-W" + String(1 + Math.round(((d.getTime() - w1.getTime()) / DAY - 3 + ((w1.getDay() + 6) % 7)) / 7)).padStart(2, "0");
}

let L: Life | null = null;
function load(): Life {
  if (L) return L;
  try { L = JSON.parse(localStorage.getItem(K) || "null"); } catch { L = null; }
  if (!L || !L.first) {
    // Someone who used the app before this version is not a new install: they get the weekly counts, not the funnel.
    const old = ["bb-tour3", "bb-recent", "bb-favs", "bb-learn", "bb-order", "bb-mine"].some((k) => { try { return !!localStorage.getItem(k); } catch { return false; } });
    L = { first: ymd(), old, hit: {}, sent: {}, wk: {} };
  }
  L.hit ||= {}; L.sent ||= {}; L.wk ||= {};
  return L;
}
function save() { try { localStorage.setItem(K, JSON.stringify(L)); } catch {} }

/** Sends milestones reached and not sent yet (only while usage counts are on). */
function send() {
  const l = load();
  if (!cloud.a.stats || l.old) return;
  for (const k of Object.keys(l.hit)) if (!l.sent[k]) { track("f:" + k); l.sent[k] = 1; }
  save();
}

/** Once per ISO week: "wau" (opened the app) or "wau:work" (did real work this week). */
function weekly(ev: string) {
  const l = load(), k = ev + "@" + week();
  if (!cloud.a.stats || l.wk[k]) return;
  l.wk[k] = 1;
  for (const x of Object.keys(l.wk)) if (!x.endsWith(week()) && !x.endsWith(week(Date.now() - 7 * DAY))) delete l.wk[x];
  track(ev); save();
}

/** On every app start. */
export function lifeStart() {
  const l = load(), d = dayNo(ymd()) - dayNo(l.first);
  l.n = (l.n || 0) + 1;
  l.hit.install = 1;
  if (d === 1) l.hit.d1 = 1;
  if (d >= 7 && d <= 13) l.hit.d7 = 1;
  if (d >= 28 && d <= 35) l.hit.d30 = 1;
  save(); send(); weekly("wau");
}

/** Added to every usage event: days since this device first opened the app, and which start this is. Two plain
 *  numbers, no id: enough to see whether people come back (opens on day 7+, second and later starts). Old users
 *  (before 3.0's counter) count from the day this version first ran. */
export function lifeAge() {
  const l = load();
  return { days_since_first: Math.max(0, dayNo(ymd()) - dayNo(l.first)), open_no: l.n || 1, returning: l.old || (l.n || 1) > 1 };
}

/** A first-time step in the funnel: "card" (opened a tech card), "order" (added a dish to an order), "work". */
export function lifeHit(k: "card" | "order" | "work") {
  const l = load();
  if (k === "work") weekly("wau:work");
  if (l.hit["first_" + k]) return;
  l.hit["first_" + k] = 1; save(); send();
}

/** How far this week's plan got: a dish chosen, something bought, something cooked, and a second week after one that was cooked. */
export function weekSteps(w: { items: unknown[]; done: string[] }, past: number): string[] {
  if (!w.items.length) return [];
  const job = (k: string) => /^\w+\.\d+\.\w+$/.test(k); // "7d679b2b.0.c"; everything else in `done` is a line of the shopping list
  return ["plan", ...(w.done.some((k) => !job(k)) ? ["shop"] : []), ...(w.done.some(job) ? ["cook"] : []), ...(past ? ["again"] : [])];
}
/** The same steps as counts, each at most once a week from one device: "mw:open", "mw:plan", "mw:shop", "mw:cook", "mw:again". */
export function lifeWeek(...steps: string[]) { for (const s of steps) weekly("mw:" + s); }

/** Right after the cook says yes to usage counts: what was reached so far goes out once. */
export function lifeConsent() { send(); weekly("wau"); }
