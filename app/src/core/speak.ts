// The words a phone reads aloud for a step: units in full, ranges and sizes the way people say them. Pure, unit-tested.
type L = "en" | "es";
const UNITS: Record<L, [RegExp, one: string, many: string][]> = {
  en: [[/kg/, "kilo", "kilos"], [/g/, "gram", "grams"], [/ml/, "millilitre", "millilitres"], [/[lL]/, "litre", "litres"], [/cm/, "centimetre", "centimetres"], [/mm/, "millimetre", "millimetres"],
    [/min/, "minute", "minutes"], [/h/, "hour", "hours"], [/sec|s/, "second", "seconds"], [/tbsp/, "tablespoon", "tablespoons"], [/tsp/, "teaspoon", "teaspoons"], [/°F/, "degree Fahrenheit", "degrees Fahrenheit"], [/°C/, "degree", "degrees"]],
  es: [[/kg/, "kilo", "kilos"], [/g/, "gramo", "gramos"], [/ml/, "mililitro", "mililitros"], [/[lL]/, "litro", "litros"], [/cm/, "centímetro", "centímetros"], [/mm/, "milímetro", "milímetros"],
    [/min/, "minuto", "minutos"], [/h/, "hora", "horas"], [/seg|s/, "segundo", "segundos"], [/cdas?/, "cucharada", "cucharadas"], [/cdtas?/, "cucharadita", "cucharaditas"], [/°F/, "grado Fahrenheit", "grados Fahrenheit"], [/°C/, "grado", "grados"]],
};
const WORDS: Record<L, { to: string; by: string; max: string; min: string }> = { en: { to: "to", by: "by", max: "at most", min: "at least" }, es: { to: "a", by: "por", max: "como máximo", min: "al menos" } };
const ALL = Object.fromEntries((["en", "es"] as L[]).map((l) => [l, UNITS[l].map(([re, a, b]) => ({ re: new RegExp(`([\\d.,/]*[\\d¼½¾⅓⅔⅛]) ?(?:${re.source})(?![\\p{L}\\d-])`, "gu"), a, b }))])) as Record<L, { re: RegExp; a: string; b: string }[]>;

export function spoken(text: string, l: L): string {
  const w = WORDS[l];
  let s = text.replace(/[\u00a0\u202f\u2009]/g, " ").replace(/≈ ?|~ ?(?=\d)/g, "")
    .replace(/(\d) ?[–—-] ?(?=\d)/g, `$1 ${w.to} `).replace(/ ?× ?/g, ` ${w.by} `).replace(/ ?(?:≤|<) ?(?=\d)/g, ` ${w.max} `).replace(/ ?(?:≥|>) ?(?=\d)/g, ` ${w.min} `);
  for (const { re, a, b } of ALL[l]) s = s.replace(re, (_, n: string) => `${n} ${n === "1" ? a : b}`);
  return s.replace(/ ?;/g, ".").replace(/ +/g, " ").trim();
}
/** One piece per sentence: some browsers stop a long reading after 15 seconds. */
export const sentences = (s: string): string[] => s.split(/(?<=[.!?])\s+/).map((x) => x.trim()).filter(Boolean);
