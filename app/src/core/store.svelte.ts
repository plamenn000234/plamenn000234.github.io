// One door to everything saved on the device.
// 2.x and 3.0 run on the same site and share these bb-* keys, so every change here must stay readable by 2.x:
// add fields, never rename or remove them.
import { join, joins } from "./merge";
export const KEYS = {
  theme: "bb-theme", favs: "bb-favs", recent: "bb-recent", order: "bb-order", saved: "bb-saved", menus: "bb-menus",
  mine: "bb-mine", prices: "bb-prices", cur: "bb-cur", sup: "bb-sup", learn: "bb-learn", toolfav: "bb-toolfav",
  schema: "bb-schema", tools: "bb-tools3", tour: "bb-tour3", notes: "bb-notes", news: "bb-news3", haccp: "bb-haccp", onboard: "bb-onboard", stock: "bb-stock", mix: "bb-mix", season: "bb-season", toolout: "bb-toolout", fuego: "bb-fuego", role: "bb-role", checks: "bb-checks",
  region: "bb-region", packs: "bb-packs", buy: "bb-buy", week: "bb-week", weeks: "bb-weeks", cooking: "bb-cooking", eat: "bb-eat", south: "bb-south", slist: "bb-slist", diary: "bb-diary", folders: "bb-folders",
} as const;
export type Key = (typeof KEYS)[keyof typeof KEYS];

/** A list or an object damaged into something else (an old copy, a broken sync) counts as not saved: the app must always start. */
export function read<T>(k: Key, d: T): T {
  try {
    const v = JSON.parse(localStorage.getItem(k) || "null"); if (v == null) return d;
    if (Array.isArray(d)) return Array.isArray(v) ? v.filter((x) => x != null) as T : d;
    return d && typeof d === "object" && (typeof v !== "object" || Array.isArray(v)) ? d : v;
  } catch { return d; }
}
export function write(k: Key, v: unknown) {
  try { localStorage.setItem(k, JSON.stringify(v)); touchKey(k); }
  catch { unsaved.add(k); tell("cs-save-failed"); return false; }
  if (unsaved.size) { unsaved.delete(k); again(); }
  return true;
}
/** The phone refused to save (storage full or blocked): the app shows a warning that stays until everything is saved. */
const unsaved = new Set<string>();
const tell = (name: string) => { try { dispatchEvent(new CustomEvent(name)); } catch {} };
/** There is room again: what is still only on the screen is saved now. */
function again() {
  const ks = [...unsaved]; unsaved.clear();
  for (const k of ks) live.get(k)?.put();
  if (!unsaved.size) tell("cs-save-ok");
}

/* ---------- change times per key, for sync between devices (kept outside bb-*, 2.x never sees them) ---------- */
const MT = "cs-mt";
let quiet = false, onWrite: (() => void) | null = null;
export function mtimes(): Record<string, number> { try { const v = JSON.parse(localStorage.getItem(MT) || "{}"); return v && typeof v === "object" && !Array.isArray(v) ? v : {}; } catch { return {}; } }
export function saveMt(m: Record<string, number>) { try { localStorage.setItem(MT, JSON.stringify(m)); } catch {} }
function touchKey(k: string) { if (quiet || k === KEYS.schema) return; const m = mtimes(); m[k] = Math.max(Date.now(), (m[k] || 0) + 1); saveMt(m); onWrite?.(); } // never earlier than before: with a slow clock a new change would lose to the old one
/** Called after every local change (the sync uses it to save a little later). */
export function setOnWrite(f: (() => void) | null) { onWrite = f; }
/** Data saved before change times existed counts as very old, so a newer copy from another device wins. */
export function initMt() { const m = mtimes(); let c = false; for (const k of Object.values(KEYS)) if (!(k in m) && localStorage.getItem(k) != null) { m[k] = 1; c = true; } if (c) saveMt(m); }
/** The app open twice (two tabs, or a tab and the installed app): what the other one saved is taken over here at once. Before, each
    wrote its own copy of the whole list and the last one to save wiped what the other had added. */
const live = new Map<string, { take(): void; put(): void }>();
try { addEventListener("storage", (e) => { if (e.key) live.get(e.key)?.take(); }); } catch { /* tests without a window */ }

/** For a saved part that is not a Persisted value: f reads it again after another tab or device has changed it. */
export const onOutside = (k: Key, f: () => void) => { live.set(k, { take: f, put() {} }); };

/** The change times the server had at the last meeting: a part with another time here was changed on this device since, one with another time there on another device. */
const BASE = "cs-mt-base";
export function setBase(m: Record<string, number> | undefined) { try { localStorage.setItem(BASE, JSON.stringify(m || {})); } catch {} }
function base(): Record<string, number> | null { try { const v = JSON.parse(localStorage.getItem(BASE) || "null"); return v && typeof v === "object" ? v : null; } catch { return null; } }
/** Is there a change the server has not seen? at = the last meeting, for an app from before its times were kept. */
export function changedHere(at: number): boolean { const m = mtimes(), b = base(); return Object.keys(m).some((k) => k !== KEYS.schema && (b ? m[k] !== (b[k] || 0) : m[k] > at)); }
/** Takes in another device's copy. The part that changed later wins; a list that changed on both sides since they last met is joined, so
    neither loses what was added (core/merge.ts). first = this device has never met the server: what both have is joined too.
    n = parts changed here, joined = parts the server does not have like this yet, stale = a screen must be loaded again to show them. */
export function mergeIn(o: any, first = false): { n: number; joined: number; stale: boolean } {
  const res = { n: 0, joined: 0, stale: false };
  if (!o || o.app !== "chefsheet" || typeof o.data !== "object") return res;
  const lm = mtimes(), rm: Record<string, number> = o.mt || {}, bm = base(), allowed = new Set<string>(Object.values(KEYS)), got: string[] = [];
  quiet = true;
  try {
    for (const [k, v] of Object.entries(o.data)) {
      const l = lm[k] || 0, r = rm[k] || 0; if (!allowed.has(k) || k === KEYS.schema || l === r) continue;
      const apart = joins(k) && l && r && (bm ? bm[k] !== l && bm[k] !== r : first);
      if (apart) {
        const mine = read<any>(k as Key, null), x = l > r ? join(k, v, mine) : join(k, mine, v);
        localStorage.setItem(k, JSON.stringify(x)); lm[k] = Math.max(l, r, Date.now()); res.joined++; got.push(k);
      } else if (r > l) { localStorage.setItem(k, JSON.stringify(v)); lm[k] = r; got.push(k); }
    }
  } finally { quiet = false; }
  saveMt(lm); setBase(rm); res.n = got.length;
  for (const k of got) { const s = live.get(k); if (s) s.take(); else res.stale = true; }
  return res;
}

/** A saved value that the UI can read reactively. Changes, also nested ones, are written back on their own. */
export class Persisted<T> {
  v = $state() as T;
  private last = "";
  constructor(public k: Key, d: T) {
    const first = JSON.stringify(d); live.set(k, { take: () => this.reload(JSON.parse(first ?? "null")), put: () => { write(k, JSON.parse(JSON.stringify(this.v))); } });
    this.v = read(k, d);
    this.last = JSON.stringify(this.v);
    $effect.root(() => { $effect(() => { const s = JSON.stringify(this.v); if (s !== this.last) { this.last = s; write(this.k, JSON.parse(s)); } }); });
  }
  set(v: T) { this.v = v; this.save(); }
  save() { this.last = JSON.stringify(this.v); write(this.k, JSON.parse(this.last)); }
  reload(d: T) { const v = read(this.k, d); this.last = JSON.stringify(v); this.v = v; }
}

/* ---------- schema versions and migrations ---------- */
export const SCHEMA = 1;
type Rec = { id?: string; updatedAt?: number; up?: number; deleted?: boolean };
const MIGRATIONS: Array<() => void> = [
  // 0 → 1: every list record gets an id and updatedAt, so it can sync with the server later.
  () => {
    const now = Date.now();
    for (const k of [KEYS.saved, KEYS.menus, KEYS.mine] as Key[]) {
      const a = read<Rec[]>(k, []);
      if (!Array.isArray(a)) continue;
      let changed = false;
      a.forEach((x, i) => {
        if (!x || typeof x !== "object") return;
        if (!x.id) { x.id = "x" + now.toString(36) + i; changed = true; }
        if (!x.updatedAt) { x.updatedAt = x.up || now; changed = true; }
      });
      if (changed) write(k, a);
    }
  },
];
export function migrate() {
  let v = read<number>(KEYS.schema, 0);
  if (typeof v !== "number" || v < 0) v = 0;
  for (; v < SCHEMA; v++) {
    try { MIGRATIONS[v](); } catch (e) { console.warn("migration", v, e); break; }
    write(KEYS.schema, v + 1);
  }
  return read<number>(KEYS.schema, 0);
}

/** Everything in one file, for the "Back up everything" button. */
export function backup() {
  const o: Record<string, unknown> = { app: "chefsheet", v: 3, at: new Date().toISOString(), data: {}, mt: mtimes() };
  for (const k of Object.values(KEYS)) { const raw = localStorage.getItem(k); if (raw != null) try { (o.data as any)[k] = JSON.parse(raw); } catch { /* one damaged value is left out, the rest is saved */ } }
  return o;
}
export function restore(o: any) {
  if (!o || o.app !== "chefsheet" || typeof o.data !== "object") throw new Error("Not a Toquebook backup");
  const allowed = new Set<string>(Object.values(KEYS));
  let n = 0;
  for (const [k, v] of Object.entries(o.data)) if (allowed.has(k)) { write(k as Key, v); n++; }
  return n;
}
