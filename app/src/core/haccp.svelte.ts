// Food safety logs (HACCP): fridge and freezer temperatures, cooling of cooked food, deliveries.
// Off by default; turned on in Settings. Everything lives in bb-haccp on this device and goes into the full backup.
import { Persisted, KEYS } from "./store.svelte";
import { pdfDoc, pdfSafe, fmtD, fmtHM, fmtDay, madeWith } from "./files";
import { logSheet, INK, MUTED } from "./pdfTable";
import { t as tx, dloc } from "./i18n.svelte";
import { tempOk, coolState, recvOk, upTo, COOL1, deg, limitsText, type Kind, type Cool, type Recv } from "./temps";
export * from "./temps";

export interface Unit { id: string; name: string; kind: Kind }
export interface Temp { id: string; u: string; t: number; at: number; by: string; note?: string }
export interface Haccp { on: boolean; by: string; units: Unit[]; temps: Temp[]; cool: Cool[]; recv: Recv[] }

const blank = (): Haccp => ({ on: false, by: "", units: [{ id: "f1", name: "Fridge 1", kind: "fridge" }, { id: "z1", name: "Freezer 1", kind: "freezer" }], temps: [], cool: [], recv: [] });
export const H = new Persisted<Haccp>(KEYS.haccp, blank());
{ const b = blank(), v: any = H.v; if (!v || typeof v !== "object") H.set(b); else for (const k of Object.keys(b) as (keyof Haccp)[]) if (v[k] == null) v[k] = b[k]; }

const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const KEEP = 400 * 864e5; // older records are dropped
function prune() { const lim = Date.now() - KEEP; const v = H.v; v.temps = v.temps.filter((x) => x.at > lim); v.cool = v.cool.filter((x) => x.at > lim); v.recv = v.recv.filter((x) => x.at > lim); }
export function addTemp(u: string, t: number, note = "") { H.v.temps.unshift({ id: id(), u, t, at: Date.now(), by: H.v.by.trim(), ...(note ? { note } : {}) }); prune(); H.save(); }
export function startCool(food: string, t0: number) { const c: Cool = { id: id(), food, t0, at: Date.now(), by: H.v.by.trim() }; H.v.cool.unshift(c); prune(); H.save(); return c; }
export function checkCool(cid: string, t: number) {
  const c = H.v.cool.find((x) => x.id === cid); if (!c) return;
  if (c.t1 == null) { c.t1 = t; c.at1 = Date.now(); if (!upTo(t, COOL1.t)) c.done = true; } else { c.t2 = t; c.at2 = Date.now(); c.done = true; }
  H.save();
}
export function addRecv(r: Omit<Recv, "id" | "at" | "by" | "ok">) { const ok = recvOk(r.kind, r.t) && r.pack; H.v.recv.unshift({ ...r, id: id(), at: Date.now(), by: H.v.by.trim(), ok }); prune(); H.save(); return ok; }
export function removeRec(list: "temps" | "cool" | "recv", rid: string) { (H.v as any)[list] = (H.v as any)[list].filter((x: any) => x.id !== rid); H.save(); }
const dayKey = (t: number) => new Date(t).toDateString();
/** Units with no reading yet today. */
export function dueToday() { const today = dayKey(Date.now()); return H.v.units.filter((u) => !H.v.temps.some((x) => x.u === u.id && dayKey(x.at) === today)); }
export const unitOf = (uid: string) => H.v.units.find((u) => u.id === uid);

/* ---------- monthly PDF for an inspection ---------- */
export async function haccpPdf(year: number, month: number, kitchen = "") {
  const from = new Date(year, month, 1).getTime(), to = new Date(year, month + 1, 1).getTime();
  const of = <T extends { at: number }>(a: T[]) => a.filter((x) => x.at >= from && x.at < to).sort((a, b) => a.at - b.at);
  const temps = of(H.v.temps), cool = of(H.v.cool), recv = of(H.v.recv);
  if (!temps.length && !cool.length && !recv.length) return null;
  const doc = await pdfDoc(), s = logSheet(doc, pdfSafe);
  s.text(tx("Food safety log") + " - " + new Date(year, month, 1).toLocaleDateString(dloc(), { month: "long", year: "numeric" }), 17, INK, true, 0);
  s.text((kitchen ? kitchen + "   |   " : "") + limitsText(), 9, MUTED);
  if (temps.length) {
    s.table("Temperatures", [["Date", 2], ["Read at", 26], ["Unit", 44], ["Reading", 88], ["Checked by", 112], ["Note", 142]]);
    for (const x of temps) { const u = unitOf(x.u); s.row([fmtD(x.at), fmtHM(x.at), tx(u?.name || "Removed unit"), deg(x.t), x.by || "-", x.note || ""], !!u && !tempOk(u.kind, x.t)); }
  }
  if (cool.length) {
    s.table("Cooling", [["Date", 2], ["Food", 26], ["At start", 74], ["First check", 102], ["Final check", 130], ["By", 158]]);
    for (const c of cool) {
      const st = coolState(c), late = (t: number | undefined) => (t == null && st === "late" ? tx("not checked") : "-");
      s.row([fmtD(c.at), c.food, fmtHM(c.at) + ", " + deg(c.t0), c.t1 != null ? fmtHM(c.at1!) + ", " + deg(c.t1) : late(c.t1), c.t2 != null ? fmtHM(c.at2!) + ", " + deg(c.t2) : c.t1 != null ? late(c.t2) : "-", c.by || "-"], st === "fail" || st === "late");
    }
  }
  if (recv.length) {
    s.table("Deliveries", [["Date", 2], ["Supplier", 26], ["Product", 56], ["Reading", 90], ["Use by", 107], ["Packaging", 129], ["Result", 147], ["By", 166]]);
    for (const r of recv) s.row([fmtD(r.at), r.sup || "-", r.prod, r.t == null ? "-" : deg(r.t), r.useBy ? fmtDay(r.useBy) : "-", r.pack ? "OK" : tx("Damaged"), tx(r.ok ? "Accepted" : "Rejected"), r.by || "-"], !r.ok);
  }
  s.space(6); s.text(tx("Reviewed by (name, signature, date):") + " ______________________________________", 9);
  s.text(tx("Follow your own HACCP plan and local rules; these limits are common defaults."), 7.5, MUTED);
  madeWith(doc);
  return doc.output("arraybuffer") as ArrayBuffer;
}
