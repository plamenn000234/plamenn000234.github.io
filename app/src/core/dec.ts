// Numbers as the reader of this interface writes them. The app counts and stores English numbers ("1,250.5");
// in Spanish the comma is the decimal sign, so "1,250 g" would read as one gram and a quarter.
let es = false;
export const setDec = (spanish: boolean) => { es = spanish; };
/** "1,250.5 g" → "1250,5 g" and "0.6–0.8 %" → "0,6–0,8 %" in Spanish; the same text in English. */
export const dec = (s: string) => (es ? s.replace(/(?<![\d,.])[1-9]\d{0,2}(?:,\d{3})+(?![\d,])/g, (m) => m.replace(/,/g, "")).replace(/(\d)\.(?=\d)/g, "$1,") : s);
/** A price: "£12.80" and "CHF 12.80" in English, "12,80 €" in Spanish, "–" when there is no number. */
export function curText(v: number | null | undefined, sym: string): string {
  if (v == null || !isFinite(v)) return "–";
  const n = (Math.round(Math.abs(v) * 100) / 100).toFixed(2), minus = v < 0 && +n > 0 ? "−" : "";
  return es ? minus + dec(n) + "\u00a0" + sym : minus + sym + (/[A-Za-z]$/.test(sym) ? "\u00a0" : "") + n;
}
