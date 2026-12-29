// The menu-idea screen's state: the brief (remembered on this device, cs-menuidea, outside bb-* so it is not synced)
// and the last idea, which survives opening a card and coming back.
import { R, D, byId } from "./catalog";
import { FORMATS, NO_NEED, suggest, swap, type Brief, type Pick, type Lib, type Slot } from "./menuIdea";

const K = "cs-menuidea";
interface Saved { brief: Brief; fmt: string; more: boolean }
const first = FORMATS[0];
const blank = (): Saved => ({ brief: { style: first.style, pax: 100, cui: -2, counts: { ...first.counts }, need: { ...NO_NEED } }, fmt: first.id, more: false });
function load(): Saved {
  try { const v = JSON.parse(localStorage.getItem(K) || "null"); if (v && v.brief && v.brief.counts && v.brief.need) return { ...blank(), ...v, brief: { ...blank().brief, ...v.brief, need: { ...NO_NEED, ...v.brief.need } } }; } catch {}
  return blank();
}
const s0 = load();
export const mi = $state({ brief: s0.brief, fmt: s0.fmt, more: s0.more, seed: 1, picks: null as { slot: Slot; id: string }[] | null, locked: [] as string[], notes: [] as string[] });
export function saveBrief() { try { localStorage.setItem(K, JSON.stringify({ brief: mi.brief, fmt: mi.fmt, more: mi.more })); } catch {} }

const lib = (): Lib => ({ R, folders: D.folders.map((f) => f[0]), prod: D.products.map((p) => p[0]) });
const brief = (): Brief => ({ ...mi.brief, fmt: mi.fmt });
export const prefer = () => FORMATS.find((f) => f.id === mi.fmt)?.prefer || [];
export function picks(): Pick[] { return (mi.picks || []).map((p) => ({ slot: p.slot, r: byId.get(p.id)! })).filter((p) => p.r); }
const put = (ps: Pick[]) => { mi.picks = ps.map((p) => ({ slot: p.slot, id: p.r.id })); };

export function useFormat(id: string) {
  const f = FORMATS.find((x) => x.id === id); if (!f) return;
  const was = FORMATS.find((x) => x.id === mi.fmt)?.cui;
  if (was != null && was === mi.brief.cui) mi.brief.cui = -2; // the cuisine came with the last format, not from the cook
  mi.fmt = id; mi.brief.style = f.style; mi.brief.counts = { ...f.counts };
  mi.brief.need = { ...mi.brief.need, halal: false, noPork: false, ...f.need };
  if (f.cui != null) mi.brief.cui = f.cui;
  mi.more = Object.keys(f.counts).some((k) => ["bowl", "bread", "drink"].includes(k));
  saveBrief();
}
/** A new idea; locked dishes stay. */
export function make() {
  mi.seed = (mi.seed * 7919 + 13) % 2147483647 || 1;
  const keep = picks().filter((p) => mi.locked.includes(p.r.id));
  const idea = suggest(brief(), lib(), mi.seed, keep, prefer());
  put(idea.picks); mi.notes = idea.notes; saveBrief();
  return idea.picks.length;
}
export function swapAt(i: number) {
  const ps = picks(); mi.seed = (mi.seed * 48271) % 2147483647 || 1;
  const n = swap(brief(), lib(), ps, i, mi.seed, prefer());
  if (!n) return false;
  ps[i] = n; put(ps); return true;
}
export function toggleLock(id: string) { mi.locked = mi.locked.includes(id) ? mi.locked.filter((x) => x !== id) : [...mi.locked, id]; }
export function clearIdea() { mi.picks = null; mi.locked = []; mi.notes = []; }
