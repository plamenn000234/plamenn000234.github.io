// Teacher mode (global plan item 14, extended 12.12.2026): classes with a join code. The teacher gives modules,
// single lessons, station practice and timed class exams, each with an optional due date. Each student's app sends
// a small summary of its Learn progress (lessons done, test scores, what was given and done, exam scores and the
// questions missed), nothing else. A second teacher joins with a teacher code; a student can join with the code and
// a name only, without Google.
import { api, cloud } from "./cloud.svelte";
import { LD } from "./learn";
import { LP, modDone } from "./learnProgress.svelte";

/** m: a module "m4", a lesson "l:<id>", a station practice "p:<id>" or a class exam "x:<id>" (with t, mods, n, min). */
export interface Assign { m: string; due: string; t?: string; mods?: string[]; n?: number; min?: number }
export interface ClassRef { id: string; name: string; role: "teacher" | "student"; assign: Assign[] }
/** Per module: [lessons done, lessons, best test %, passed 0/1]. a: given lessons (1 = read) and practice (who signed it, or 0).
 *  x: class exam results. w: questions in this class's modules the student still gets wrong (Repeat mistakes). */
export type Prog = { mods: Record<string, [number, number, number, number]>; done: number; all: number;
  a?: Record<string, number | string>; x?: Record<string, { s: number; at: number; w: string[] }>; w?: string[] };
export const kind = (a: Assign) => (a.m.startsWith("l:") ? "l" : a.m.startsWith("p:") ? "p" : a.m.startsWith("x:") ? "x" : "m");
const KEY = "cs-classes";
export const cachedClasses = (): ClassRef[] => { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; } };
export async function loadClasses(): Promise<ClassRef[]> {
  if (!cloud.signed) return [];
  const list: ClassRef[] = (await api("GET", "/classes")).list; try { localStorage.setItem(KEY, JSON.stringify(list)); } catch {} return list;
}
/** The modules a class works on: given modules, the modules of given lessons and practice, and exam modules. */
export function classMods(assign: Assign[]) {
  const s = new Set<string>();
  for (const a of assign) { const k = kind(a); if (k === "m") s.add(a.m); else if (k === "x") (a.mods || []).forEach((m) => s.add(m)); else { const e = LD.byL.get(a.m.slice(2)); if (e) s.add(e.m.id); } }
  return s;
}
export function summary(cid = "", assign: Assign[] = []): Prog {
  const mods: Prog["mods"] = {}; let done = 0, all = 0;
  for (const m of LD.mods) { const k = modDone(m), q = LP.v.quiz[m.id]; mods[m.id] = [k, m.L.length, q?.best || 0, q?.pass ? 1 : 0]; done += k; all += m.L.length; }
  const a: NonNullable<Prog["a"]> = {}, x: NonNullable<Prog["x"]> = {};
  for (const g of assign) {
    const k = kind(g), id = g.m.slice(2);
    if (k === "l") a[g.m] = LP.v.done[id] ? 1 : 0;
    else if (k === "p") a[g.m] = LP.v.prac?.[id]?.by || 0;
    else if (k === "x") { const r = LP.v.cex?.[cid + ":" + id]; if (r?.at) x[id] = { s: r.s || 0, at: r.at, w: (r.w || []).slice(0, 60) }; }
  }
  const ms = classMods(assign), mid = (q: string) => (q.startsWith("l:") ? LD.byL.get(q.split(":")[1])?.m.id : q.split(":")[0]);
  const w = Object.entries(LP.v.miss).filter(([q]) => ms.has(mid(q) || "")).sort((p, q) => q[1].n - p[1].n).slice(0, 40).map(([q]) => q);
  return { mods, done, all, a, x, w };
}
const last: Record<string, string> = {};
/** Sends this student's summary to every class they are in; skips a class when nothing changed since the last send. */
export async function pushProgress(list = cachedClasses()) {
  if (!cloud.signed || !LD.ready) return;
  const mine = list.filter((c) => c.role === "student"); if (!mine.length) return;
  await Promise.all(mine.map((c) => {
    const prog = summary(c.id, c.assign), s = JSON.stringify(prog); if (last[c.id] === s) return null; last[c.id] = s;
    return api("PUT", `/classes/${c.id}/progress`, { prog }).catch(() => delete last[c.id]);
  }));
}
/** A student joins with the class code and a name, without Google: the server makes a small account that holds only the name. */
export async function joinAsGuest(code: string, name: string) {
  const j = await api<{ token: string; user: { id: string; email: string; name: string }; class: ClassRef }>("POST", "/classes/join-guest", { code, name });
  cloud.a = { ...cloud.a, token: j.token, user: j.user, auto: false }; cloud.save(); return j.class;
}
export const isGuest = () => cloud.signed && !cloud.a.user?.email;
