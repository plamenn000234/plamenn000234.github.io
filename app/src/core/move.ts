/* The app moved from plamenn000234.github.io to app.toquebook.app.
   Browsers keep saved data per address, so the old address packs everything the cook saved
   (favourites, orders, notes, settings, sign-in) into the link and opens the new address once;
   the new address takes only what it does not have yet. Afterwards the old address just forwards. */

export const APP_HOST = "app.toquebook.app";
export const APP = "https://" + APP_HOST + "/";
const OLD_HOST = "plamenn000234.github.io";
const DONE = "bb-moved";
const TAG = "#move=";
const MAX = 1_500_000; // characters; links longer than this are not safe in every browser

/** The Android app opens the new address only from version 2.6 on (user agent ChefsheetApp/5). */
function nativeCanMove() { const m = navigator.userAgent.match(/ChefsheetApp\/(\d+)/); return !m || +m[1] >= 5; }

function toB64u(b: Uint8Array) {
  let s = ""; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
const fromB64u = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
async function pipe(b: Uint8Array, t: ReadableWritablePair<Uint8Array, any>) { return new Uint8Array(await new Response(new Blob([b as BlobPart]).stream().pipeThrough(t)).arrayBuffer()); }

export async function pack(o: unknown) {
  const raw = new TextEncoder().encode(JSON.stringify(o));
  if (typeof CompressionStream === "function") { try { return "z" + toB64u(await pipe(raw, new CompressionStream("gzip"))); } catch {} }
  return "j" + toB64u(raw);
}
export async function unpack(s: string) {
  let b = fromB64u(s.slice(1));
  if (s[0] === "z") b = await pipe(b, new DecompressionStream("gzip"));
  return JSON.parse(new TextDecoder().decode(b));
}

/** On the new address: take the data that came in the link, keep what is already here. */
async function take() {
  if (!location.hash.startsWith(TAG)) return;
  let h = "";
  try {
    const p = await unpack(location.hash.slice(TAG.length)) as { h?: string; d?: Record<string, string> };
    h = typeof p.h === "string" && p.h.startsWith("#") ? p.h : "";
    for (const [k, v] of Object.entries(p.d || {})) if (typeof v === "string" && localStorage.getItem(k) === null) { try { localStorage.setItem(k, v); } catch {} }
  } catch {}
  history.replaceState(null, "", location.pathname + location.search + h);
}

/** On the old address: open the new one, with the saved data the first time. Resolves true when the page is leaving. */
async function go() {
  const rest = location.pathname + location.search;
  if (localStorage.getItem(DONE)) { location.replace(APP.slice(0, -1) + rest + location.hash); return true; }
  // Only move when the new address really serves the app (alive.json comes with the app's own build); otherwise stay here and try again next time.
  // the Android app 3.1+ (ChefsheetApp/7) has the new address built in: it is always there
  const up = (+(navigator.userAgent.match(/ChefsheetApp\/(\d+)/)?.[1] || 0) >= 7) || await Promise.race([fetch(APP + "alive.json", { cache: "no-store" }).then((r) => r.json()).then((j) => j?.app === "toquebook", () => false), new Promise<boolean>((r) => setTimeout(() => r(false), 3000))]);
  if (!up) return false;
  const d: Record<string, string> = {};
  for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i)!; if (k !== DONE && k !== "bb-lazy-reload") d[k] = localStorage.getItem(k)!; }
  const s = await pack({ h: location.hash, d });
  if (s.length > MAX) return false;
  try { localStorage.setItem(DONE, String(Date.now())); } catch {}
  location.replace(APP.slice(0, -1) + rest + TAG + s);
  return true;
}

export async function moveHome(): Promise<boolean> {
  try {
    if (location.hostname === APP_HOST) { await take(); return false; }
    if (location.hostname === OLD_HOST && nativeCanMove()) return await go();
  } catch {}
  return false;
}
