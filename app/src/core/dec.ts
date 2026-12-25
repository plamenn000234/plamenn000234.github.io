// Numbers as the reader of this interface writes them. The app counts and stores English numbers ("1,250.5");
// in Spanish the comma is the decimal sign, so "1,250 g" would read as one gram and a quarter.
let es = false;
export const setDec = (spanish: boolean) => { es = spanish; };
/** "1,250.5 g" → "1250,5 g" and "0.6–0.8 %" → "0,6–0,8 %" in Spanish; the same text in English. */
export const dec = (s: string) => (es ? s.replace(/(?<![\d,.])[1-9]\d{0,2}(?:,\d{3})+(?![\d,])/g, (m) => m.replace(/,/g, "")).replace(/(\d)\.(?=\d)/g, "$1,") : s);
