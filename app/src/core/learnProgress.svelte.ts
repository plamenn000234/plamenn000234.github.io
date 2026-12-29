// Training progress in bb-learn (same shape as 2.x): lessons done, test results, mistakes to repeat,
// card of the day with a streak, and tasks a chef sends to a cook by link.
import { dloc, t as tx, tf } from "./i18n.svelte";
import { APP } from "./move";
import { Persisted, KEYS } from "./store.svelte";
import { LD, allQs, modQs, type Module, type Q, type Level, type Lesson } from "./learn";
import { R, type Recipe } from "./catalog";
import { fold } from "./util";
import { pdfDoc, pdfSafe } from "./files";
import { beforeDaily, afterDaily, act, G } from "./game.svelte";

export interface QuizRes { best: number; pass: boolean; at: number | null; last?: number }
export interface Task { by: string; due: string; at: number; sent?: number }
/** A level exam: best score, passed, when first passed, and the day of the last attempt (one a day). */
export interface ExamRes { best: number; pass: boolean; at: number | null; day: string; last?: number }
export interface LearnP {
  done: Record<string, number>; quiz: Record<string, QuizRes>; name: string; chef?: string;
  miss: Record<string, { due: number; n: number }>; streak: { last: string; n: number }; daily?: { d: string; a: number }; tasks: Record<string, Task>;
  exam?: Record<string, ExamRes>;
  /** station practice: criteria the cook ticked, and the chef's or teacher's sign-off */
  prac?: Record<string, { c: number[]; by?: string; at?: number; ph?: boolean }>;
  /** class exams by "<class id>:<exam id>": answers so far, when time runs out, then the score and the questions missed */
  cex?: Record<string, ClassExamRes>;
}
export interface ClassExamRes { a: Record<number, number>; end: number; s?: number; at?: number; w?: string[] }
export const LP = new Persisted<LearnP>(KEYS.learn, { done: {}, quiz: {}, name: "", miss: {}, streak: { last: "", n: 0 }, tasks: {} });
{ const v = LP.v; if (!v.done) v.done = {}; if (!v.quiz) v.quiz = {}; if (!v.miss) v.miss = {}; if (!v.streak) v.streak = { last: "", n: 0 }; if (!v.tasks) v.tasks = {}; if (v.name == null) v.name = ""; if (!v.exam) v.exam = {}; if (!v.prac) v.prac = {}; if (!v.cex) v.cex = {}; G(); }

export const DAY = 864e5;
export const dayKey = (t?: number) => { const d = new Date(t || Date.now()); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
/** The same answer order every time for a given seed, so the card of the day does not reshuffle. */
export function shuf(n: number, seed: string) {
  const a = [...Array(n).keys()]; let h = 0; for (const ch of String(seed)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  // the high bits of the generator: its low bits repeat in short cycles, which put right answers mostly in the same places
  h = (h ^ (h >>> 16)) >>> 0; h = Math.imul(h, 0x45d9f3b) >>> 0; h = (h ^ (h >>> 16)) >>> 0;
  for (let k = n - 1; k > 0; k--) { h = (Math.imul(h, 1103515245) + 12345) >>> 0; const r = Math.floor((h / 4294967296) * (k + 1)); [a[k], a[r]] = [a[r], a[k]]; }
  return a;
}
export const modDone = (m: Module) => m.L.filter((l) => LP.v.done[l.id]).length;
export const passed = (id: string) => !!LP.v.quiz[id]?.pass;

/* ---------- card of the day ---------- */
export function dailyPick() {
  const n = Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / DAY);
  const Q = allQs(), Ls = LD.mods.flatMap((m) => m.L.filter((l) => l.k).map((l) => [m, l] as const));
  return { q: Q[(n * 7919) % Q.length], f: Ls[(n * 104729) % Ls.length] };
}
export function streakNow() { const t = dayKey(), y = dayKey(Date.now() - DAY), s = LP.v.streak; return s.last === t || s.last === y ? s.n : 0; }
export function answerDaily(j: number) {
  const { q }: { q: Q } = dailyPick(), today = dayKey(), v = LP.v; if (v.daily && v.daily.d === today) return;
  v.daily = { d: today, a: j }; beforeDaily();
  v.streak = { last: today, n: (v.streak.last === dayKey(Date.now() - DAY) ? v.streak.n : 0) + 1 };
  if (j !== q.x[2]) addMiss(q.k); else delete v.miss[q.k];
  afterDaily();
}

/* ---------- mistakes come back after a day ---------- */
export function addMiss(k: string) { const e = LP.v.miss[k]; LP.v.miss[k] = { due: Date.now() + DAY, n: e ? e.n + 1 : 1 }; }
export const missDue = () => Object.entries(LP.v.miss).filter(([, v]) => v.due <= Date.now()).map(([k]) => k);

/* ---------- tests ---------- */
/** Score one test attempt: qs are the questions drawn for it, answers by position in qs. */
export function submitQuiz(m: Module, qs: Q[], answers: Record<number, number>) {
  const sc = Math.round(qs.filter((q, i) => answers[i] === q.x[2]).length / qs.length * 100);
  const prev = LP.v.quiz[m.id] || { best: 0, pass: false, at: null };
  LP.v.quiz[m.id] = { best: Math.max(prev.best, sc), pass: prev.pass || sc >= 80, at: sc >= 80 && !prev.pass ? Date.now() : prev.at || null, last: sc };
  qs.forEach((q, i) => { if (answers[i] !== q.x[2]) addMiss(q.k); else delete LP.v.miss[q.k]; });
  act(); return sc;
}

/* ---------- level exams: 40 questions from every module of the level, timed, one attempt a day ---------- */
export const EXAM_N = 40, EXAM_MIN = 40, EXAM_PASS = 80;
export const levelMods = (lv: Level) => lv.m.map((id) => LD.mods.find((x) => x.id === id)).filter((x): x is Module => !!x);
/** Questions for one attempt, dealt round the modules so each one is asked about. */
export function examDraw(lv: Level, n = EXAM_N) {
  const mix = <T,>(a: T[]) => { a = [...a]; for (let k = a.length - 1; k > 0; k--) { const r = Math.floor(Math.random() * (k + 1)); [a[k], a[r]] = [a[r], a[k]]; } return a; };
  const piles = mix(levelMods(lv)).map((m) => mix(modQs(m))), out: Q[] = [];
  for (let r = 0; out.length < n && piles.some((p) => p.length > r); r++) for (const p of piles) if (p[r] && out.length < n) out.push(p[r]);
  return mix(out);
}
export const examRes = (id: string) => LP.v.exam?.[id];
export const examToday = (id: string) => examRes(id)?.day === dayKey();
/** Mark the attempt as started: leaving the page does not give a second try today. */
export function examStart(id: string) {
  const v = LP.v, p = v.exam![id] || { best: 0, pass: false, at: null, day: "" };
  v.exam![id] = { ...p, day: dayKey(), last: 0 }; LP.save();
}
export function submitExam(id: string, qs: Q[], answers: Record<number, number>) {
  const sc = Math.round(qs.filter((q, i) => answers[i] === q.x[2]).length / qs.length * 100), pass = sc >= EXAM_PASS;
  const p = LP.v.exam![id] || { best: 0, pass: false, at: null, day: dayKey() };
  LP.v.exam![id] = { best: Math.max(p.best, sc), pass: p.pass || pass, at: pass && !p.pass ? Date.now() : p.at || null, day: p.day || dayKey(), last: sc };
  qs.forEach((q, i) => { if (answers[i] !== q.x[2]) addMiss(q.k); else delete LP.v.miss[q.k]; });
  act(); return sc;
}

/* ---------- class exams: the teacher picks modules, questions and minutes; one attempt.
   Every student gets the same questions (drawn from the exam id), so the teacher can see which ones the class gets wrong. */
const pick = <T,>(a: T[], seed: string) => shuf(a.length, seed).map((i) => a[i]);
export function classExamQs(mods: string[], n: number, seed: string): Q[] {
  const ms = mods.map((id) => LD.mods.find((x) => x.id === id)).filter((x): x is Module => !!x);
  const piles = pick(ms, seed).map((m) => pick(modQs(m), seed + m.id)), out: Q[] = [];
  for (let r = 0; out.length < n && piles.some((p) => p.length > r); r++) for (const p of piles) if (p[r] && out.length < n) out.push(p[r]);
  return pick(out, seed + ":o");
}
export const cexOf = (k: string): ClassExamRes | undefined => LP.v.cex?.[k];
export function cexStart(k: string, min: number) { if (LP.v.cex![k]) return; LP.v.cex![k] = { a: {}, end: Date.now() + min * 6e4 }; LP.save(); }
export function cexPick(k: string, i: number, j: number) { const e = LP.v.cex![k]; if (!e || e.at || Date.now() > e.end) return; e.a = { ...e.a, [i]: j }; LP.save(); }
export function cexSubmit(k: string, qs: Q[]) {
  const e = LP.v.cex![k]; if (!e || e.at) return;
  const w = qs.filter((q, i) => e.a[i] !== q.x[2]).map((q) => q.k);
  e.s = Math.round(((qs.length - w.length) / Math.max(1, qs.length)) * 100); e.at = Date.now(); e.w = w;
  qs.forEach((q, i) => { if (e.a[i] !== q.x[2]) addMiss(q.k); else delete LP.v.miss[q.k]; });
  act(); LP.save();
}

/* ---------- station practice: the chef or teacher checks the work and signs it off on the cook's phone ---------- */
/** Read only (safe while rendering); prac() creates the entry to change it. */
export const pracOf = (lid: string): { c: number[]; by?: string; at?: number; ph?: boolean } => LP.v.prac?.[lid] || { c: [] };
export const prac = (lid: string) => (LP.v.prac![lid] ||= { c: [] });
export const signed = (lid: string) => !!LP.v.prac?.[lid]?.by;
export function tickCrit(lid: string, i: number) {
  const p = prac(lid); if (p.by) return; p.c = p.c.includes(i) ? p.c.filter((x) => x !== i) : [...p.c, i].sort((a, b) => a - b); LP.save();
}
export function signOff(lid: string, by: string) { const p = prac(lid); p.by = by.trim().slice(0, 60); p.at = Date.now(); act(); LP.save(); }
export function unsign(lid: string) { const p = prac(lid); delete p.by; delete p.at; LP.save(); }
/** Signed skills in course order: lesson, who accepted it, when. */
export function skillList() {
  const out: { l: Lesson; m: Module; by: string; at: number; ph: boolean }[] = [];
  for (const m of LD.mods) for (const l of m.L) { const p = LP.v.prac?.[l.id]; if (p?.by) out.push({ l, m, by: p.by, at: p.at || 0, ph: !!p.ph }); }
  return out;
}

/* ---------- tasks from a chef: #l-<id>?by=Name&due=YYYY-MM-DD or #quiz-<id>?by=… ---------- */
export const SITE = APP;
const tParts = (k: string) => { const i = k.indexOf(":"); return [k.slice(0, i), k.slice(i + 1)]; };
export function taskTitle(k: string) {
  const [ty, id] = tParts(k);
  if (ty === "q") { const m = LD.mods.find((x) => x.id === id); return m ? `Test · Module ${m.n}: ${m.t}` : null; }
  const e = LD.byL.get(id); return e ? `Lesson · ${e.l.t}` : null;
}
export const taskDone = (k: string) => { const [ty, id] = tParts(k); return ty === "q" ? passed(id) : !!LP.v.done[id]; };
export const taskHref = (k: string) => { const [ty, id] = tParts(k); return ty === "q" ? "#quiz-" + id : "#l-" + id; };
export const dueTxt = (d: string) => d ? new Date(d + "T12:00:00").toLocaleDateString(dloc(), { day: "numeric", month: "short" }) : "";
/** Stores a task from the link and returns who sent it. */
export function takeTask(view: "lesson" | "quiz", id: string, q: URLSearchParams) {
  const by = (q.get("by") || "").trim().slice(0, 60), due = (q.get("due") || "").slice(0, 10); if (!by) return "";
  LP.v.tasks[(view === "quiz" ? "q:" : "l:") + id] = { by, due: /^\d{4}-\d\d-\d\d$/.test(due) ? due : "", at: Date.now() }; LP.save(); return by;
}
export function taskLink(k: string, by: string, days: number) {
  const due = days ? dayKey(Date.now() + days * DAY) : "", t = taskTitle(k) || "";
  const link = SITE + taskHref(k) + "?by=" + encodeURIComponent(by) + (due ? "&due=" + due : "");
  const q = k[0] === "q";
  return tf(q ? "{0} asks you to pass the test “{1}” in Toquebook." : "{0} asks you to read the lesson “{1}” in Toquebook.", by, t.replace(/^\w+ · /, "")) + (due ? " " + tf("Due: {0}.", dueTxt(due)) : "") + "\n" + (q ? tx("When you pass, tap “Send certificate” and send it back.") : tf("When you finish, tap “Tell {0}” and send it back.", by)) + "\n" + link;
}

/* ---------- recipes to practise after a lesson ---------- */
const LREC: Record<string, string> = { "pass-language": "plated", "knife-safety": "julienne", "mise-en-place": "salad", "allergy-orders": "gluten free", "service-flow": "canape", "culinary-systems": "roasted", "food-cost": "yield test", "kitchen-economics": "stew", "inventory": "stock", "quality": "sauce", "training-team": "omelette" };
export function lessonRecipes(l: { id: string; q?: string }) {
  const q = l.q || LREC[l.id]; if (!q) return { q: "", n: 0, top: [] as Recipe[] };
  const toks = fold(q).split(/[^\p{L}\p{N}%]+/u).filter((t) => t.length > 1); if (!toks.length) return { q, n: 0, top: [] as Recipe[] };
  const wm = (w: string, t: string) => w === t || w === t + "s" || w === t + "es" || (t.length >= 5 && w.startsWith(t));
  const T: Recipe[] = [], H: Recipe[] = [];
  for (const r of R) {
    if (r.mine) continue; const ws = r.tl.split(/[^\p{L}\p{N}]+/u);
    if (toks.every((t) => ws.some((w) => wm(w, t)))) T.push(r); else if (toks.every((t) => r.tl.includes(t) || r.hay.includes(t))) H.push(r);
  }
  T.sort((a, b) => a.t.length - b.t.length);
  const all = [...T, ...H], seen = new Set<string>(), top: Recipe[] = [];
  for (const r of all) { const k = fold(r.t).slice(0, 14); if (seen.has(k)) continue; seen.add(k); top.push(r); if (top.length >= 4) break; }
  return { q, n: all.length, top };
}

/* ---------- certificate ---------- */
import qrcode from "qrcode-generator";
import STAMP from "../assets/fuego-stamp.png?url";
import { registerCert, certUrl } from "./cloud.svelte";
export async function certPdf(id: string) {
  const lv = id.startsWith("lv:") ? LD.lv.find((x) => x.id === id.slice(3)) : null, ex = lv ? examRes(lv.id) : null;
  if (lv && !ex?.pass) return null;
  const all = id === "all", m = all || lv ? null : LD.mods.find((x) => x.id === id); if (!all && !lv && !m) return null;
  const v = LP.v, doc = await pdfDoc(true), W = 297, H = 210;
  doc.setFillColor(250, 250, 251); doc.rect(0, 0, W, H, "F"); doc.setDrawColor(217, 72, 15); doc.setLineWidth(1.4); doc.rect(10, 10, W - 20, H - 20); doc.setLineWidth(0.3); doc.rect(14, 14, W - 28, H - 28);
  doc.setTextColor(217, 72, 15); doc.setFont("helvetica", "bold"); doc.setFontSize(12); doc.text("T O Q U E B O O K   K I T C H E N   T R A I N I N G", W / 2, 38, { align: "center" });
  doc.setTextColor(20, 23, 27); doc.setFont("helvetica", "bold"); doc.setFontSize(32); doc.text(all ? "Certificate of Completion" : lv ? "Level Certificate" : "Certificate of Achievement", W / 2, 60, { align: "center" });
  doc.setFont("helvetica", "normal"); doc.setFontSize(12); doc.setTextColor(106, 114, 124); doc.text("This certifies that", W / 2, 78, { align: "center" });
  const nm = v.name || "—", wide = /[^\x00-\xFF]/.test(nm); // a Cyrillic or Vietnamese name needs the Unicode font
  doc.setFont(wide ? "helvetica" : "times", wide ? "bold" : "bolditalic"); doc.setFontSize(30); doc.setTextColor(20, 23, 27); doc.text(pdfSafe(nm), W / 2, 96, { align: "center" });
  doc.setDrawColor(200, 200, 200); doc.line(W / 2 - 70, 100, W / 2 + 70, 100);
  doc.setFont("helvetica", "normal"); doc.setFontSize(12); doc.setTextColor(106, 114, 124);
  doc.text(all ? "has completed all modules and passed every test of" : lv ? "has passed the timed level exam of the Toquebook course" : "has completed the module and passed the test", W / 2, 112, { align: "center" });
  doc.setFont("helvetica", "bold"); doc.setFontSize(19); doc.setTextColor(20, 23, 27);
  const ttl = all ? "Professional Kitchen Foundations" : lv ? lv.t : `Module ${m!.n}: ${m!.t}`; doc.text(doc.splitTextToSize(pdfSafe(ttl), 220), W / 2, 126, { align: "center" });
  const sc = all ? Math.round(LD.mods.reduce((a, x) => a + (v.quiz[x.id] ? v.quiz[x.id].best : 0), 0) / LD.mods.length) : lv ? ex!.best : v.quiz[m!.id]?.best || 0;
  const lm = lv ? levelMods(lv) : [], ln = all ? LD.mods.reduce((a, x) => a + x.L.length, 0) : lv ? lm.reduce((a, x) => a + x.L.length, 0) : m!.L.length;
  doc.setFont("helvetica", "normal"); doc.setFontSize(11); doc.setTextColor(106, 114, 124);
  doc.text(pdfSafe(all ? `${LD.mods.length} modules  |  ${ln} lessons  |  average test score ${sc}%` : lv ? `${lm.length} modules  |  ${ln} lessons  |  ${EXAM_N} questions in ${EXAM_MIN} minutes  |  score ${sc}%` : `${ln} lessons  |  test score ${sc}%  |  pass mark 80%`), W / 2, 142, { align: "center" });
  const dt = new Date(all ? Date.now() : lv ? ex!.at || Date.now() : v.quiz[m!.id]?.at || Date.now()).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  doc.setFontSize(10); doc.text("Date", 70, 172, { align: "center" }); doc.text("Certificate no.", W - 70, 172, { align: "center" });
  doc.setTextColor(20, 23, 27); doc.setFont("helvetica", "bold"); doc.setFontSize(12); doc.text(dt, 70, 165, { align: "center" });
  // Signed in: the certificate is registered on the server and carries a QR anyone can check.
  const vid = await registerCert({ name: v.name || "", title: ttl, score: sc, date: dt });
  const no = vid ? vid.toUpperCase() : "CS-" + (all ? "ALL" : lv ? "LV" + lv.id.toUpperCase() : m!.id.toUpperCase()) + "-" + (Math.abs([...(v.name || "x") + dt].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7)) % 1e6).toString().padStart(6, "0");
  if (vid) {
    const q = qrcode(0, "M"); q.addData(certUrl(vid)); q.make(); const n = q.getModuleCount(), size = 26, cell = size / n, qx = W - 14 - 6 - size, qy = 22;
    doc.setFillColor(255, 255, 255); doc.rect(qx - 2, qy - 2, size + 4, size + 4, "F"); doc.setFillColor(20, 23, 27);
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) doc.rect(qx + c * cell, qy + r * cell, cell + 0.02, cell + 0.02, "F");
    doc.setFont("helvetica", "normal"); doc.setFontSize(7); doc.setTextColor(106, 114, 124); doc.text("Scan to check", qx + size / 2, qy + size + 5, { align: "center" });
  }
  doc.text(no, W - 70, 165, { align: "center" }); doc.setDrawColor(200, 200, 200); doc.line(40, 168, 100, 168); doc.line(W - 100, 168, W - 40, 168);
  // Fuego's stamp in the corner, the kitchen flame of the app (skipped if the picture can't load)
  try { const b = new Uint8Array(await (await fetch(STAMP)).arrayBuffer()); doc.addImage(b, "PNG", 24, 20, 20.25, 30); } catch {}
  // what the certificate is and is not: a training record from the app, not a formal qualification
  doc.setFont("helvetica", "normal"); doc.setFontSize(7.5); doc.setTextColor(106, 114, 124);
  doc.text("Toquebook kitchen training record. Not a formal or accredited qualification.", W / 2, 190, { align: "center" }); doc.setFont("helvetica", "bold");
  doc.setFillColor(217, 72, 15); doc.circle(W / 2, 166, 11, "F"); doc.setTextColor(255, 255, 255); doc.setFontSize(9); doc.text(all ? "COURSE" : lv ? "LEVEL " + lv.id.replace(/\D/g, "") : "PASSED", W / 2, 167.2, { align: "center" });
  return doc.output("arraybuffer") as ArrayBuffer;
}

/* ---------- skills passport: levels, tests, signed skills and photos of work, for a trial shift or a CV ---------- */
import { photoGet } from "./photos";
export async function passportPdf() {
  const v = LP.v, doc = await pdfDoc(), W = 210, H = 297, X = 18, R = W - 18; let y = 0;
  const fd = (t: number) => new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  const foot = () => { doc.setFont("helvetica", "normal"); doc.setFontSize(7.5); doc.setTextColor(106, 114, 124); doc.text("Toquebook kitchen training record. Skills are signed on the cook's device by the named chef or teacher. Not a formal or accredited qualification.", W / 2, H - 10, { align: "center" }); };
  const page = (need: number) => { if (y + need > H - 18) { foot(); doc.addPage(); y = 20; } };
  const head = (t: string) => { page(16); doc.setFont("helvetica", "bold"); doc.setFontSize(13); doc.setTextColor(20, 23, 27); doc.text(t, X, y); doc.setDrawColor(217, 72, 15); doc.setLineWidth(0.6); doc.line(X, y + 2, X + 14, y + 2); y += 9; };
  const row = (a: string, b: string, c = "") => {
    doc.setFont("helvetica", "normal"); doc.setFontSize(10); const la = doc.splitTextToSize(pdfSafe(a), 104); page(la.length * 4.6 + 3);
    doc.setTextColor(20, 23, 27); doc.text(la, X, y); doc.setTextColor(74, 82, 91); doc.text(pdfSafe(b), 126, y); if (c) doc.text(pdfSafe(c), R, y, { align: "right" });
    y += la.length * 4.6 + 1.6; doc.setDrawColor(230, 232, 235); doc.setLineWidth(0.2); doc.line(X, y - 0.6, R, y - 0.6); y += 2.4;
  };
  doc.setFillColor(20, 23, 27); doc.rect(0, 0, W, 44, "F");
  doc.setTextColor(255, 154, 92); doc.setFont("helvetica", "bold"); doc.setFontSize(9); doc.text("T O Q U E B O O K   ·   S K I L L S   P A S S P O R T", X, 16);
  doc.setTextColor(255, 255, 255); doc.setFontSize(24); doc.text(pdfSafe(v.name || "Your name"), X, 30);
  doc.setFont("helvetica", "normal"); doc.setFontSize(9.5); doc.setTextColor(200, 205, 211); doc.text("Made " + fd(Date.now()) + "  ·  app.toquebook.app", X, 38);
  y = 58;
  const sk = skillList(), ex = LD.lv.filter((l) => l.t), qs = LD.mods.filter((m) => v.quiz[m.id]?.pass);
  doc.setFont("helvetica", "normal"); doc.setFontSize(10.5); doc.setTextColor(74, 82, 91);
  doc.text(pdfSafe(`${sk.length} skills signed by a chef or teacher  ·  ${qs.length} of ${LD.mods.length} module tests passed  ·  ${ex.filter((l) => examRes(l.id)?.pass).length} of ${ex.length} level exams passed`), X, y); y += 12;
  head("Levels");
  for (const lv of ex) { const ms = levelMods(lv), r = examRes(lv.id); row(lv.t, `${ms.filter((m) => passed(m.id)).length} of ${ms.length} tests`, r?.pass ? `exam ${r.best}% · ${fd(r.at || Date.now())}` : "exam not passed yet"); }
  y += 4; head("Signed skills");
  if (!sk.length) row("No skills signed yet. Each lesson has a station practice task that a chef or teacher signs off.", "");
  for (const s of sk) row(`${s.l.pr?.t || s.l.t}  (${s.l.t}, module ${s.m.n})`, "Accepted by " + s.by, fd(s.at));
  y += 4; head("Module tests passed");
  if (!qs.length) row("No module tests passed yet.", "");
  for (const m of qs) { const q = v.quiz[m.id]; row(`Module ${m.n}: ${m.t}`, `best ${q.best}%`, q.at ? fd(q.at) : ""); }
  const ph: [string, string][] = [];
  for (const s of sk) if (s.ph && ph.length < 12) { const u = await photoGet("pr:" + s.l.id); if (u) ph.push([s.l.t, u]); }
  if (ph.length) {
    y += 4; head("Photos of my work"); const cw = (R - X - 8) / 3, chh = cw * 0.75;
    ph.forEach(([t, u], i) => {
      if (i % 3 === 0) page(chh + 10); const cx = X + (i % 3) * (cw + 4);
      try { const p = doc.getImageProperties(u), s = Math.min(cw / p.width, chh / p.height); doc.addImage(u, "JPEG", cx + (cw - p.width * s) / 2, y, p.width * s, p.height * s); } catch {}
      doc.setFont("helvetica", "normal"); doc.setFontSize(8); doc.setTextColor(74, 82, 91); doc.text(doc.splitTextToSize(pdfSafe(t), cw)[0], cx, y + chh + 4);
      if (i % 3 === 2 || i === ph.length - 1) y += chh + 9;
    });
  }
  foot();
  return doc.output("arraybuffer") as ArrayBuffer;
}
