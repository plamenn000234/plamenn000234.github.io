// Teacher mode (global plan item 14): classes with a join code. The teacher assigns Learn modules with a due date;
// each student's app sends a small summary of its Learn progress (lessons done, test score per module), nothing else.
import { api, cloud } from "./cloud.svelte";
import { LD } from "./learn";
import { LP, modDone } from "./learnProgress.svelte";

export interface Assign { m: string; due: string }
export interface ClassRef { id: string; name: string; role: "teacher" | "student"; assign: Assign[] }
/** Per module: [lessons done, lessons, best test %, passed 0/1]. */
export type Prog = { mods: Record<string, [number, number, number, number]>; done: number; all: number };
const KEY = "cs-classes";
export const cachedClasses = (): ClassRef[] => { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; } };
export async function loadClasses(): Promise<ClassRef[]> {
  if (!cloud.signed) return [];
  const list: ClassRef[] = (await api("GET", "/classes")).list; try { localStorage.setItem(KEY, JSON.stringify(list)); } catch {} return list;
}
export function summary(): Prog {
  const mods: Prog["mods"] = {}; let done = 0, all = 0;
  for (const m of LD.mods) { const k = modDone(m), q = LP.v.quiz[m.id]; mods[m.id] = [k, m.L.length, q?.best || 0, q?.pass ? 1 : 0]; done += k; all += m.L.length; }
  return { mods, done, all };
}
let last = "";
/** Sends this student's summary to every class they are in; skips when nothing changed since the last send. */
export async function pushProgress(list = cachedClasses()) {
  if (!cloud.signed || !LD.ready) return;
  const mine = list.filter((c) => c.role === "student"); if (!mine.length) return;
  const prog = summary(), s = JSON.stringify(prog); if (s === last) return; last = s;
  await Promise.all(mine.map((c) => api("PUT", `/classes/${c.id}/progress`, { prog }).catch(() => (last = ""))));
}
