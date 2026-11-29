// Reminders: card of the day, temperature checks and the day a holiday pack opens.
// Android app: planned on the phone a week ahead (no server). Browser: web push, the server only wakes the device at the time it was given.
import { cloud, api } from "./cloud.svelte";
import { SEASONS, seasonsOn } from "./seasons";

export interface Reminder { k: string; t: string; d?: string; title: string; body: string; url: string }
const ymd = (t: number) => { const d = new Date(t); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };

export function reminderList(): Reminder[] {
  const r = cloud.a.rem, out: Reminder[] = [], today = ymd(Date.now());
  if (r.card) out.push({ k: "card", t: r.card, title: "Card of the day", body: "One question, half a minute. Keep your streak going.", url: "#learn" });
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
    if (s === "app") { planOnPhone(reminderList()); return true; }
    if (s === "push") return await planByPush(reminderList(), ask);
  } catch { return false; }
  return false;
}
/** On every start: plans the next week again (Android) and tells the server the current time zone (browser). */
export function startReminders() { if (cloud.a.rem.on) setTimeout(() => applyReminders(false), 3000); }
