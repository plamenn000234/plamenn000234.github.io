// The week's shopping list for two phones, without an account: whoever has the link sees it, ticks it and adds to it.
// The phone that made the link sends the recipes' lines; both phones send only what changed (listdiff.ts), so ticks made without a connection
// or at the same moment are added up. The same link stays for the next weeks.
import { Persisted, KEYS } from "./store.svelte";
import { api, ApiError, track } from "./cloud.svelte";
import { byId } from "./catalog";
import { fmtQU } from "./util";
import { toast } from "./ui.svelte";
import { lang, t as tx } from "./i18n.svelte";
import { buyText, prodName } from "./home";
import { listDiff, listMerge, type ListState } from "./listdiff";
import { home, onWeek, weekShop, wk } from "./weekState.svelte";

export type Line = [key: string, sec: number, name: string, amount: string];
interface Answer { id: string; rev: number; same?: true; l: Line[]; own: string[]; done: string[]; w?: string }
/** A list somebody sent to this phone (bb-slist): the last one opened. `b` = what the server had when we last heard from it. */
export interface Guest extends ListState { id: string; rev: number; l: Line[]; b: ListState; at: number }
export const guest = new Persisted<Guest | null>(KEYS.slist, null);
if (guest.v && (!guest.v.id || !Array.isArray(guest.v.l) || !Array.isArray(guest.v.own) || !Array.isArray(guest.v.done) || !guest.v.b)) guest.v = null;

/** What the screens say about the link: ok, off = no connection, gone = closed by its owner or two months without a change. */
export const listNet = $state<{ s: "" | "ok" | "off" | "gone" }>({ s: "" });
export const listUrl = (id: string) => location.origin + location.pathname + "#list-" + id;

/** The lines of this week as the other phone shows them: names and amounts in the language and measures of this one. */
export function weekLines(): Line[] {
  const { hs, lib } = weekShop(), out: Line[] = [];
  hs.secs.forEach((x, i) => { for (const e of x) out.push(["h:" + e.k, i, prodName(e, lang.v), buyText(e, lang.v)]); });
  lib.secs.forEach((x, i) => { for (const e of x) out.push(["b:" + e.name, i, e.name, fmtQU(e.q, e.unit).join(" ")]); });
  return out;
}
const mine = (l: Line[]): ListState => { const own = wk.v.own || [], ks = new Set([...l.map((x) => x[0]), ...own.map((n) => "o:" + n)]); return { own: [...own], done: wk.v.done.filter((k) => ks.has(k)) }; };
const snap = (s: ListState): ListState => ({ own: [...s.own], done: [...s.done] });
/** The week can be counted: the library is loaded and so are the home recipes. Half a list must never replace a whole one. */
async function weekReady() { if (!wk.v.items.length) return true; if (!byId.size) return false; if (wk.v.items.some((x) => x.s) && !home.d) await home.load(); return true; }

/** Makes the link. Null when there is no connection. */
export async function shareWeek(): Promise<string | null> {
  if (wk.v.sh) return listUrl(wk.v.sh.id);
  if (!(await weekReady())) return null;
  const l = weekLines(), me = mine(l), r = await api<Answer>("POST", "/list", { l, ops: listDiff({ own: [], done: [] }, me) });
  wk.v.sh = { id: r.id, w: r.w || "", rev: r.rev, h: JSON.stringify(l), b: { own: r.own, done: r.done } }; wk.save(); listNet.s = "ok"; track("list:share");
  return listUrl(r.id);
}
export async function stopShare() {
  const sh = wk.v.sh; if (!sh) return true;
  try { await api("DELETE", "/list/" + sh.id + "?w=" + encodeURIComponent(sh.w)); } catch (e) { if (!(e instanceof ApiError && e.status === 404)) return false; }
  if (wk.v.sh?.id === sh.id) { delete wk.v.sh; wk.save(); } listNet.s = ""; return true;
}

async function owner() {
  const sh = wk.v.sh; if (!sh || !(await weekReady())) return;
  const l = weekLines(), h = JSON.stringify(l), cur = mine(l), ops = listDiff(sh.b, cur), moved = h !== sh.h;
  const r = ops.length || moved ? await api<Answer>("POST", "/list/" + sh.id, { ops, ...(moved ? { l, w: sh.w } : {}) }) : await api<Answer>("GET", "/list/" + sh.id + "?rev=" + sh.rev);
  if (r.same || wk.v.sh?.id !== sh.id) return;
  const now = weekLines(), s = listMerge(r, listDiff(cur, mine(now)), now.map((x) => x[0]));
  wk.v.own = s.own; wk.v.done = [...wk.v.done.filter((k) => !/^[hbo]:/.test(k)), ...s.done];
  wk.v.sh = { ...sh, rev: r.rev, h, b: { own: r.own, done: r.done } }; wk.save();
}
async function visitor() {
  const g = guest.v; if (!g) return;
  const cur = snap(g), ops = listDiff(g.b, cur);
  const r = ops.length ? await api<Answer>("POST", "/list/" + g.id, { ops }) : await api<Answer>("GET", "/list/" + g.id + "?rev=" + g.rev);
  if (r.same || guest.v?.id !== g.id) return;
  guest.set({ id: g.id, rev: r.rev, l: r.l, b: { own: r.own, done: r.done }, at: Date.now(), ...listMerge(r, listDiff(cur, snap(guest.v)), r.l.map((x) => x[0])) });
}

const run: Partial<Record<"week" | "guest", { again: boolean }>> = {};
/** One exchange with the server at a time; a tap made meanwhile starts another one after it. */
export async function syncList(who: "week" | "guest") {
  const r = run[who]; if (r) { r.again = true; return; }
  const me = (run[who] = { again: false });
  try { await (who === "week" ? owner() : visitor()); listNet.s = "ok"; }
  catch (e) {
    if (e instanceof ApiError && e.status === 404) {
      if (who === "week") { delete wk.v.sh; wk.save(); toast.show(tx("The shared list was closed. Your own list stays here.")); } else guest.set(null);
      listNet.s = "gone";
    } else if (e instanceof ApiError) listNet.s = "off"; else console.error(e);
  }
  delete run[who]; if (me.again && listNet.s !== "off") syncList(who);
}
let timer: ReturnType<typeof setTimeout> | undefined;
const soon = (who: "week" | "guest") => { clearTimeout(timer); timer = setTimeout(() => syncList(who), 350); };
onWeek(() => { if (wk.v.sh) soon("week"); });
/** A change on the list somebody sent. */
export function guestEdit(f: (g: Guest) => void) { const g = guest.v; if (!g) return; f(g); g.at = Date.now(); guest.save(); soon("guest"); }
/** Opens a list from its link. The one that was open before is kept when it is the same. */
export async function openList(id: string) {
  listNet.s = "";
  if (guest.v?.id !== id) {
    try { const r = await api<Answer>("GET", "/list/" + encodeURIComponent(id)); guest.set({ id, rev: r.rev, l: r.l, own: r.own, done: r.done, b: { own: [...r.own], done: [...r.done] }, at: Date.now() }); listNet.s = "ok"; track("list:open"); }
    catch (e) { listNet.s = e instanceof ApiError && e.status === 404 ? "gone" : "off"; }
  } else await syncList("guest");
}
/** While a shared list is on the screen: ask every few seconds, slower when nobody has touched it for a while. Returns the way to stop. */
export function watchList(who: "week" | "guest") {
  let t: ReturnType<typeof setTimeout>, on = true, last = Date.now();
  const ask = async () => { clearTimeout(t); if (!on) return; if (document.visibilityState === "visible" && (who === "guest" ? guest.v : wk.v.sh)) await syncList(who); if (on) t = setTimeout(ask, Date.now() - last < 18e4 ? 5e3 : 3e4); };
  const seen = () => { last = Date.now(); if (document.visibilityState === "visible") ask(); }, tap = () => { last = Date.now(); };
  document.addEventListener("visibilitychange", seen); addEventListener("online", seen); addEventListener("pointerdown", tap, { passive: true }); ask();
  return () => { on = false; clearTimeout(t); document.removeEventListener("visibilitychange", seen); removeEventListener("online", seen); removeEventListener("pointerdown", tap); };
}
