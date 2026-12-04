// Keeping the cook's work safe in a browser. Without an account everything lives only in this browser's storage,
// which a browser may clear (Safari on iPhone: after 7 days without a visit; any browser when the disk is full).
// 1) Once there is real work saved, ask the browser to keep this site's storage (navigator.storage.persist).
// 2) A card on Today, at most once in 30 days, offers a cloud copy (sign in) or a backup file.
// The Android app keeps its storage itself, so 1) does not run there; the card does (a new phone or a reinstall
// still loses everything). Keys outside bb-*: never in a backup file.
import { read, KEYS } from "./store.svelte";
const K = "cs-keep";
const DAY = 86_400_000;
const native = () => !!(window as any).ChefsheetApp;

/** Favourites, an order, own recipes, HACCP or stock records: something the cook would miss. */
export function hasWork() {
  const n = (k: string) => { const v = read<any>(k as any, null); return Array.isArray(v) ? v.length : v && typeof v === "object" ? Object.keys(v).length : 0; };
  const o = read<any>(KEYS.order, null);
  return n(KEYS.favs) >= 5 || (o?.lines?.length || 0) > 0 || n(KEYS.mine) > 0 || n(KEYS.haccp) > 0 || n(KEYS.stock) > 0 || n(KEYS.menus) > 0;
}

export async function keepStorage() {
  try {
    if (native() || !navigator.storage?.persist || !hasWork()) return;
    if (!(await navigator.storage.persisted())) await navigator.storage.persist();
  } catch {}
}

function last(): number { try { return +(localStorage.getItem(K) || 0); } catch { return 0; } }
/** The cook made a backup, or said "later": no card for 30 days. */
export function kept() { try { localStorage.setItem(K, String(Date.now())); } catch {} }

/** Show the "keep a copy" card: not signed in, real work saved, a week of use, 30 days since. */
export function askKeep(signed: boolean, firstDay: string) {
  if (signed || !hasWork()) return false;
  if (!firstDay || Date.now() - Date.parse(firstDay) < 7 * DAY) return false;
  return Date.now() - last() > 30 * DAY;
}
