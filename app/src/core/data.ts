// Data files (index.json, learn.json, drops.json, r/*.json).
// On the web they come from the site root. In the Android app 3.1 they are built in, and newer tech cards come from
// the server without an app update: data.json lists a hash per file; the app downloads only the files that differ
// from the built-in ones, keeps them in Cache Storage ("cs-data"), and uses them from the next start on.
// A half-finished download is never used, and an app update (new built-in files) starts over.
import { ROOT } from "./root";

const SERVER = "https://toquebook-app.pages.dev/"; // the same files as app.toquebook.app (which the app itself answers inside)
const CACHE = "cs-data", META = "cs-data", CHECK = "cs-data-check", EVERY = 6 * 3600e3;
type Manifest = { v: string; f: Record<string, string>; /** the Spanish text of tech cards, downloaded only by an app in Spanish */ es?: Record<string, string> };
type Meta = { base: string; v: string; files: string[] };

const builtIn = () => !!(window as any).Capacitor?.isNativePlatform?.();
const server = () => { try { return localStorage.getItem("cs-data-server") || SERVER; } catch { return SERVER; } }; // tests point this elsewhere
function meta(): Meta | null { try { return JSON.parse(localStorage.getItem(META) || "null"); } catch { return null; } }

let local: Promise<Manifest | null> | null = null;
const localManifest = () => (local ??= fetch(ROOT + "data.json").then((r) => (r.ok ? r.json() : null)).catch(() => null));

/** The newer copy from the server when there is one for this file and these built-in files, else the built-in one. */
let active: Promise<Meta | null> | null = null;
function activeMeta() {
  return (active ??= (async () => {
    const m = meta(); if (!m || !builtIn()) return null;
    const l = await localManifest();
    if (!l || l.v !== m.base) { try { localStorage.removeItem(META); } catch {} caches.delete(CACHE).catch(() => {}); return null; }
    return m;
  })());
}

export async function getData(path: string, fresh = false): Promise<Response> {
  if (builtIn()) {
    const m = await activeMeta();
    if (m && m.files.includes(path)) { const hit = await caches.open(CACHE).then((c) => c.match(path)).catch(() => undefined); if (hit) return hit; }
    return fetch(ROOT + path);
  }
  return fetch(ROOT + path + (fresh ? "?fresh=1" : ""));
}

export interface Refresh { checked: boolean; v?: string; changed?: number; error?: string }
/** In the background, at most every 6 hours, not on mobile data or Data Saver: download changed files for the next start. */
let going: Promise<Refresh> | null = null;
/** One check at a time: a tap on "Check for new tech cards" during the background check waits for it, nothing is downloaded twice. */
export async function refreshData(force = false): Promise<Refresh> {
  if (going) { const r = await going; if (r.checked || !force) return r; }
  const run = check(force); going = run;
  try { return await run; } finally { if (going === run) going = null; }
}
async function check(force: boolean): Promise<Refresh> {
  if (!builtIn()) return { checked: false };
  try {
    const c: any = (navigator as any).connection;
    if (!force) {
      if (!navigator.onLine || c?.saveData || c?.type === "cellular") return { checked: false };
      if (Date.now() - +(localStorage.getItem(CHECK) || 0) < EVERY) return { checked: false };
    }
    const l = await localManifest(); if (!l) return { checked: false, error: "no built-in list" };
    const s: Manifest = await fetch(server() + "data.json", { cache: "no-store" }).then((r) => { if (!r.ok) throw new Error("data.json " + r.status); return r.json(); });
    try { localStorage.setItem(CHECK, String(Date.now())); } catch {}
    const es = globalThis.document?.documentElement.lang === "es"; if (es && s.es) s.v += "+es";
    const m = meta();
    if (m && m.base === l.v && m.v === s.v) return { checked: true, v: s.v, changed: m.files.length };
    const want = es ? { ...s.f, ...s.es } : s.f, have: Record<string, string> = { ...l.f, ...l.es };
    const changed = Object.keys(want).filter((p) => want[p] !== have[p]);
    if (!changed.length) { try { localStorage.removeItem(META); } catch {} return { checked: true, v: s.v, changed: 0 }; }
    // into a new cache first; the copy in use is swapped only when every file is in
    const tmp = CACHE + "-new"; await caches.delete(tmp); const box = await caches.open(tmp);
    for (const p of changed) {
      const r = await fetch(server() + p + "?v=" + want[p]);
      if (!r.ok) throw new Error(p + " " + r.status);
      await box.put(p, new Response(await r.blob(), { headers: { "Content-Type": "application/json" } }));
    }
    try { localStorage.removeItem(META); } catch {}
    await caches.delete(CACHE); const live = await caches.open(CACHE);
    for (const p of changed) { const r = await box.match(p); if (r) await live.put(p, r); }
    await caches.delete(tmp);
    localStorage.setItem(META, JSON.stringify({ base: l.v, v: s.v, files: changed } satisfies Meta));
    return { checked: true, v: s.v, changed: changed.length };
  } catch (e) {
    return { checked: false, error: String((e as Error)?.message || e) };
  }
}
