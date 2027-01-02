// Words of the holiday cards in the interface language. The packs (seasons.ts) are written in English; dates in them
// follow a few patterns, so Spanish is built from the pattern instead of one string for every year.
import { cap, lang, t } from "./i18n.svelte";
import { daysTo } from "./seasons";
const MON: Record<string, string> = { January: "enero", February: "febrero", March: "marzo", April: "abril", May: "mayo", June: "junio", July: "julio", August: "agosto", September: "septiembre", October: "octubre", November: "noviembre", December: "diciembre" };
const DAY: Record<string, string> = { Monday: "lunes", Tuesday: "martes", Wednesday: "miércoles", Thursday: "jueves", Friday: "viernes", Saturday: "sábado", Sunday: "domingo" };
/** "until 26 December" -> "hasta el 26 de diciembre", "Tuesday 9 February" -> "martes 9 de febrero". */
export function esWhen(s: string): string {
  return s.replace(/\b4th of July\b/, "4 de julio")
    .replace(new RegExp(`(\\d+(?:–\\d+)?) (${Object.keys(MON).join("|")})`, "g"), (_, d, m) => `${d} de ${MON[m]}`)
    .replace(new RegExp(`\\b(${Object.keys(DAY).join("|")})\\b`, "g"), (d) => DAY[d])
    .replace(/^until /, "hasta el ").replace(/^about /, "hacia el ").replace(/^from the evening of /, "desde la noche del ")
    .replace(/ and Orthodox (.+)$/, " y la ortodoxa, $1").replace(", East and West", ", Oriente y Occidente");
}
const MON3: Record<string, string> = { Jan: "ene", Feb: "feb", Mar: "mar", Apr: "abr", May: "may", Jun: "jun", Jul: "jul", Aug: "ago", Sep: "sep", Oct: "oct", Nov: "nov", Dec: "dic" };
const FEST: [RegExp, string][] = [[/^Party day/, "El día de la fiesta"], [/^Festival day/, "El día de la fiesta"], [/^Opening day/, "El día de la apertura"], [/^Seder day/, "El día del Séder"], [/^Day before/, "El día antes"], [/^Every day/, "Cada día"], [/^Hanukkah/, "Janucá"], [/^Sunset/, "Puesta de sol"]];
/** The left side of a prep timeline: "31 Dec, 10:00", "3–4 weeks before", "Sunset + 20 min". */
export function planWhen(s: string): string {
  if (lang.v !== "es" || t(s) !== s) return t(s);
  const n = /^([\d–]+) (day|week)s? before$/.exec(s);
  if (n) { const one = n[1] === "1"; return `${n[1]} ${n[2] === "day" ? "día" : "semana"}${one ? "" : "s"} antes`; }
  for (const [re, x] of FEST) s = s.replace(re, x);
  return cap(esWhen(s.replace(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/g, (m) => MON3[m]).replace("(Fri)", "(vie)").replace("(Sat)", "(sáb)")));
}
/** The line over the title of a pack: "Christmas · until 26 December". */
export function seasonWhen(s: string): string {
  if (lang.v !== "es") return s;
  return s.split(" · ").map((x) => (t(x) !== x ? t(x) : esWhen(x).replace(/^Halloween /, "Halloween, "))).join(" · ");
}
/** The words beside a countdown: "days to Easter 28.03", "day to Easter" beside a 1, "to Christmas Day". */
export function countWords(l: string, n = 0): string {
  if (n === 1) return countWords(l).replace(/^days\b/, "day").replace(/^días(?=\s)/, "día");
  if (lang.v !== "es") return l;
  const m = /^(.*?)((?: ≈)? [\d.]+)?$/.exec(l)!;
  return t(m[1]) + (m[2] || "");
}
/** On the day itself: "Christmas Day", "31.12". */
export const dayWords = (l: string) => cap(countWords(l).replace(/^(days|días) /, "").replace(/^(to|para) /, "").replace(/^(the|el|la) /, ""));
/** "Until 24.12" over the split-flap board. */
export const untilWords = (l: string) => t("Until") + " " + countWords(l).replace(/^(days|días) /, "").replace(/^(to|para) /, "");
/** "today", "1 day to 1.04" (the eve) or "15 days to 24.12", by the calendar. */
export function whenLabel(date: string, label: string) {
  const n = daysTo(date); return n === 0 ? t("today") : n + " " + countWords(label, n);
}
