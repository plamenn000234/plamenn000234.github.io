// Interface language: English (default) or Spanish. The Spanish words live in es.ts, loaded only when needed.
// t("English text") returns the Spanish text when the app is in Spanish and a translation exists, else the English.
// A device setting (cs-lang, outside bb-*): it is not part of backups or sync.
import { region } from "./region";
import { dec, setDec } from "./dec";
import { splitName } from "./util";
const K = "cs-lang";
export type Lang = "en" | "es";
function first(): Lang {
  try { const v = localStorage.getItem(K); if (v === "en" || v === "es") return v; } catch {}
  return /^es\b/i.test(navigator.language || "") ? "es" : "en";
}
export const lang = $state<{ v: Lang }>({ v: first() });
const dict = $state<{ v: Record<string, string> | null }>({ v: null });
/** Spanish names of products and ingredients (esNames.json, made by tools/build_es_names.py). Saved data keeps the English names. */
export const names = $state.raw<{ v: Record<string, string> | null }>({ v: null });
let naming: Promise<void> | null = null;
/** Ready when the Spanish names are loaded; at once in English. Never fails: without the file the English names stay. */
export function namesReady(): Promise<void> { return lang.v !== "es" || names.v ? Promise.resolve() : (naming ??= import("./esNames.json").then((m) => { names.v = m.default as Record<string, string>; }).catch(() => { naming = null; })); }
/** Spanish names of the tech cards that have a Spanish version: id -> name (es/titles.json, made by tools/build_es_names.py). */
export const titles = $state.raw<{ v: Record<string, string> | null }>({ v: null });
let titling: Promise<void> | null = null, getTitles: (() => Promise<Record<string, string>>) | null = null, onTitles = (_: Record<string, string>) => {};
/** Ready when the Spanish card names are loaded; at once in English. Without the file the English names stay. */
export function titlesReady(): Promise<void> { return lang.v !== "es" || titles.v || !getTitles ? Promise.resolve() : (titling ??= getTitles().then((j) => { titles.v = j; onTitles(j); }).catch(() => { titling = null; })); }
/** Set by core/catalog.ts: how the names are loaded, and what else reads them once they are there (the search). */
export function titlesFrom(get: () => Promise<Record<string, string>>, then: (t: Record<string, string>) => void) { getTitles = get; onTitles = then; }
type Named = { id: string; t: string; s: string; home?: unknown };
const esName = (r: Named) => (lang.v === "es" && titles.v && !r.home ? titles.v[r.id] : undefined);
/** The short name of a tech card in the language of the app, and the line under it. */
export const rt = (r: Named): string => { const n = esName(r); return n ? splitName(n)[0] : r.t; };
/** The whole name of a tech card in the language of the app, for lists, files and messages. */
export const rn = (r: Named & { name: string }): string => esName(r) || r.name;
export const rs = (r: Named): string => { const n = esName(r); return n ? splitName(n)[1] : r.s; };
function load() { setDec(lang.v === "es"); if (lang.v === "es" && !dict.v) import("./es").then((m) => { dict.v = m.ES; }).catch(() => {}); namesReady(); titlesReady(); try { document.documentElement.lang = lang.v; } catch {} }
load();
const langs: (() => void)[] = [];
/** Called after the language was changed: what loads its Spanish part only when it is needed. */
export const onLang = (f: () => void) => { langs.push(f); };
export function setLang(l: Lang) { lang.v = l; try { localStorage.setItem(K, l); } catch {} load(); for (const f of langs) f(); }
export function t(s: string): string { return lang.v === "es" && dict.v ? dict.v[s] ?? s : s; }
/** The name of a product or an ingredient in the language of the app: pn("Butter") is "Mantequilla". A name without a translation stays. */
export const pn = (s: string): string => (lang.v === "es" && names.v ? names.v[s] ?? s : s);
/** t() with values: tf("Temperature of {0}", name). The words around a name change their order in Spanish. */
export const tf = (s: string, ...v: (string | number)[]) => t(s).replace(/\{(\d)\}/g, (_, i) => String(v[+i] ?? ""));
/** t() for labels built from parts, as tools make them: "Leek, white and light green · 40 %", "3 days", "Medium (blush pink)".
 *  The whole text first, then each " · " part, then a leading number with the words after it. */
export const tp = (s: string): string => dec(words(s));
function words(s: string): string {
  if (lang.v !== "es" || !dict.v || !s) return s;
  const d = dict.v; if (d[s] != null) return d[s];
  if (s.includes(" · ")) return s.split(" · ").map(words).join(" · ");
  const m = /^([−+-]?[\d.,]+(?:[–-][\d.,]+)?\s?(?:%|×)?\s)(.+)$/.exec(s);
  if (m && d[m[2]] != null) return m[1] + d[m[2]];
  // "Finish and plate: CHOUX PASTRY", "CHOUX PASTRY: start", "CHOUX PASTRY, morning mise en place"
  const c = s.indexOf(": "); if (c > 0 && d[s.slice(0, c + 1)] != null) return d[s.slice(0, c + 1)] + s.slice(c + 1);
  for (const sep of [": ", ", "]) { const i = s.lastIndexOf(sep); if (i > 0 && d[s.slice(i)] != null) return s.slice(0, i) + d[s.slice(i)]; }
  return s;
}
/** " (≈ ½ tsp)" from util.spoons, in the interface language. */
export const spoonText = (s: string) => (lang.v === "es" ? s.replace("tbsp", "cda").replace("tsp", "cdta").replace("a pinch", "una pizca").replace("clove", "diente").replace("stick", "rama").replace("pcs", "uds.") : s);
/** Spanish writes weekdays in lower case; at the start of a line they take a capital. */
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** Locale for dates and hours in the interface: "24 December, 20:51", in the US "December 24, 8:51 PM". */
export const dloc = () => (lang.v === "es" ? "es-ES" : region() === "us" ? "en-US" : "en-GB");
/** A count for people: 8,734, in Spanish 8734 (a comma would read as a decimal there). For results with decimals see dec.ts. */
export const nf = (n: number) => n.toLocaleString(dloc());
