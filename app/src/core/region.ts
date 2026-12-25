// Region: which food-safety rules the kitchen works to and which units it reads.
// EU (default): °C and grams, Toquebook standard. UK: same units, UK legal limits noted. US: °F next to °C, oz/lb next to grams, FDA Food Code limits.
// Reads localStorage at call time (no store), so util.ts and main.ts can import it safely before sync.
import { read, write, KEYS } from "./store.svelte";

export type Region = "eu" | "uk" | "us";
export const REGIONS: [Region, string, string][] = [
  ["eu", "EU and international", "°C and grams. Cool 60 → below 10 °C in 90 min, store 0–4 °C"],
  ["uk", "United Kingdom", "°C and grams. UK law: chilled 8 °C or colder, hot hold 63 °C or hotter"],
  ["us", "United States", "°F and ounces next to °C and grams. FDA Food Code limits"],
];
export interface Rules { name: string; cool0: number; cool1: { t: number; h: number }; cool2: { t: number; h: number }; fridge: number; hot: number; chilledIn: number; note: string }
export const RULES: Record<Region, Rules> = {
  eu: { name: "Toquebook standard", cool0: 60, cool1: { t: 10, h: 1.5 }, cool2: { t: 5, h: 6 }, fridge: 5, hot: 63, chilledIn: 5,
    note: "Toquebook standard: cool from 60 °C to below 10 °C within 90 min, store at 0–4 °C, hot hold at 63 °C or hotter. Check your local rules." },
  uk: { name: "UK rules", cool0: 60, cool1: { t: 10, h: 1.5 }, cool2: { t: 5, h: 6 }, fridge: 5, hot: 63, chilledIn: 8,
    note: "UK (Food Safety and Hygiene Regulations 2013): chilled food 8 °C or colder by law, 5 °C or colder recommended; hot hold 63 °C or hotter; cool as fast as possible. Our cooling check: below 10 °C within 90 min." },
  us: { name: "FDA Food Code", cool0: 57, cool1: { t: 21, h: 2 }, cool2: { t: 5, h: 6 }, fridge: 5, hot: 57, chilledIn: 5,
    note: "FDA Food Code: cool from 135 °F (57 °C) to 70 °F (21 °C) within 2 h and to 41 °F (5 °C) within 6 h in total; cold hold 41 °F (5 °C) or colder; hot hold 135 °F (57 °C) or hotter. Check your state's code." },
};

let cur: Region | null = null;
function guess(): Region {
  // the language alone is not enough: many cooks outside the US leave their phone on en-US
  let z = ""; try { z = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch {}
  const l = (typeof navigator !== "undefined" && navigator.language) || "";
  return /-US$/i.test(l) && /^(America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Anchorage|Detroit|Boise|Indiana|Kentucky|North_Dakota|Juneau|Sitka|Nome|Adak|Menominee|Metlakatla|Yakutat)|Pacific\/Honolulu)/.test(z) ? "us" : /-GB$/i.test(l) && z === "Europe/London" ? "uk" : "eu";
}
export function region(): Region {
  if (cur) return cur;
  const r = read<string>(KEYS.region, "");
  return (cur = r === "eu" || r === "uk" || r === "us" ? r : guess());
}
export function setRegion(r: Region) { cur = r; write(KEYS.region, r); }
export const rules = () => RULES[region()];

const n1 = (x: number) => (Math.round(x * 10) / 10).toString();
export const toF = (c: number) => Math.round((c * 9) / 5 + 32);
/** In the US, "75 °C" becomes "75 °C (167 °F)" and "0–4 °C" becomes "0–4 °C (32–39 °F)". Elsewhere the text is unchanged. */
export function withF(text: string, r: Region = region()) {
  if (r !== "us" || !text || !text.includes("°C")) return text;
  return text.replace(/(-?\d+(?:[.,]\d+)?)(?:\s*(?:–|-|to)\s*(-?\d+(?:[.,]\d+)?))?\s*°C(?!\s*\(\s*-?\d+(?:–-?\d+)?\s*°F)/g, (m, a: string, b?: string) => {
    const f = (s: string) => toF(parseFloat(s.replace(",", ".")));
    return m + " (" + f(a) + (b != null ? "–" + f(b) : "") + " °F)";
  });
}
/** US weights next to grams: "(16 oz)" from 28 g, "(2.6 lb)" from 454 g. Empty elsewhere and below 28 g. */
export function usWeight(g: number, r: Region = region()) {
  if (r !== "us" || !isFinite(g) || g < 28) return "";
  return g >= 453.6 ? n1(g / 453.592) + " lb" : n1(g / 28.3495) + " oz";
}
/** Home texts in the US: °F with °C beside it, inches with centimetres beside them. */
export function withUS(text: string, r: Region = region()) {
  if (r !== "us" || !text) return text;
  // oven dials go in steps of 25 °F; dishes are sold in whole inches
  const oven = text.replace(/\b(1[4-9]\d|2\d\d)\s*°C(?!\s*\()/g, (m, c: string) => `${m} (${Math.round(toF(Number(c)) / 25) * 25} °F)`).replace(/(\d+) × (\d+) cm\b(?!\s*\()/g, (m, a: string, b: string) => `${m} (${Math.round(Number(a) / 2.54)} × ${Math.round(Number(b) / 2.54)} in)`);
  const both = withF(oven, r).replace(/(\d+(?:[.,]\d+)?)(?: (to|a) (\d+))? cm\b(?!\s*\()/g, (m, a: string, _, b?: string) => m + " (" + inches(parseFloat(a.replace(",", "."))) + (b ? "–" + inches(Number(b)) : "") + " in)")
    .replace(/(?:\d+–)?(\d+) mm\b(?!\s*\()/g, (m, a: string) => m + " (" + (Number(a) < 5 ? "⅛" : inches(Number(a) / 10)) + " in)");
  // the dial and the ruler of an American kitchen come first: "350 °F (180 °C)", "1¼ in (3 cm)"
  return both.replace(/(-?\d[\d.,–×-]*(?: (?:to|a|×) [\d.,]+)?\s*(?:°C|cm|mm)) \(([^()]*(?:°F|in))\)/g, "$2 ($1)").replace(/\b([Aa]) (?=(?:8|11|18)\b)/g, "$1n ");
}
/** Centimetres as inches in quarters: 3 -> "1¼" */
export function inches(cm: number) { const q = Math.max(1, Math.round((cm / 2.54) * 4)), w = Math.floor(q / 4); return (w || q % 4 === 0 ? String(w) : "") + ["", "¼", "½", "¾"][q % 4]; }
