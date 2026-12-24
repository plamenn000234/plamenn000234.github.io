// Reminders for the work: the prep plan on the days before an event, cooling checks (90 min and 6 h), temperature checks,
// the home week (buy, cook, thaw), the day a holiday pack opens, and the card of the day only for people who use the learning games.
// Android app: planned on the phone a week ahead (no server). Browser: web push, the server only wakes the device at the time it was given.
import { cloud, api } from "./cloud.svelte";
import { SEASONS, seasonsOn } from "./seasons";

export interface Reminder { k: string; t: string; d?: string; title: string; body: string; url: string }
const hm = (t: number) => { const d = new Date(t); return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); };
const ymd = (t: number) => { const d = new Date(t); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };

export async function reminderList(): Promise<Reminder[]> {
  const r = cloud.a.rem, out: Reminder[] = [], today = ymd(Date.now());
  const { coolDue, prepDays, gamesOn } = await import("./shift");
  if (r.cool !== false) for (const c of coolDue()) if (c.at > Date.now()) out.push({ k: "cool-" + c.id + (c.first ? "a" : "b"), t: hm(c.at), d: ymd(c.at), title: (c.first ? "90-minute" : "6-hour") + " cooling check", body: c.food + ": probe it now. It should be " + c.max + " °C or below.", url: "#haccp" });
  if (r.week !== false) try {
    const { wk, loadWeek, homeParts } = await import("./weekState.svelte");
    if (wk.v.items.length) {
      const L = await loadWeek(), got = new Set(wk.v.done), { shopping } = await import("./home"), { weekReminders } = await import("./weekRemind");
      out.push(...weekReminders(wk.v, L, shopping(homeParts()).secs.flat().filter((e) => !got.has("h:" + e.k)).length));
    }
  } catch { /* offline before the week was ever opened: the next start plans it */ }
  out.push(...(await prepDays(r.prep)));
  if (r.card && gamesOn()) out.push({ k: "card", t: r.card, title: "Card of the day", body: "One question, half a minute. Keep your streak going.", url: "#learn" });
  r.haccp.filter((t) => /^\d\d:\d\d$/.test(t)).slice(0, 6).forEach((t, i) => out.push({ k: "haccp" + i, t, title: "Temperature check", body: "Time to log the fridge and freezer temperatures.", url: "#haccp" }));
  if (r.packs && seasonsOn()) for (const s of SEASONS) if (s.from >= today) out.push({ k: "pack-" + s.id, t: "10:00", d: s.from, title: s.name + " pack is open", body: s.title, url: "#season-" + s.id });
  return out.slice(0, 12);
}

const A = () => (window as any).ChefsheetApp;
/** Where reminders can work here: "app" (Android app), "push" (browser), "update" (an older Android app), "no". */
export function reminderSupport(): "app" | "push" | "update" | "no" {
  if (A()?.setReminder) return "app";
  if (document.documentElement.classList.contains("native")) return "update";
  return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window ? "push" : "no";
}

const IDS = "cs-remids";
function planOnPhone(list: Reminder[]) {
  const a = A(); let old: string[] = []; try { old = JSON.parse(localStorage.getItem(IDS) || "[]"); } catch {}
  for (const id of old) try { a.cancelReminder(id); } catch {}
  const ids: string[] = [], now = Date.now();
  if (cloud.a.rem.on) for (const r of list) {
    const [h, m] = r.t.split(":").map(Number);
    for (let i = 0; i < (r.d ? 60 : 7); i++) {
      const d = new Date(now); d.setDate(d.getDate() + i); d.setHours(h, m, 0, 0);
      if (d.getTime() <= now || (r.d && ymd(d.getTime()) !== r.d)) continue;
      const id = r.k + "-" + i; a.setReminder(id, d.getTime(), r.title, r.body); ids.push(id);
    }
  }
  try { localStorage.setItem(IDS, JSON.stringify(ids)); } catch {}
}

function key(s: string) { const b = atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)); return Uint8Array.from(b, (c) => c.charCodeAt(0)); }
async function planByPush(list: Reminder[], ask: boolean) {
  const reg = await navigator.serviceWorker.ready; let sub = await reg.pushManager.getSubscription();
  if (!cloud.a.rem.on) { if (sub) { await api("DELETE", "/push", { endpoint: sub.endpoint }).catch(() => {}); await sub.unsubscribe().catch(() => {}); } return true; }
  if (Notification.permission !== "granted") { if (!ask || (await Notification.requestPermission()) !== "granted") return false; }
  if (!sub) { const { key: k } = await api<{ key: string }>("GET", "/push/key"); sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key(k) }); }
  await api("POST", "/push", { endpoint: sub.endpoint, tz: new Date().getTimezoneOffset(), rem: list });
  return true;
}

/** Saves the reminder plan. ask = may show the permission prompt (only after a tap). Returns false when notifications are not allowed. */
export async function applyReminders(ask = false) {
  const s = reminderSupport();
  try {
    if (s === "app") { planOnPhone(await reminderList()); return true; }
    if (s === "push") return await planByPush(await reminderList(), ask);
  } catch { return false; }
  return false;
}
/** The switch in My week. Turned on from there, only the week speaks: no holiday packs, no question of the day. */
export async function weekRemindersOn(on: boolean) {
  const r = cloud.a.rem, was = { ...r };
  if (on && !r.on) Object.assign(r, { on: true, packs: false, card: "", haccp: [] });
  r.week = on; cloud.save();
  if (await applyReminders(on)) return true;
  if (on) { cloud.a.rem = { ...was, on: false }; cloud.save(); }
  return !on;
}
/** On every start: plans the next week again (Android) and tells the server the current time zone (browser). */
export function startReminders() { if (cloud.a.rem.on) setTimeout(() => applyReminders(false), 3000); }
/** Plans again a moment after the order or a log changed (several quick edits make one call). */
let rt: ReturnType<typeof setTimeout> | undefined;
export function replan() { if (!cloud.a.rem.on) return; clearTimeout(rt); rt = setTimeout(() => applyReminders(false), 2000); }
