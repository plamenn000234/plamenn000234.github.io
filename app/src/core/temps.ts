// The rules of the food safety log: limits of the region, °C or °F as the kitchen reads its probe. Pure, unit-tested; the log itself is in haccp.svelte.ts.
import { region, rules, toF } from "./region";
import { dec } from "./dec";
import { t as tx, tf } from "./i18n.svelte";

export type Kind = "fridge" | "freezer" | "hot";
export interface Cool { id: string; food: string; t0: number; at: number; t1?: number; at1?: number; t2?: number; at2?: number; by: string; done?: boolean }
export interface Recv { id: string; at: number; sup: string; prod: string; kind: "chilled" | "frozen" | "ambient"; t: number | null; useBy: string; pack: boolean; ok: boolean; by: string; note?: string }

// The log keeps °C. A kitchen in the US reads its probe in °F: it types °F, sees °F and is judged by the whole °F of the Food Code (41, 70, 135).
const inF = () => region() === "us";
const f10 = (c: number) => Math.round((c * 18 + 320)) / 10;
export const tUnit = () => (inF() ? "°F" : "°C");
/** What was typed, in °C. */
export const typed = (x: number) => (inF() ? Math.round(((x - 32) / 1.8) * 100) / 100 : x);
/** A reading as this kitchen reads it: "3.5 °C", "38 °F". */
export const deg = (c: number) => dec(String(inF() ? f10(c) : Math.round(c * 10) / 10)) + "\u00a0" + tUnit();
/** A limit: "5 °C", "41 °F". */
export const lim = (c: number) => (inF() ? toF(c) + " °F" : c + " °C");
export const upTo = (t: number, c: number) => (inF() ? f10(t) <= toF(c) : t <= c), atLeast = (t: number, c: number) => (inF() ? f10(t) >= toF(c) : t >= c);

export const KINDS: [Kind, string][] = [["fridge", "Fridge"], ["freezer", "Freezer"], ["hot", "Hot holding"]];
export const kindLimit = (k: Kind) => (k === "fridge" ? tf("{0} or colder", lim(rules().fridge)) : k === "freezer" ? tf("{0} or colder", lim(-18)) : tf("{0} or hotter", lim(rules().hot)));
/** true = within the limit. */
export function tempOk(kind: Kind, t: number) { return kind === "fridge" ? upTo(t, 5) && t >= (inF() ? -1.2 : -1) : kind === "freezer" ? upTo(t, -18) : atLeast(t, rules().hot); }
// Cooling by region (core/region.ts). EU/UK (Toquebook rule, 04.12.2026): from 60 °C to below 10 °C within 90 minutes, then to 5 °C or colder within 6 hours from the start.
// US (FDA Food Code): 57 → 21 °C within 2 h, then 5 °C within 6 h in total.
export const COOL1 = { get t() { return rules().cool1.t; }, get h() { return rules().cool1.h; } }, COOL2 = { get t() { return rules().cool2.t; }, get h() { return rules().cool2.h; } };
export function coolState(c: Cool): "run" | "ok" | "late" | "fail" {
  const h1 = c.at1 ? (c.at1 - c.at) / 36e5 : null, h2 = c.at2 ? (c.at2 - c.at) / 36e5 : null;
  if (c.t1 != null && (!upTo(c.t1, COOL1.t) || (h1 ?? 0) > COOL1.h)) return "fail";
  if (c.t2 != null && (!upTo(c.t2, COOL2.t) || (h2 ?? 0) > COOL2.h)) return "fail";
  if (c.t2 != null) return "ok";
  const now = (Date.now() - c.at) / 36e5;
  if ((c.t1 == null && now > COOL1.h) || now > COOL2.h) return "late";
  return "run";
}
export function recvOk(kind: Recv["kind"], t: number | null) { if (t == null || kind === "ambient") return true; return upTo(t, kind === "chilled" ? rules().chilledIn : -15); }

/** The limits the log was checked against: the rules of the region set in Settings, the same ones the screen uses. */
export function limitsText() {
  const r = rules();
  return tf("Limits: fridge {0}, freezer {1}, hot holding {2}.", lim(r.fridge), lim(-18), lim(r.hot)) + " "
    + tf("Cooling from {0}: {1} within {2} h, {3} within {4} h from the start.", lim(r.cool0), lim(r.cool1.t), dec(String(r.cool1.h)), lim(r.cool2.t), r.cool2.h) + " " + tx("Red = outside the limit.");
}
