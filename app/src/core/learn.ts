// learn.json: modules, lessons, tables (several tools read their numbers from lesson tables) and the glossary.
// The lesson text (key points, common mistakes, In depth) is in lessons/<module id>.json, loaded when a lesson opens
// (tools/learn_io.py writes both).
import { getData } from "./data";
export interface Table { c: string; h: string[]; r: string[][] }
/** A test question: text, answers, index of the right answer. */
/** question, answers, the right one, and one sentence on why it is right (shown after the answer). */
export type QItem = [string, string[], number, string?];
/** lq: the short check after the lesson; these questions also join the module test bank. */
/** pr: station practice: a task, the criteria the chef checks, and hand-picked tech cards (ids) to practise on. */
export interface Practice { t: string; c: string[]; r: string[] }
/** d: the "In depth" layer of a key lesson: why it works, steps, a worked example with numbers, control points. */
export interface Depth { w: string; s: string[]; e: string; c: string[] }
export interface Lesson { id: string; t: string; k: string; p?: string[]; tb: Table[]; x?: string[]; q?: string; tool?: string; lq?: QItem[]; pr?: Practice; d?: Depth }
export interface Module { id: string; n: number; t: string; ic: string; free?: boolean; L: Lesson[]; quiz: QItem[] }
/** A course level: its modules in learning order (learn.json "lv"; tools/learn_path.py keeps the module numbers in step). */
export interface Level { id: string; t: string; k: string; m: string[] }
/** Syllabus map: a programme and its units as [code, title, module ids, 1 covered / 0 partly, what is missing]. */
export interface Syl { id: string; t: string; s: string; u: [string, string, string[], number, string][] }
export const LD = { ready: false, mods: [] as Module[], lv: [] as Level[], syl: [] as Syl[], gloss: [] as [string, string[][]][], byL: new Map<string, { m: Module; l: Lesson; li: number }>() };
let p: Promise<typeof LD> | null = null;
export function loadLearn() {
  if (!p) p = getData("learn.json").then((r) => { if (!r.ok) throw new Error("learn " + r.status); return r.json(); }).then((j) => {
    LD.mods = j.mods; LD.gloss = j.gloss; LD.syl = j.syl || []; LD.lv = j.lv || [{ id: "all", t: "", k: "", m: j.mods.map((m: Module) => m.id) }]; for (const m of LD.mods) m.L.forEach((l, li) => LD.byL.set(l.id, { m, l, li })); LD.ready = true; return LD;
  }).catch((e) => { p = null; throw e; });
  return p;
}
const bodies = new Map<string, Promise<void>>();
/** Modules whose lesson text is in. */
export const bodyIn = new Set<string>();
/** The text of every lesson of a module: fetched once, then kept on the lesson objects. */
export function loadBody(mid: string): Promise<void> {
  let b = bodies.get(mid);
  if (!b) {
    const get = (fresh: boolean) => getData("lessons/" + mid + ".json", fresh).then((r) => { if (!r.ok) throw new Error("lessons " + r.status); return r.json() as Promise<Record<string, Partial<Lesson>>>; });
    b = loadLearn().then(() => get(false)).then((j) => {
      const m = LD.mods.find((v) => v.id === mid); if (!m) return;
      // the offline copy can be older than learn.json (a lesson added since): then ask the network once
      return (m.L.some((l) => !j[l.id]) ? get(true).catch(() => j) : Promise.resolve(j)).then((j) => { for (const l of m.L) Object.assign(l, j[l.id] || {}); });
    }).then(() => { bodyIn.add(mid); }).catch((e) => { bodies.delete(mid); throw e; });
    bodies.set(mid, b);
  }
  return b;
}
/** The text of a lesson (by its id). */
export const loadLesson = (lid: string) => loadLearn().then(() => { const e = LD.byL.get(lid); return e ? loadBody(e.m.id) : undefined; });
export const rowsOf = (lessonId: string, ti: number) => { const e = LD.byL.get(lessonId); return e && e.l.tb[ti] ? e.l.tb[ti].r : []; };
/** One question of the bank. Keys stay stable: "m4:2" is module m4 test question 2, "l:brines:1" is lesson question 1. */
export interface Q { k: string; m: Module; l?: Lesson; x: QItem }
/** Every question of a module: its own test questions, then each lesson's check questions. */
export const modQs = (m: Module): Q[] => [
  ...m.quiz.map((x, i) => ({ k: m.id + ":" + i, m, x })),
  ...m.L.flatMap((l) => (l.lq || []).map((x, j) => ({ k: "l:" + l.id + ":" + j, m, l, x }))),
];
export const allQs = (): Q[] => LD.mods.flatMap(modQs);
/** A question by its key, or null when the course changed and it is gone. */
export function qOf(k: string): Q | null {
  const p = k.split(":");
  if (p[0] === "l") { const e = LD.byL.get(p[1]); const x = e?.l.lq?.[+p[2]]; return e && x ? { k, m: e.m, l: e.l, x } : null; }
  const m = LD.mods.find((v) => v.id === p[0]); const x = m?.quiz[+p[1]]; return m && x ? { k, m, x } : null;
}
/** Questions in one module test: the whole bank when it is small, otherwise this many drawn at random. */
export const TEST_N = 15;
/** The level a module belongs to. */
export const levelOf = (mid: string) => LD.lv.find((v) => v.m.includes(mid));
