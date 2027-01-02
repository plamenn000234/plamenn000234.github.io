// The cook's working data: favourites, recent, the current order, prices, pinned tools.
import { Persisted, KEYS, read, write } from "./store.svelte";
import { D, byId, leadOf, namesOf, type Recipe } from "./catalog";
import { CURS, ALG } from "./constants";
import { roundQty, fmtQU, wholeP } from "./util";
import { curText } from "./dec";
import { lifeHit } from "./life";
import { ticked, toggle, type Ticks } from "./ticks";
import { fmtDay } from "./files";
import { t as tx, tf, pn, rn } from "./i18n.svelte";

export interface Line { id: string; pax: number | null | ""; mode: "buffet" | "plated"; gpg: number | null; pre: string | null; k: number }
export interface Order { name: string; date: string; pax: number; reserve: number; lines: Line[]; sid: string | null; /** ticked off in the prep plan and the shopping (ticks.ts) */ done?: Ticks }
export const blankOrder = (): Order => ({ name: "", date: "", pax: 50, reserve: 10, lines: [], sid: null });

export const favs = new Persisted<string[]>(KEYS.favs, []);
export const recent = new Persisted<string[]>(KEYS.recent, []);
export const ord = new Persisted<Order>(KEYS.order, blankOrder());
export const prices = new Persisted<Record<string, number>>(KEYS.prices, {});
/** Pack size per product name, in the product unit (kg, l or pcs): the order list rounds up to whole packs. */
export const packs = new Persisted<Record<string, number>>(KEYS.packs, {});
// first guess from the phone's region; the cook can change it in Settings
function curGuess() {
  try { const rg = (new Intl.Locale(navigator.language).maximize().region || "").toUpperCase();
    const m: Record<string, string> = { US: "USD", GB: "GBP", JP: "JPY", CN: "CNY", AU: "AUD", CA: "CAD", CH: "CHF", HK: "HKD", SG: "SGD" };
    return m[rg] || "EUR"; } catch { return "EUR"; }
}
export const cur = new Persisted<string>(KEYS.cur, curGuess());
export const toolFavs = new Persisted<string[]>(KEYS.toolfav, []);
/** Last headline result of each tool ("Cooked 740 g"), shown on its tile. */
class LastOut { m = new Persisted<Record<string, string>>(KEYS.toolout, {}); put(id: string, t: string) { if (this.m.v[id] !== t) this.m.v[id] = t; } get(id: string) { return this.m.v[id] || ""; } }
export const lastOut = new LastOut();
if (!ord.v || !Array.isArray(ord.v.lines)) ord.set(blankOrder());

export const curSym = () => (CURS.find((c) => c[0] === cur.v) || CURS[0])[1];
export const money = (v: number) => curText(v, curSym());

export function toggleFav(id: string) {
  favs.set(favs.v.includes(id) ? favs.v.filter((x) => x !== id) : [id, ...favs.v]);
  return favs.v.includes(id);
}
export function seen(id: string) { recent.set([id, ...recent.v.filter((x) => x !== id)].slice(0, 12)); }
export function toggleTool(id: string) {
  toolFavs.set(toolFavs.v.includes(id) ? toolFavs.v.filter((x) => x !== id) : [...toolFavs.v, id]);
  return toolFavs.v.includes(id);
}

/* ---------- cost ---------- */
/** A price or a pack size, saved under any name of the product. */
const named = (o: Record<string, unknown>, name: string) => { for (const n of namesOf(name)) { const v = o[n]; if (typeof v === "number" && v > 0) return v; } return null; };
export const priceNamed = (name: string) => named(prices.v, name), packNamed = (name: string) => named(packs.v, name);
/** Saves a price or a pack size under the leading name; null takes it away. */
export function setNamed(o: Record<string, number>, name: string, v: number | null) { const l = namesOf(name); for (const n of l) delete o[n]; if (v) o[l[0]] = v; }
export const priceOf = (pi: number) => priceNamed(D.products[pi][0]);
export function recipeCost(r: Recipe) {
  let sum = 0, n = 0;
  for (const [pi, g] of r.lines) { const pr = D.products[pi], pv = priceOf(pi); if (pv != null) { sum += (g * pr[3]) / pr[4] * pv; n++; } }
  return { sum, n, of: r.lines.length };
}

/* ---------- order ---------- */
/** Buffet course and grams a guest takes of one dish. The card's course tag decides; the name is read only for the cook's own cards. */
const BY_TAG: Record<number, [string, number]> = { 1: ["Cold", 50], 2: ["Cold", 50], 3: ["Soup", 100], 5: ["Garnish", 50], 8: ["Dessert", 60], 9: ["Bread", 50], 10: ["Drink", 200] };
export function course(r: Recipe): [string, number] {
  const tag = BY_TAG[r.tg?.[0]]; if (tag) return tag;
  const f = D.folders[r.f][0], s = (r.sub || "").toLowerCase(), n = r.name.toLowerCase();
  if (f === "Soups" || /soup/.test(s) || /\bsoup\b|chorba|broth|velout|shorba/.test(n)) return ["Soup", 100];
  if (/pasta|spaghetti|penne|tagliatelle|lasagne|risotto|gnocchi/.test(s + " " + n)) return ["Pasta", 50];
  if (f === "Salads" || f === "Starters" || /cold|salad|starter|mezze|antipast/.test(s)) return ["Cold", 50];
  if (f === "Sides" || /garnish|side/.test(s)) return ["Garnish", 50];
  return ["Main", 90];
}
/** Is a line of the prep plan ("d", "s", "i" keys) or of the shopping ("b") done, and how much is missing when the guests changed. */
export const orderTick = (k: string, q: number) => ticked(ord.v.done, k, q);
export function tickOrder(k: string, q: number) { ord.v.done = toggle(ord.v.done, k, q); ord.save(); }
/** Takes the ticks off: all of them, or those of the prep plan only (the shopping, "b", stays). */
export function clearTicks(prep = false) { ord.v.done = prep ? Object.fromEntries(Object.entries(ord.v.done || {}).filter(([k]) => k[0] === "b")) : undefined; ord.save(); }
export const inOrder = (id: string) => ord.v.lines.some((l) => l.id === id);
export function addLine(id: string) {
  const r = byId.get(id); if (!r) return false;
  if (inOrder(id)) { ord.v.lines = ord.v.lines.filter((l) => l.id !== id); ord.save(); return false; }
  const c = course(r), buf = !!r.pg && (r.pu === "g" || !r.pu);
  ord.v.lines.push({ id, pax: null, mode: buf ? "buffet" : "plated", gpg: buf ? c[1] : null, pre: buf ? c[0] : null, k: 1 });
  ord.save(); lifeHit("order"); return true;
}
export const linePax = (l: Line) => (l.pax === null || l.pax === "" || isNaN(l.pax as number) ? Number(ord.v.pax) || 0 : Number(l.pax));
export function portions(l: Line) {
  const r = byId.get(l.id); if (!r) return 0;
  let p = linePax(l);
  if (l.mode === "buffet") { p *= Number(l.k) || 1; if (l.gpg && r.pg) p *= Number(l.gpg) / r.pg; }
  return p * (1 + (Number(ord.v.reserve) || 0) / 100);
}
export interface Item { name: string; sec: number; unit: string; note: string; q: number; cost?: number; pk?: number; pz?: number }
export const compute = () => tally(ord.v.lines.map((l) => ({ r: byId.get(l.id)!, p: portions(l) })).filter((x) => x.r));
/** The shopping list for any dishes and portions: the current order, or My week. */
export function tally(dishes: { r: Recipe; p: number }[]) {
  const acc = new Map<number, Item>(), algs = new Set<number>();
  for (const { r, p } of dishes) {
    r.algs.forEach((a) => algs.add(a));
    for (const [pi, g] of r.lines) {
      const pr = D.products[pi], k = leadOf(pi), ld = D.products[k], q = (g * p * pr[3]) / pr[4];
      const e = acc.get(k) || { name: ld[0], sec: ld[1], unit: ld[2], note: ld[5], q: 0 }; e.q += q; acc.set(k, e);
    }
  }
  const secs: Item[][] = D.sections.map(() => []);
  for (const e of acc.values()) { const q = roundQty(e.q, e.unit); if (q > 0) secs[e.sec].push({ ...e, q }); }
  secs.forEach((s) => s.sort((a, b) => pn(a.name).localeCompare(pn(b.name))));
  const miss = dishes.filter((x) => !x.r.lines.length).map((x) => rn(x.r));
  const cost = { sum: 0, n: 0 };
  const buy = { sum: 0, n: 0 };
  for (const s of secs) for (const it of s) {
    const pz = packNamed(it.name); if (pz) { it.pz = pz; it.pk = Math.max(1, Math.ceil(it.q / pz - 1e-9)); }
    const pv = priceNamed(it.name);
    if (pv) { it.cost = it.q * pv; cost.sum += it.cost; cost.n++; if (it.pk) { buy.sum += it.pk * it.pz! * pv; buy.n++; } else buy.sum += it.cost; }
  }
  return { secs, algs: [...algs].sort((a, b) => a - b), count: secs.reduce((a, s) => a + s.length, 0), miss, cost, buy };
}
export interface Saved { id: string; kind?: string; name: string; date?: string; pax: number; reserve: number; lines: Line[]; updatedAt: number; deleted?: boolean; done?: Ticks }
export const savedOrders = () => read<Saved[]>(KEYS.saved, []).filter((x) => x && Array.isArray(x.lines) && !x.deleted);
export const savedMenus = () => read<Saved[]>(KEYS.menus, []).filter((x) => x && Array.isArray(x.lines) && !x.deleted);
export function saveOrder() {
  if (!ord.v.lines.length) return null;
  const o = ord.v, s = read<Saved[]>(KEYS.saved, []);
  if (!o.sid) o.sid = "l" + Date.now().toString(36);
  const rec: Saved = { kind: "order", id: o.sid, name: o.name || tx("Untitled order"), date: o.date || "", pax: Number(o.pax) || 0, reserve: Number(o.reserve) || 0,
    lines: o.lines.map((l) => ({ id: l.id, pax: l.pax, mode: l.mode, gpg: l.gpg, pre: l.pre || null, k: Number(l.k) || 1 })), updatedAt: Date.now(), ...(o.done ? { done: { ...o.done } } : {}) };
  const i = s.findIndex((x) => x.id === o.sid); if (i >= 0) s[i] = rec; else s.unshift(rec);
  write(KEYS.saved, s); ord.save(); return rec;
}
export function openSaved(id: string, menu = false) {
  const o = (menu ? savedMenus() : savedOrders()).find((x) => x.id === id); if (!o) return false;
  ord.set({ name: o.name || "", date: menu ? "" : o.date || "", pax: o.pax || (menu ? ord.v.pax : 0), reserve: o.reserve ?? 10,
    lines: (o.lines || []).filter((l) => byId.has(l.id)).map((l) => ({ ...l })), sid: menu ? null : id, ...(!menu && o.done ? { done: { ...o.done } } : {}) });
  return true;
}
/** "1.2 kg", "24 pcs" in the language of the app. */
export const qtyText = (q: number, u: string) => { const [n, w] = fmtQU(q, u); return n + " " + tx(w); };
export function orderText(c = compute()) {
  const o = ord.v;
  let t = `${tx("Order list").toUpperCase()}${o.name ? " · " + o.name : ""}\n${fmtDay(o.date) || tx("no date")} · ${o.pax} ${tx("guests · reserve")} ${o.reserve}%\n`;
  c.secs.forEach((s, i) => { if (!s.length) return; t += `\n${tx(D.sections[i]).toUpperCase()}\n`; s.forEach((it) => (t += `${pn(it.name)} — ${qtyText(it.q, it.unit)}${it.pk ? ` (${it.pk} × ${it.pz} ${tx(it.unit)})` : ""}\n`)); });
  t += `\n${tx("Dishes")}:\n` + o.lines.map((l) => { const r = byId.get(l.id); return r ? `- ${rn(r)} (${wholeP(portions(l))} ${tx("portions")})` : ""; }).join("\n");
  if (c.algs.length) t += `\n${tx("Allergens:")} ${c.algs.map((a) => a + " " + tx(ALG[a])).join(", ")}`;
  if (c.miss.length) t += `\n${tx("Not counted (no product data yet):")} ${c.miss.join(", ")}`;
  if (c.cost.n) t += `\n${tx("Food cost")}: ${money(c.cost.sum)}${c.cost.n < c.count ? ` (${tf("prices for {0} of {1}", c.cost.n, c.count)} ${tx("products")})` : ""}${c.buy.n ? ` · ${tx("buying whole packs")} ${money(c.buy.sum)}` : ""}`;
  return t;
}

/* ---------- menus and deleting (records are removed, so 2.x never sees a deleted one) ---------- */
export function saveMenu() {
  const o = ord.v; if (!o.lines.length) return null;
  const a = savedMenus(); const name = (o.name || "").trim() || "Menu " + (a.length + 1);
  const i = a.findIndex((x) => x.name.toLowerCase() === name.toLowerCase());
  const t: Saved = { id: i >= 0 ? a[i].id : "m" + Date.now().toString(36), name, pax: Number(o.pax) || 0, reserve: Number(o.reserve) || 0,
    lines: o.lines.map((l) => ({ id: l.id, pax: null, mode: l.mode, gpg: l.gpg, pre: l.pre || null, k: Number(l.k) || 1 })), updatedAt: Date.now() };
  if (i >= 0) a[i] = t; else a.unshift(t);
  write(KEYS.menus, a); return { name, updated: i >= 0 };
}
export function deleteSaved(id: string, menu = false) {
  const k = menu ? KEYS.menus : KEYS.saved;
  write(k, read<Saved[]>(k, []).filter((x) => x && x.id !== id));
  if (!menu && ord.v.sid === id) { ord.v.sid = null; ord.save(); }
}

/* ---------- suppliers (bb-sup: {list, map product → supplier id}) ---------- */
export interface Supplier { id: string; name: string; phone?: string }
export const sup = new Persisted<{ list: Supplier[]; map: Record<string, string> }>(KEYS.sup, { list: [], map: {} });
if (!sup.v || !Array.isArray(sup.v.list)) sup.set({ list: [], map: {} });
if (!sup.v.map) sup.v.map = {};
export const supOf = (name: string) => { const id = namesOf(name).map((n) => sup.v.map[n]).find(Boolean); return sup.v.list.find((x) => x.id === id) || null; };
export function setSup(name: string, id: string) { const l = namesOf(name); for (const n of l) delete sup.v.map[n]; if (id) sup.v.map[l[0]] = id; sup.save(); }
export interface SupGroup { s: Supplier | null; items: Item[] }
export function supGroups(c: ReturnType<typeof compute>): SupGroup[] {
  const g = new Map<string, SupGroup>(); sup.v.list.forEach((x) => g.set(x.id, { s: x, items: [] }));
  const none: SupGroup = { s: null, items: [] };
  c.secs.forEach((sec) => sec.forEach((it) => { const x = supOf(it.name); (x ? g.get(x.id)! : none).items.push(it); }));
  const out = [...g.values()].filter((x) => x.items.length); if (none.items.length) out.push(none);
  out.forEach((x) => x.items.sort((a, b) => pn(a.name).localeCompare(pn(b.name)))); return out;
}
export function supText(grp: SupGroup) {
  const o = ord.v; let t = `${grp.s ? tf("Order for {0}", grp.s.name) : tx("Order")}${o.name ? " · " + o.name : ""}\n${o.date ? tf("Delivery: {0}", fmtDay(o.date)) + "\n" : ""}\n`;
  grp.items.forEach((it) => (t += `${pn(it.name)} — ${qtyText(it.q, it.unit)}${it.pk ? ` (${it.pk} × ${it.pz} ${tx(it.unit)})` : ""}\n`)); return t + "\n" + tx("Thank you!");
}
export const supPhone = (p?: string) => String(p || "").replace(/[^\d]/g, "");
