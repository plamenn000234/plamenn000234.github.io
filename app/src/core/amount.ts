// Amounts a cook pastes: "1,250 g" from an English sheet, "1.250,50" from a Spanish or German one, "1 250" from a French one.
import { dec } from "./dec";

/** The decimal sign of a table, told by its other cells ("0,5" or "0.5"); when none tells, the one the app writes now. */
export function decimalOf(cells: string[]): "." | "," {
  let n = 0;
  for (const c of cells) {
    if (/\d,\d{1,2}(?!\d)|\b0,\d|\d\.\d{3},\d/.test(c)) n++;
    if (/\d\.\d{1,2}(?!\d)|\b0\.\d|\d,\d{3}\.\d/.test(c)) n--;
  }
  return n > 0 ? "," : n < 0 ? "." : dec("0.5").includes(",") ? "," : ".";
}

/** The first number of a text, with thousands read as thousands; NaN when there is none. */
export function amount(s: unknown, d: "." | "," = decimalOf([])): number {
  const m = String(s ?? "").replace(/(?<=\d)[\s\u00a0\u202f'’](?=\d{3}(?!\d))/g, "").match(/\d[\d.,]*/); if (!m) return NaN;
  const x = m[0].replace(/[.,]+$/, ""), signs = x.replace(/\d/g, "");
  if (!signs) return Number(x);
  const last = signs[signs.length - 1], mixed = new Set(signs).size > 1;
  if (!mixed && (signs.length > 1 || (last !== d && /^[1-9]\d{0,2}[.,]\d{3}$/.test(x)))) return Number(x.replace(/[.,]/g, ""));
  const i = x.lastIndexOf(last); return Number(x.slice(0, i).replace(/[.,]/g, "") + "." + x.slice(i + 1));
}

/** A pasted price list, one product per line: name, price, pack size. Tab, semicolon or comma between them; in "Butter, 8,50" only the comma with a space divides. */
export const priceRows = (txt: string): string[][] => txt.split(/\r?\n/).filter((l) => l.trim()).map((l) => l.includes("\t") ? l.split("\t") : l.includes(";") ? l.split(";") : /,\s+[€$£]?\d/.test(l) ? l.split(/,(?=\s+[€$£]?\d)/) : l.split(/,(?=[€$£]?\d)/));
