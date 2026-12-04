// The optional account and the server (Cloudflare Worker, see server/worker.js).
// Without an account the app works as before. Signed in: a cloud copy, shared kitchens with roles,
// a live prep board, verifiable certificates and community recipes.
// The session token is kept in its own key, outside bb-*, so it never lands in a backup file.
import { backup, restore, mergeIn, initMt, setOnWrite, mtimes } from "./store.svelte";
import { toast } from "./ui.svelte";

// own domain since 04.12.2026 (Workers custom domain); the old patient-firefly-eed2...workers.dev address keeps working
const DEFAULT_API = "https://api.toquebook.app";
export const API = (() => { try { return localStorage.getItem("cs-api") || DEFAULT_API; } catch { return DEFAULT_API; } })();
const AK = "cs-account";

export interface User { id: string; email: string; name: string }
export interface KitchenRef { id: string; name: string; role: "owner" | "chef" | "cook" }
export interface Profile { nick: string; pub: boolean }
interface Acct { token: string; user: User | null; kitchens: KitchenRef[]; syncAt: number; auto: boolean; stats: boolean; errs: boolean; profile: Profile; admin: boolean; rem: Rem; team: boolean; asked: boolean }
/** Reminders: card of the day, temperature checks, the opening day of holiday packs. Times are HH:MM on this device. */
export interface Rem { on: boolean; card: string; haccp: string[]; packs: boolean }
const blank = (): Acct => ({ token: "", user: null, kitchens: [], syncAt: 0, auto: true, stats: false, errs: true, profile: { nick: "", pub: false }, admin: false, rem: { on: false, card: "09:00", haccp: [], packs: true }, team: false, asked: false });
function load(): Acct { try { return { ...blank(), ...JSON.parse(localStorage.getItem(AK) || "{}") }; } catch { return blank(); } }

class Cloud {
  a = $state<Acct>(load());
  google = $state<string | null>(null); // the Google client id from the server, "" = not set up yet, null = not asked
  online = $state(true);
  busy = $state(false);
  fresh = $state(false); // another device's changes were taken in: the screens show them after a reload
  get signed() { return !!this.a.token && !!this.a.user; }
  save() { try { localStorage.setItem(AK, JSON.stringify(this.a)); } catch {} }
}
export const cloud = new Cloud();
/** Team and community screens (shared kitchen, prep board, community recipes, leaderboard) are hidden until turned on in Settings, or until the cook is in a kitchen. Links keep working. */
export const teamOn = () => cloud.a.team || cloud.a.kitchens.length > 0;
/** Asks once on Today whether to send anonymous usage counts. */
export function answerStats(yes: boolean) { cloud.a = { ...cloud.a, stats: yes, asked: true }; cloud.save(); }

export class ApiError extends Error { constructor(public status: number, public code: string) { super(code); } }
export async function api<T = any>(method: string, path: string, body?: unknown): Promise<T> {
  let r: Response;
  try {
    r = await fetch(API + path, { method, headers: { "Content-Type": "application/json", ...(cloud.a.token ? { Authorization: "Bearer " + cloud.a.token } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch { cloud.online = false; throw new ApiError(0, "offline"); }
  cloud.online = true;
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    if (r.status === 401 && j.error === "sign_in" && cloud.a.token) { cloud.a = { ...blank(), auto: cloud.a.auto, stats: cloud.a.stats, rem: cloud.a.rem, team: cloud.a.team, asked: cloud.a.asked }; cloud.save(); }
    throw new ApiError(r.status, j.error || "server");
  }
  return j as T;
}
const MSG: Record<string, string> = {
  offline: "No connection. Try again when you are online", sign_in: "Sign in first", bad_code: "No kitchen with this code", role: "Your role can't do this",
  limit: "Daily limit reached. Try again tomorrow", too_big: "Too big to save", not_found: "Not found", full: "This kitchen is full", bad_audience: "Sign-in is not set up yet",
};
export const errText = (e: unknown) => (e instanceof ApiError ? MSG[e.code] || "Something went wrong (" + e.code + ")" : "Something went wrong");
/** Runs a call and shows a toast if it fails. */
export async function tryApi<T>(f: () => Promise<T>): Promise<T | null> { try { return await f(); } catch (e) { toast.show(errText(e)); return null; } }

/* ---------- sign in ---------- */
export async function serverInfo() {
  if (cloud.google != null) return cloud.google;
  try { const j = await api<{ google: string | boolean }>("GET", "/"); cloud.google = typeof j.google === "string" ? j.google : ""; } catch { cloud.google = null; }
  return cloud.google;
}
export async function signInWith(credential: string) {
  const j = await api<{ token: string; user: User }>("POST", "/auth/google", { credential });
  cloud.a.token = j.token; cloud.a.user = j.user; cloud.save(); await refresh(); return j.user;
}
let gis: Promise<any> | null = null;
function loadGis() {
  gis ||= new Promise((ok, no) => { const s = document.createElement("script"); s.src = "https://accounts.google.com/gsi/client"; s.async = true; s.onload = () => ok((window as any).google); s.onerror = () => { gis = null; no(new Error("gis")); }; document.head.appendChild(s); });
  return gis;
}
/** Draws the Google button into el. Returns false where Google sign-in can't run (no client id, offline, the Android app). */
export async function googleButton(el: HTMLElement, done: (u: User) => void) {
  const id = await serverInfo(); if (!id) return false;
  const A: any = (window as any).ChefsheetApp;
  if (A?.googleSignIn) { // the Android app signs in natively and hands back the ID token
    const b = document.createElement("button"); b.className = "gbtn"; b.textContent = "Sign in with Google";
    b.onclick = () => { (window as any).chefsheetGoogle = (tok: string) => tok && signInWith(tok).then(done).catch((e) => toast.show(errText(e))); A.googleSignIn(id); };
    el.replaceChildren(b); return true;
  }
  if (document.documentElement.classList.contains("native")) return false;
  try {
    const g = await loadGis();
    g.accounts.id.initialize({ client_id: id, callback: (r: any) => signInWith(r.credential).then(done).catch((e) => toast.show(errText(e))) });
    g.accounts.id.renderButton(el, { theme: "outline", size: "large", shape: "pill", text: "signin_with", width: 260 });
    return true;
  } catch { return false; }
}
export async function signOut() {
  try { await api("POST", "/auth/logout"); } catch {}
  cloud.a = { ...blank(), auto: cloud.a.auto, stats: cloud.a.stats, rem: cloud.a.rem, team: cloud.a.team, asked: cloud.a.asked }; cloud.save();
}
export async function deleteAccount() { await api("DELETE", "/me"); cloud.a = { ...blank(), stats: cloud.a.stats, rem: cloud.a.rem, team: cloud.a.team, asked: cloud.a.asked }; cloud.save(); }
export async function refresh() {
  if (!cloud.a.token) return null;
  const j = await api<{ user: User; kitchens: KitchenRef[]; sync: { at: number } | null; admin?: boolean; profile?: Profile }>("GET", "/me");
  cloud.a.user = j.user; cloud.a.kitchens = j.kitchens; cloud.a.admin = !!j.admin; if (j.profile) cloud.a.profile = j.profile; cloud.save(); return j;
}

/* ---------- cloud copy and sync between devices ----------
   Every part (favourites, own recipes, orders, notes, Learn progress …) carries the time it last changed.
   A device takes the parts that changed later on another device and keeps its own newer ones. */
export const DEVICE = (() => { try { let d = localStorage.getItem("cs-dev"); if (!d) { d = Math.random().toString(36).slice(2, 12); localStorage.setItem("cs-dev", d); } return d; } catch { return "x"; } })();
export async function pushCopy() { const j = await api<{ at: number }>("PUT", "/sync", { data: backup(), device: DEVICE }); cloud.a.syncAt = j.at; cloud.save(); dirty = false; return j.at; }
export async function pullCopy() {
  const j = await api<{ at: number; data: any }>("GET", "/sync"); if (!j.data) return -1;
  const n = restore(j.data); cloud.a.syncAt = j.at; cloud.save(); return n;
}
let dirty = false, timer: any = 0, lastCheck = 0, running: Promise<number> | null = null;
/** Takes in what changed on the other devices. Returns how many parts changed here. */
async function pullNewer() {
  const m = await api<{ at: number; device: string }>("GET", "/sync?meta=1"); lastCheck = Date.now();
  if (!m.at || m.at <= cloud.a.syncAt) return 0;
  const j = await api<{ at: number; data: any }>("GET", "/sync"); const n = m.device === DEVICE ? 0 : mergeIn(j.data);
  cloud.a.syncAt = j.at; cloud.save(); return n;
}
/** Pulls, then saves this device's changes. Safe to call often. */
export function syncNow(): Promise<number> {
  if (!cloud.signed || !cloud.a.auto) return Promise.resolve(0);
  return (running ||= (async () => {
    let n = 0;
    try {
      n = await pullNewer(); if (n) cloud.fresh = true;
      if (dirty || !cloud.a.syncAt) {
        try { const j = await api<{ at: number }>("PUT", "/sync", { data: backup(), device: DEVICE, base: cloud.a.syncAt }); cloud.a.syncAt = j.at; cloud.save(); dirty = false; }
        catch (e) { if (e instanceof ApiError && e.code === "changed") { const k = await pullNewer(); if (k) cloud.fresh = true; n += k; const j = await api<{ at: number }>("PUT", "/sync", { data: backup(), device: DEVICE, base: cloud.a.syncAt }); cloud.a.syncAt = j.at; cloud.save(); dirty = false; } else throw e; }
      }
    } catch {} finally { running = null; }
    return n;
  })());
}
/** Before the screens load: take in the other devices' changes (waits at most 2.5 s, so a slow network never blocks the app). */
export async function bootSync() {
  initMt(); if (!cloud.signed || !cloud.a.auto || !navigator.onLine) return;
  await Promise.race([pullNewer().catch(() => 0), new Promise((ok) => setTimeout(ok, 1200))]);
  if (Object.values(mtimes()).some((t) => t > cloud.a.syncAt)) { dirty = true; setTimeout(() => syncNow(), 4000); } // changed here while offline
}
export function autoCopy() {
  setOnWrite(() => { if (!cloud.signed || !cloud.a.auto) return; dirty = true; clearTimeout(timer); timer = setTimeout(() => syncNow(), 15e3); });
  addEventListener("visibilitychange", () => {
    if (!cloud.signed || !cloud.a.auto) return;
    if (document.visibilityState === "hidden") { if (dirty) { clearTimeout(timer); syncNow(); } }
    else if (Date.now() - lastCheck > 60e3) syncNow();
  });
  addEventListener("online", () => dirty && syncNow());
}

/* ---------- leaderboards: the learning score goes to the server when signed in ---------- */
export interface Score { week: string; xp: number; rank: number; ws: number; wn: number; blitz: number }
let scoreT: any = 0, lastScore = "";
export function postScore(s: Score) {
  if (!cloud.signed) return; const k = JSON.stringify(s); if (k === lastScore) return;
  clearTimeout(scoreT); scoreT = setTimeout(() => api("POST", "/scores", s).then(() => (lastScore = k)).catch(() => {}), 1200);
}
export async function saveProfile(p: Profile) { const j = await api<Profile & { ok: boolean }>("PATCH", "/me/profile", p); cloud.a.profile = { nick: j.nick, pub: j.pub }; cloud.save(); return j; }

/* ---------- a tech card by private link, and "Report a mistake" ---------- */
export const shareUrl = (id: string) => API + "/s/" + id;
export async function shareLink(data: unknown) { return (await api<{ id: string }>("POST", "/share", { data })).id; }
export async function sendFix(f: { rid: string; name: string; kind: string; text: string }) { return api("POST", "/fix", { ...f, v: __APP_VERSION__ }); }

/* ---------- anonymous usage counts: event names only, no ids, can be turned off ---------- */
const evq: string[] = [];
export function track(ev: string) { if (cloud.a.stats && evq.length < 40) evq.push(ev); }
function flush() {
  if (!evq.length || !cloud.a.stats) return;
  const body = JSON.stringify({ v: __APP_VERSION__, ev: evq.splice(0) });
  try { if (!navigator.sendBeacon?.(API + "/ev", new Blob([body], { type: "text/plain" }))) fetch(API + "/ev", { method: "POST", body, keepalive: true }).catch(() => {}); } catch {}
}
export function startStats() { track("open"); addEventListener("visibilitychange", () => document.visibilityState === "hidden" && flush()); addEventListener("pagehide", flush); startErrors(); }

/* ---------- anonymous error reports: error text, file:line, version and screen; on by default, can be turned off ---------- */
const sent = new Set<string>();
function report(m: unknown, s: string) {
  if (!cloud.a.errs || sent.size >= 5) return;
  const msg = String(m || "").slice(0, 200); if (!msg || /ResizeObserver loop|Script error\.?$/i.test(msg)) return;
  const src = s.replace(/^.*\/(v3\/)?/, "").slice(0, 120), r = location.hash.split("?")[0].slice(0, 40);
  if (sent.has(msg)) return; sent.add(msg);
  const body = JSON.stringify({ v: __APP_VERSION__, e: [{ m: msg, s: src, r }] });
  try { if (!navigator.sendBeacon?.(API + "/err", new Blob([body], { type: "text/plain" }))) fetch(API + "/err", { method: "POST", body, keepalive: true }).catch(() => {}); } catch {}
}
function startErrors() {
  addEventListener("error", (e) => { if (e.error || e.message) report(e.message, `${e.filename || ""}:${e.lineno || 0}:${e.colno || 0}`); });
  addEventListener("unhandledrejection", (e) => { const x = e.reason; if (x && (x.name === "AbortError" || /Failed to fetch|NetworkError|Load failed/i.test(String(x.message || x)))) return; report(x?.message || x, String(x?.stack || "").split("\n").find((l) => /\.js:\d+/.test(l))?.trim() || ""); });
}

/* ---------- verifiable certificates ---------- */
export const certUrl = (id: string) => API + "/c/" + id;
/** Registers a certificate when signed in, so the PDF can carry a QR anyone can check. */
export async function registerCert(c: { name: string; title: string; score: number; date: string }) {
  if (!cloud.signed) return null;
  try { return (await api<{ id: string }>("POST", "/certs", c)).id; } catch { return null; }
}
