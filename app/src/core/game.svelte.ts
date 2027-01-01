// Learning games, all on the device: XP and brigade ranks, badges, the weekly challenge, 60-second blitz,
// a streak freeze, the daily goal and team challenges by link. Stored in bb-learn under `game` (new field; 2.x ignores it).
import { tf } from "./i18n.svelte";
import { LP, dayKey, DAY, shuf, streakNow, passed, addMiss, SITE } from "./learnProgress.svelte";
import { LD, allQs, type Module } from "./learn";
import { read, KEYS } from "./store.svelte";

export interface WeekRes { s: number; n: number; at: number }
export interface TeamRes { name: string; s: number; n: number; at: number }
export interface Game {
  cards: number;                     // cards of the day answered
  best: number;                      // best streak
  freeze?: string;                   // ISO week the freeze was used in
  week: Record<string, WeekRes>;     // weekly challenge by ISO week
  blitz: number;                     // best blitz score
  goal: { d: string; n: number };    // learning actions today
  fixed: number;                     // mistakes answered right in review
  team: Record<string, TeamRes[]>;   // results cooks sent back to this chef, by week
  rk?: number;                       // the rank the cook has already been shown (the rank-up ceremony plays once per new rank)
  on?: boolean;                      // learning games shown (ranks, XP, streak, badges); unset = on only for someone who already has XP
}
export function G(): Game {
  const v = LP.v as any;
  if (!v.game) v.game = {};
  const g = v.game;
  g.cards ??= 0; g.best ??= Math.max(0, v.streak?.n || 0); g.week ??= {}; g.blitz ??= 0; g.goal ??= { d: "", n: 0 }; g.fixed ??= 0; g.team ??= {};
  return g as Game;
}

/* ---------- daily goal: 3 learning actions a day (a lesson, the card of the day, a test, the challenge or a blitz) ---------- */
export const GOAL = 3;
export function act(n = 1) { const g = G(), d = dayKey(); g.goal = g.goal.d === d ? { d, n: g.goal.n + n } : { d, n }; LP.save(); }
/** Ranks, XP, streaks and badges: for students and cooks who like them; a working cook sees lessons, tests and certificates. */
export const gamesOn = () => G().on ?? xp() > 0;
export function setGames(on: boolean) { G().on = on; LP.save(); }
export const goalToday = () => { const g = G(); return g.goal.d === dayKey() ? Math.min(GOAL, g.goal.n) : 0; };

/* ---------- ISO week, for the weekly challenge and the streak freeze ---------- */
export function isoWeek(t = Date.now()) {
  const d = new Date(t); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7));
  const y = d.getFullYear(), w1 = new Date(y, 0, 4); w1.setHours(12, 0, 0, 0);
  const w = 1 + Math.round(((d.getTime() - w1.getTime()) / DAY - 3 + ((w1.getDay() + 6) % 7)) / 7);
  return y + "-W" + String(w).padStart(2, "0");
}
/** Monday 00:00 of the next week, for "ends in …". */
export function weekEnds(t = Date.now()) { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + ((8 - d.getDay()) % 7 || 7)); return d.getTime(); }

/* ---------- streak with one freeze a week: a single missed day does not break it ---------- */
export function streakSafe() {
  const s = LP.v.streak; const n = streakNow(); if (n) return n;
  const g = G(), twoAgo = dayKey(Date.now() - 2 * DAY);
  return s.last === twoAgo && g.freeze !== isoWeek() ? s.n : 0;
}
export const freezeLeft = () => G().freeze !== isoWeek();
/** Called by answerDaily before it updates the streak: uses the freeze when yesterday was missed. */
export function beforeDaily() {
  const s = LP.v.streak, g = G(), today = dayKey(), y = dayKey(Date.now() - DAY), twoAgo = dayKey(Date.now() - 2 * DAY);
  if (s.last === twoAgo && g.freeze !== isoWeek()) { g.freeze = isoWeek(); s.last = y; } // bridge the missed day
  g.cards++; act();
  void today;
}
export function afterDaily() { const g = G(); g.best = Math.max(g.best, LP.v.streak.n); LP.save(); }

/* ---------- questions from every module test ---------- */
export type Q = { k: string; m: Module; q: string; o: string[]; a: number; why?: string };
export const allQ = (): Q[] => allQs().map(({ k, m, x }) => ({ k, m, q: x[0], o: x[1], a: x[2], why: x[3] }));
/** The same 10 questions for every cook this week. */
export function weekQs(week = isoWeek()): Q[] { const A = allQ(); return shuf(A.length, "week" + week).slice(0, 10).map((k) => A[k]); }
export function saveWeek(week: string, s: number, n: number) {
  const g = G(), prev = g.week[week];
  if (!prev || s > prev.s) g.week[week] = { s, n, at: Date.now() };
  act(); LP.save();
}
export function saveBlitz(score: number) { const g = G(); g.blitz = Math.max(g.blitz, score); act(); LP.save(); }
export function wrong(q: Q) { addMiss(q.k); }

/* ---------- XP and ranks ---------- */
export const RANKS: [name: string, short: string, xp: number][] = [
  ["Commis", "Commis", 0], ["Demi chef de partie", "Demi", 400], ["Chef de partie", "CDP", 1000], ["Sous-chef", "Sous", 2200], ["Head chef", "Head chef", 4000],
];
export function xp() {
  const v = LP.v, g = G();
  let x = Object.keys(v.done).length * 20;
  for (const r of Object.values(v.quiz)) { if (r.pass) x += 100; if (r.best === 100) x += 50; }
  for (const r of Object.values(v.exam || {})) if (r.pass) x += 300; // a passed level exam
  x += g.cards * 10 + g.best * 5 + g.fixed * 5 + Math.min(g.blitz, 40) * 5;
  for (const w of Object.values(g.week)) x += w.s * 10;
  const sq = read<any>(KEYS.season, {}).quiz || {}; for (const p of Object.values(sq)) if ((p as number) >= 80) x += 50;
  return x;
}
export function rank(x = xp()) {
  let i = 0; for (let k = 0; k < RANKS.length; k++) if (x >= RANKS[k][2]) i = k;
  const next = RANKS[i + 1]; const from = RANKS[i][2];
  return { i, name: RANKS[i][0], next: next ? next[0] : "", toNext: next ? next[2] - x : 0, pct: next ? (x - from) / (next[2] - from) : 1 };
}

/* ---------- badges ---------- */
export interface Badge { id: string; name: string; how: string; mark: string; got: () => boolean }
const nPass = () => Object.values(LP.v.quiz).filter((r) => r.pass).length;
const perfect = () => Object.values(LP.v.quiz).some((r) => r.best === 100);
const modFull = () => LD.mods.some((m) => m.L.length && m.L.every((l) => LP.v.done[l.id]));
const sq = (id: string) => ((read<any>(KEYS.season, {}).quiz || {})[id] || 0) >= 80;
export const BADGES: Badge[] = [
  { id: "first", name: "First lesson", how: "Finish a lesson", mark: "1", got: () => Object.keys(LP.v.done).length > 0 },
  { id: "module", name: "Module done", how: "Read every lesson of a module", mark: "M", got: modFull },
  { id: "test1", name: "First test", how: "Pass a module test", mark: "✓", got: () => nPass() >= 1 },
  { id: "perfect", name: "Perfect test", how: "Score 100 % in a test", mark: "★", got: perfect },
  { id: "test5", name: "5 tests", how: "Pass 5 module tests", mark: "5", got: () => nPass() >= 5 },
  { id: "test10", name: "10 tests", how: "Pass 10 module tests", mark: "10", got: () => nPass() >= 10 },
  { id: "course", name: "Course complete", how: "Pass every module test", mark: "All", got: () => LD.mods.length > 0 && LD.mods.every((m) => passed(m.id)) },
  { id: "s3", name: "3-day streak", how: "Card of the day 3 days running", mark: "3", got: () => G().best >= 3 },
  { id: "s7", name: "7-day streak", how: "A week without a gap", mark: "7", got: () => G().best >= 7 },
  { id: "s30", name: "30-day streak", how: "A month without a gap", mark: "30", got: () => G().best >= 30 },
  { id: "c10", name: "10 cards", how: "Answer 10 cards of the day", mark: "10", got: () => G().cards >= 10 },
  { id: "c50", name: "50 cards", how: "Answer 50 cards of the day", mark: "50", got: () => G().cards >= 50 },
  { id: "c100", name: "100 cards", how: "Answer 100 cards of the day", mark: "100", got: () => G().cards >= 100 },
  { id: "safety", name: "Food safety", how: "Pass the Food Safety & Allergens test", mark: "✚", got: () => passed("m3") },
  { id: "butcher", name: "Butcher", how: "Pass the Butchery test", mark: "B", got: () => passed("m15") },
  { id: "saucier", name: "Saucier", how: "Pass the Sauces test", mark: "S", got: () => passed("m6") },
  { id: "pastry", name: "Pastry", how: "Pass the Pastry test", mark: "P", got: () => passed("m11") },
  { id: "baker", name: "Baker", how: "Pass the Bread & Bakery test", mark: "B", got: () => passed("m17") },
  { id: "week", name: "Weekly challenge", how: "Finish a weekly challenge", mark: "W", got: () => Object.keys(G().week).length > 0 },
  { id: "week10", name: "Perfect week", how: "10 of 10 in a weekly challenge", mark: "W★", got: () => Object.values(G().week).some((w) => w.s === w.n && w.n > 0) },
  { id: "blitz10", name: "Quick hands", how: "10 right in a 60-second blitz", mark: "60", got: () => G().blitz >= 10 },
  { id: "blitz20", name: "Pass master", how: "20 right in a 60-second blitz", mark: "20", got: () => G().blitz >= 20 },
  { id: "fixed", name: "No repeat mistakes", how: "Answer 10 old mistakes right", mark: "↺", got: () => G().fixed >= 10 },
  { id: "nye26", name: "New Year's Eve 2026", how: "Pass the New Year's Eve pack test", mark: "✦", got: () => sq("new-year-2027") },
];
export const badgesGot = () => BADGES.filter((b) => b.got());

/* ---------- team challenge by link, no server: the chef shares the week, cooks send their result back ---------- */
export function teamLink(by: string, week = isoWeek()) {
  return `${tf("{0} invites you to this week's Toquebook challenge: 10 questions, the same for the whole team.", by)}\n${SITE}#challenge?by=${encodeURIComponent(by)}&w=${week}`;
}
/** A short check so a result link is not typed by hand. */
export function sig(s: string) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return (h % 1679616).toString(36).padStart(4, "0"); }
export function resultLink(name: string, week: string, s: number, n: number) {
  const base = `n=${encodeURIComponent(name)}&w=${week}&s=${s}&t=${n}`;
  return `${SITE}#challenge?${base}&c=${sig(name + week + s + n)}`;
}
/** Opened by the chef: stores a cook's result. Returns the name, or "" when the link is not valid. */
export function takeResult(q: URLSearchParams) {
  const name = (q.get("n") || "").trim().slice(0, 40), week = q.get("w") || "", s = +(q.get("s") || NaN), n = +(q.get("t") || NaN);
  if (!name || !/^\d{4}-W\d\d$/.test(week) || !(s >= 0 && n > 0 && s <= n) || q.get("c") !== sig(name + week + s + n)) return "";
  const g = G(); if (!g.team[week]) g.team[week] = []; const list = g.team[week]; // read back through the state proxy
  const i = list.findIndex((r) => r.name.toLowerCase() === name.toLowerCase());
  const r = { name, s, n, at: Date.now() };
  if (i < 0) list.push(r); else if (s > list[i].s) list[i] = r;
  LP.save(); return name;
}
