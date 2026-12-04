// Interface language: English (default) or Spanish. The Spanish words live in es.ts, loaded only when needed.
// t("English text") returns the Spanish text when the app is in Spanish and a translation exists, else the English.
// A device setting (cs-lang, outside bb-*): it is not part of backups or sync.
const K = "cs-lang";
export type Lang = "en" | "es";
function first(): Lang {
  try { const v = localStorage.getItem(K); if (v === "en" || v === "es") return v; } catch {}
  return /^es\b/i.test(navigator.language || "") ? "es" : "en";
}
export const lang = $state<{ v: Lang }>({ v: first() });
const dict = $state<{ v: Record<string, string> | null }>({ v: null });
function load() { if (lang.v === "es" && !dict.v) import("./es").then((m) => { dict.v = m.ES; }).catch(() => {}); try { document.documentElement.lang = lang.v; } catch {} }
load();
export function setLang(l: Lang) { lang.v = l; try { localStorage.setItem(K, l); } catch {} load(); }
export function t(s: string): string { return lang.v === "es" && dict.v ? dict.v[s] ?? s : s; }
