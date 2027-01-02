// App-wide UI state: theme, toasts, timers, sheets.
import { Persisted, KEYS } from "./store.svelte";
import { fuego, type Cue } from "./fuego.svelte";
import { t as tx } from "./i18n.svelte";

declare global { interface Window { ChefsheetApp?: any; chefsheetVoice?: () => void; webkitAudioContext?: any } }
export const native = () => !!window.ChefsheetApp;
/** The Android app 3.1+ (Capacitor): the whole app and every tech card are built in, so no offline worker is needed. */
export const builtIn = () => !!(window as any).Capacitor?.isNativePlatform?.();
/** The iPhone app (Capacitor iOS, see core/ios.ts). */
export const iosApp = () => (window as any).Capacitor?.getPlatform?.() === "ios";

/* ---------- theme ---------- */
export const THEMES = [["auto", "Like the phone"], ["light", "Light"], ["dark", "Dark"]] as const;
export const theme = new Persisted<string>(KEYS.theme, "auto");
export function applyTheme() {
  const t = theme.v === "night" ? "dark" : THEMES.some((x) => x[0] === theme.v) ? theme.v : "auto";
  if (t === "auto") document.documentElement.removeAttribute("data-theme"); else document.documentElement.setAttribute("data-theme", t);
}
export function nextTheme() { const i = THEMES.findIndex((x) => x[0] === theme.v); theme.set(THEMES[(i + 1) % THEMES.length][0]); applyTheme(); return THEMES[(i + 1) % THEMES.length][1]; }

/** A short buzz to confirm a tap (Android: vibration, the phone setting for touch vibration still applies; iPhone app: the Taptic Engine). */
export function haptic(ms = 12) { try { if (window.ChefsheetApp?.haptic) window.ChefsheetApp.haptic("tap"); else navigator.vibrate?.(ms); } catch {} }

/* ---------- toast ---------- */
class Toasts { msg = $state(""); n = $state(0); cue = $state<Cue | undefined>(undefined); private t: any = 0;
  /** the change that can be taken back while the message is on the screen (core/undo.ts) */
  act = $state.raw<{ go: () => void; ok: () => boolean } | null>(null);
  /** cue: Fuego reacts (the one on screen, or a small one in the toast). */
  show(m: string, cue?: Cue, ms = 2600) { haptic(); this.act = null; this.msg = tx(m); this.cue = cue; this.n++; clearTimeout(this.t); this.t = setTimeout(() => this.hide(), ms); if (cue) fuego.cue(cue); }
  hide() { this.msg = ""; this.act = null; }
  undo(m: string, go: () => void, ok: () => boolean, cue?: Cue) { this.show(m, cue, 6000); this.act = { go, ok }; } }
export const toast = new Toasts();

/* ---------- timers ---------- */
export interface Timer { id: string; label: string; ctx: string; dur: number; end: number; left: number; run: boolean; fired: boolean }
let actx: AudioContext | null = null;
// Running timers survive a reload or Android closing the app in the background (the native alarm rings anyway):
// a device key outside bb-*, so they are not part of backups or sync. A timer that ended over 15 minutes ago is dropped.
const TK = "cs-timers";
class Timers {
  list = $state<Timer[]>([]);
  private iv: any = null;
  constructor() {
    try {
      const a: Timer[] = JSON.parse(localStorage.getItem(TK) || "[]"), now = Date.now();
      this.list = (Array.isArray(a) ? a : []).filter((t) => t && t.id && !t.fired && !(t.run && t.end < now - 9e5));
      if (this.list.length) this.loop();
    } catch {}
  }
  private save() { try { if (this.list.length) localStorage.setItem(TK, JSON.stringify(this.list)); else localStorage.removeItem(TK); } catch {} }
  /** quiet: no message, the timer bar says enough where a message would cover the next button (cooking session). */
  add(sec: number, label: string, ctx = "", quiet = false) {
    try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === "suspended") actx.resume(); } catch {}
    const t: Timer = { id: Math.random().toString(36).slice(2), label, ctx, dur: sec, end: Date.now() + sec * 1000, left: sec, run: true, fired: false };
    this.list.push(t); this.save(); this.native(t, true); this.loop(); if (!quiet) toast.show(tx("Heard. Timer on:") + " " + label, "heard");
  }
  private loop() { if (!this.iv) this.iv = setInterval(() => this.tick(), 500); }
  tick() {
    const now = Date.now(); let any = false;
    for (const t of this.list) {
      if (t.run) { t.left = (t.end - now) / 1000; if (t.left <= 0 && !t.fired) { t.fired = true; t.run = false; t.left = 0; alarm(t); this.save(); } }
      if (t.run) any = true;
    }
    if (!any && !this.list.some((t) => t.fired)) { clearInterval(this.iv); this.iv = null; }
  }
  pause(id: string) {
    const t = this.list.find((x) => x.id === id); if (!t || t.fired) return;
    if (t.run) { t.run = false; t.left = (t.end - Date.now()) / 1000; this.native(t, false); }
    else { t.run = true; t.end = Date.now() + t.left * 1000; this.native(t, true); this.loop(); }
    this.save();
  }
  remove(id: string) { const t = this.list.find((x) => x.id === id); if (t) this.native(t, false); this.list = this.list.filter((x) => x.id !== id); this.save(); }
  private native(t: Timer, on: boolean) {
    const A = window.ChefsheetApp; if (!A || !A.setTimer) return;
    try { if (on) A.setTimer(t.id, t.end, t.label + (t.ctx ? " · " + t.ctx : "")); else A.cancelTimer(t.id); } catch {}
  }
}
export const timers = new Timers();
function alarm(t: Timer) {
  try { if (window.ChefsheetApp?.haptic) window.ChefsheetApp.haptic("alarm"); else navigator.vibrate?.([300, 120, 300, 120, 600]); } catch {}
  try {
    if (!actx) return; const now = actx.currentTime;
    for (let i = 0; i < 3; i++) { const o = actx.createOscillator(), g = actx.createGain(); o.frequency.value = 880; g.gain.setValueAtTime(0.0001, now + i * 0.45); g.gain.exponentialRampToValueAtTime(0.4, now + i * 0.45 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.45 + 0.35); o.connect(g).connect(actx.destination); o.start(now + i * 0.45); o.stop(now + i * 0.45 + 0.4); }
  } catch {}
  toast.show(tx("Pick up!") + " " + t.label, "alarm");
  import("./review").then((m) => m.softWin()).catch(() => {}); // a timer that rang: real work for the rating ask
}

/* ---------- share / copy ---------- */
export async function copyText(t: string, msg = "Copied") {
  if (window.ChefsheetApp?.copyText) { try { window.ChefsheetApp.copyText(t); toast.show(msg); return; } catch {} }
  try { await navigator.clipboard.writeText(t); toast.show(msg); } catch { toast.show("Could not copy"); }
}
export async function shareText(title: string, text: string) {
  if (window.ChefsheetApp?.shareText) { try { window.ChefsheetApp.shareText(title, text); return; } catch {} }
  if (navigator.share) { try { await navigator.share({ title, text }); return; } catch (e: any) { if (e?.name === "AbortError") return; } }
  copyText(text, "Copied. Paste it into any chat or email");
}

/* ---------- picking dishes for the order ---------- */
// "Pick dishes" in Kitchen opens the library in this mode: a bar over the tabs counts the dishes and leads back to the order
export const picking = $state({ on: false });
export function pickDishes() { picking.on = true; location.hash = "#recipes"; }
