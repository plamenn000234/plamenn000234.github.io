// The optional account and the server (Cloudflare Worker, see server/worker.js).
// Without an account the app works as before. Signed in: a cloud copy, shared kitchens with roles,
// a live prep board, verifiable certificates and community recipes.
// The session token is kept in its own key, outside bb-*, so it never lands in a backup file.
import { backup, restore, mergeIn, setBase, initMt, setOnWrite, changedHere } from "./store.svelte";
import { phCapture, obs, startObserve } from "./observe";
import { toast } from "./ui.svelte";
import { t as tx } from "./i18n.svelte";

// own domain since 04.12.2026 (Workers custom domain); the old patient-firefly-eed2...workers.dev address keeps working
const DEFAULT_API = "https://api.toquebook.app";
export const API = (() => { try { return localStorage.getItem("cs-api") || DEFAULT_API; } catch { return DEFAULT_API; } })();
const AK = "cs-account";

export interface User { id: string; email: string; name: string }
export interface KitchenRef { id: string; name: string; role: "owner" | "chef" | "cook" }
export interface Profile { nick: string; pub: boolean }
interface Acct { token: string; user: User | null; kitchens: KitchenRef[]; syncAt: number; auto: boolean; stats: boolean; errs: boolean; profile: Profile; admin: boolean; rem: Rem; team: boolean; asked: boolean }
/** Reminders: card of the day, temperature checks, the opening day of holiday packs. Times are HH:MM on this device. */
export interface Rem { on: boolean; card: string; haccp: string[]; packs: boolean; prep?: string; cool?: boolean; week?: boolean }
const blank = (): Acct => ({ token: "", user: null, kitchens: [], syncAt: 0, auto: true, stats: false, errs: true, profile: { nick: "", pub: false }, admin: false, rem: { on: false, card: "09:00", haccp: [], packs: true }, team: false, asked: false });
function load(): Acct { try { return { ...blank(), ...JSON.parse(localStorage.getItem(AK) || "{}") }; } catch { return blank(); } }

class Cloud {
  a = $state<Acct>(load());
  google = $state<string | null>(null); // the Google client id from the server, "" = not set up yet, null = not asked
  googleIos = ""; // the same for the iPhone app, which has its own client id
  online = $state(true);
  tooBig = $state(false); // the cloud refused the copy: this device's changes are not in it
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
  try { const j = await api<{ google: string | boolean; googleIos?: string }>("GET", "/"); cloud.googleIos = j.googleIos || ""; cloud.google = typeof j.google === "string" ? j.google : ""; } catch { cloud.google = null; }
  return cloud.google;
}
export async function signInWith(credential: string, apple?: { code: string; name: string }) {
  const j = await api<{ token: string; user: User }>("POST", apple ? "/auth/apple" : "/auth/google", { credential, ...apple });
  cloud.a.token = j.token; cloud.a.user = j.user; cloud.save(); await refresh(); return j.user;
}
let gis: Promise<any> | null = null;
function loadGis() {
  gis ||= new Promise((ok, no) => { const s = document.createElement("script"); s.src = "https://accounts.google.com/gsi/client"; s.async = true; s.onload = () => ok((window as any).google); s.onerror = () => { gis = null; no(new Error("gis")); }; document.head.appendChild(s); });
  return gis;
}
const APPLE_LOGO = '<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701"/></svg>';
/** The iPhone app: Sign in with Apple first, then Google once its iPhone client id is set on the server. Both open the iPhone's own sheet. */
function iosButtons(el: HTMLElement, A: any, done: (u: User) => void) {
  const make = (cls: string, icon: string, label: string, run: () => Promise<User>) => {
    const b = document.createElement("button"); b.className = "gbtn " + cls; b.innerHTML = icon; b.append(label);
    b.onclick = async () => { // closing the sheet is not an error
      b.disabled = true;
      try { done(await run()); } catch (e: any) { if (e?.code !== "canceled") toast.show(errText(e)); } finally { b.disabled = false; }
    };
    return b;
  };
  const list = [make("apple", APPLE_LOGO, tx("Sign in with Apple"), async () => { const r = await A.appleSignIn(); return signInWith(r.identityToken, { code: r.authorizationCode, name: r.name }); })];
  if (cloud.googleIos) list.push(make("", "", tx("Sign in with Google"), async () => signInWith((await A.googleSignInIOS(cloud.googleIos)).idToken)));
  el.replaceChildren(...list);
}
/** Draws the sign-in buttons into el. Returns false where signing in can't run (no client id, offline, an old Android app). */
export async function signInButtons(el: HTMLElement, done: (u: User) => void) {
  const id = await serverInfo(), A: any = (window as any).ChefsheetApp;
  if (A?.appleSignIn) { if (id == null) return false; iosButtons(el, A, done); return true; }
  if (!id) return false;
  if (A?.googleSignIn) { // the Android app signs in natively and hands back the ID token
    const b = document.createElement("button"); b.className = "gbtn"; b.textContent = "Sign in with Google";
    b.onclick = () => { (window as any).chefsheetGoogle = (tok: string) => tok && signInWith(tok).then(done).catch((e) => toast.show(errText(e))); A.googleSignIn(id); };
    el.replaceChildren(b); return true;
  }
  // in-app web views may not show Google's sign-in page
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
   A device takes the parts that changed later on another device and keeps its own newer ones; a list changed on both is joined. */
export const DEVICE = (() => { try { let d = localStorage.getItem("cs-dev"); if (!d) { d = Math.random().toString(36).slice(2, 12); localStorage.setItem("cs-dev", d); } return d; } catch { return "x"; } })();
let dirty = false;
async function push(careful: boolean) {
  const data = backup(); dirty = false;
  try { const j = await api<{ at: number }>("PUT", "/sync", { data, device: DEVICE, ...(careful ? { base: cloud.a.syncAt } : {}) }); cloud.a.syncAt = j.at; cloud.save(); setBase(data.mt as Record<string, number>); return j.at; }
  catch (e) { dirty = true; throw e; }
}
/** "Save now". With the sync on it takes in the other devices first; with it off this device's copy replaces the one in the cloud. */
export const pushCopy = () => (cloud.a.auto ? meet() : push(false));
export async function pullCopy() {
  const j = await api<{ at: number; data: any }>("GET", "/sync"); if (!j.data) return -1;
  const n = restore(j.data); setBase(j.data.mt); cloud.a.syncAt = j.at; cloud.save(); return n;
}
let timer: any = 0, lastCheck = 0, running: Promise<number> | null = null;
/** Takes in what changed on the other devices. Returns how many parts changed here. */
async function pullNewer() {
  const m = await api<{ at: number; device: string }>("GET", "/sync?meta=1"); lastCheck = Date.now();
  if (!m.at || m.at <= cloud.a.syncAt) return 0;
  const j = await api<{ at: number; data: any }>("GET", "/sync"); const x = m.device === DEVICE ? null : mergeIn(j.data, !cloud.a.syncAt);
  if (x?.joined) dirty = true; if (x?.stale) cloud.fresh = true;
  cloud.a.syncAt = j.at; cloud.save(); return x?.n || 0;
}
/** Takes in the other devices' changes and saves this one's; another device may save in between, then once more. */
async function meet() { await pullNewer(); try { return await push(true); } catch (e) { if (!(e instanceof ApiError && e.code === "changed")) throw e; await pullNewer(); return push(true); } }
/** Pulls, then saves this device's changes. Safe to call often. */
export function syncNow(): Promise<number> {
  if (!cloud.signed || !cloud.a.auto) return Promise.resolve(0);
  return (running ||= (async () => {
    let n = 0;
    try {
      n = await pullNewer();
      if (dirty || !cloud.a.syncAt) {
        try { await push(true); }
        catch (e) { if (e instanceof ApiError && e.code === "changed") { n += await pullNewer(); await push(true); } else throw e; }
      }
      cloud.tooBig = false;
    } catch (e) { if (e instanceof ApiError && e.code === "too_big") cloud.tooBig = true; } finally { running = null; }
    return n;
  })());
}
/** Before the screens load: take in the other devices' changes (waits at most 2.5 s, so a slow network never blocks the app). */
export async function bootSync() {
  initMt(); if (!cloud.signed || !cloud.a.auto || !navigator.onLine) return;
  await Promise.race([pullNewer().catch(() => 0), new Promise((ok) => setTimeout(ok, 1200))]);
  if (changedHere(cloud.a.syncAt)) { dirty = true; setTimeout(() => syncNow(), 4000); } // changed here while offline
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

export async function saveProfile(p: Profile) { const j = await api<Profile & { ok: boolean }>("PATCH", "/me/profile", p); cloud.a.profile = { nick: j.nick, pub: j.pub }; cloud.save(); return j; }

/* ---------- a tech card by private link, and "Report a mistake" ---------- */
export const shareUrl = (id: string) => API + "/s/" + id;
export async function shareLink(data: unknown) { return (await api<{ id: string }>("POST", "/share", { data })).id; }
export async function sendFix(f: { rid: string; name: string; kind: string; text: string }) { return api("POST", "/fix", { ...f, v: __APP_VERSION__ }); }

/* ---------- anonymous usage counts: event names only, no ids, can be turned off ---------- */
const evq: string[] = [];
export function track(ev: string) { if (!cloud.a.stats) return; if (evq.length < 40) evq.push(ev); phCapture(ev); }
function flush() {
  if (!evq.length || !cloud.a.stats) return;
  const body = JSON.stringify({ v: __APP_VERSION__, ev: evq.splice(0), ...(obs.posthog ? { ph: 1 } : {}) });
  try { if (!navigator.sendBeacon?.(API + "/ev", new Blob([body], { type: "text/plain" }))) fetch(API + "/ev", { method: "POST", body, keepalive: true }).catch(() => {}); } catch {}
}
export function startStats() { startObserve(); track("open"); addEventListener("visibilitychange", () => document.visibilityState === "hidden" && flush()); addEventListener("pagehide", flush); startErrors(); }

/* ---------- anonymous error reports: error text, file:line, version and screen; on by default, can be turned off ---------- */
const sent = new Set<string>();
function report(m: unknown, s: string) {
  if (!cloud.a.errs || sent.size >= 5) return;
  const msg = String(m || "").slice(0, 200); if (!msg || /ResizeObserver loop|Script error\.?$/i.test(msg)) return;
  const src = s.replace(/^.*\/(v3\/)?/, "").slice(0, 120), r = location.hash.split("?")[0].slice(0, 40);
  if (sent.has(msg)) return; sent.add(msg);
  const body = JSON.stringify({ v: __APP_VERSION__ + "+" + __BUILD__, e: [{ m: msg, s: src, r }], ...(obs.sentry ? { s: 1 } : {}) });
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
