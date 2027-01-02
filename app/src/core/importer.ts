// Import the cook's own tech cards from a spreadsheet: CSV, a table pasted from Excel or Google Sheets, or an .xlsx file.
// One row per ingredient; the dish name repeats or is left empty under the first row. Steps can sit in their own column.
import { libName, type Mine } from "./catalog";
import { ALG } from "./constants";
import { amount, decimalOf } from "./amount";
import { guessAlgs } from "./allergenWords";

export type Table = string[][];

/** CSV or pasted text: tab, semicolon or comma, with "quoted, cells". */
export function parseText(text: string): Table {
  const t = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  const first = t.split("\n").find((l) => l.trim()) || "";
  const cnt = (c: string) => first.split(c).length - 1;
  const sep = cnt("\t") ? "\t" : cnt(";") > cnt(",") ? ";" : ",";
  const rows: Table = []; let row: string[] = [], cell = "", q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === '"') { if (t[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; continue; }
    if (c === '"' && !cell) q = true;
    else if (c === sep) { row.push(cell); cell = ""; }
    else if (c === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.map((r) => r.map((x) => x.trim())).filter((r) => r.some(Boolean));
}

/** The first sheet of an .xlsx workbook. */
export async function parseXlsx(buf: ArrayBuffer): Promise<Table> {
  const { unzipSync, strFromU8 } = await import("fflate");
  const z = unzipSync(new Uint8Array(buf));
  const xml = (p: string) => (z[p] ? new DOMParser().parseFromString(strFromU8(z[p]), "application/xml") : null);
  const ss = xml("xl/sharedStrings.xml"), shared: string[] = [];
  ss?.querySelectorAll("si").forEach((si) => shared.push([...si.querySelectorAll("t")].map((x) => x.textContent || "").join("")));
  const sheetPath = Object.keys(z).filter((p) => /^xl\/worksheets\/sheet\d+\.xml$/.test(p)).sort((a, b) => parseInt(a.slice(19)) - parseInt(b.slice(19)))[0];
  const sh = sheetPath ? xml(sheetPath) : null; if (!sh) return [];
  const col = (ref: string) => { let n = 0; for (const ch of ref.replace(/\d+/g, "")) n = n * 26 + ch.charCodeAt(0) - 64; return n - 1; };
  const rows: Table = [];
  sh.querySelectorAll("sheetData > row").forEach((r) => {
    const out: string[] = [];
    r.querySelectorAll("c").forEach((c) => {
      const t = c.getAttribute("t"), v = c.querySelector("v")?.textContent ?? "";
      const val = t === "s" ? shared[Number(v)] ?? "" : t === "inlineStr" ? [...c.querySelectorAll("t")].map((x) => x.textContent || "").join("") : t === "b" ? (v === "1" ? "TRUE" : "FALSE") : /^[1-9]\d{0,2}\.\d{3}$/.test(v) ? v + "0" : v; // a number of the workbook: its point is always the decimal one
      out[col(c.getAttribute("r") || "A")] = val;
    });
    rows.push([...out].map((x) => (x ?? "").trim()));
  });
  return rows.filter((r) => r.some(Boolean));
}

const HEAD: Record<string, RegExp> = {
  name: /^(recipe|dish|name|tech ?card|item|plato|receta|nombre|блюдо|рецепт|название|ястие|рецепта)/i,
  N: /^(portions?|servings?|yield|covers|pax|n\b|raciones|порци)/i,
  ing: /^(ingredients?|product|ingrediente|producto|продукт|ингредиент|съставк)/i,
  q: /^(qty|quantity|amount|net|weight|grams?|g\b|cantidad|peso|кол|вес|нетто|грам)/i,
  unit: /^(unit|uom|unidad|ед|мярк)/i,
  step: /^(method|steps?|preparation|instructions?|elaboraci|preparaci|приготов|технолог|начин)/i,
  st: /^(storage|shelf|keeps?|conservaci|хранени|съхранени)/i,
  pg: /^(portion (weight|size)|g per portion|gramos por raci|выход порции|грамаж)/i,
  al: /^(allergens?|al[eé]rgenos|аллерген|алерген)/i,
};
export interface Cols { [k: string]: number }
/** Which column holds what, from the header row. */
export function findCols(head: string[]): Cols | null {
  const c: Cols = {};
  head.forEach((h, i) => { for (const [k, re] of Object.entries(HEAD)) if (c[k] == null && re.test(h.trim())) { c[k] = i; break; } });
  if (c.pg != null && c.q === c.pg) delete c.q;
  return c.name != null && c.ing != null ? c : null;
}

function algsOf(cell: string) {
  const s = new Set<number>();
  for (const p of cell.split(/[,;/|]+/).map((x) => x.trim()).filter(Boolean)) {
    const n = Number(p); if (Number.isInteger(n) && (ALG as Record<number, string>)[n]) { s.add(n); continue; }
    for (const [k, v] of Object.entries(ALG)) if (v.toLowerCase().startsWith(p.toLowerCase().slice(0, 4))) s.add(Number(k));
  }
  return [...s];
}

const UNIT = "kg|g|gr|grams?|l|lt|litres?|liters?|ml|cl|dl";
/** Grams from "1.2", "1,2 kg", "1,250 g", "0.5 l". Anything else (2 pcs, a pinch) stays as text. d: the decimal sign of the table. */
export function qty(v: string, unit = "", d = decimalOf([])): number | string {
  const own = new RegExp(`\\d\\s*(?:${UNIT})\\.?$`, "i").test(v.trim()), s = (own ? v : v + " " + unit).trim().toLowerCase().replace(/\s+/g, " ");
  const m = s.match(new RegExp(`^(\\d[\\d.,' ’]*?)\\s*(${UNIT})?\\.?$`));
  if (!m) return v.trim() ? (v + (unit ? " " + unit : "")).trim() : "";
  const u = m[2] || "g", k = u === "kg" || u.startsWith("l") ? 1000 : u === "cl" ? 10 : u === "dl" ? 100 : 1;
  const n = amount(m[1], k === 1000 ? (/,/.test(m[1]) ? "," : ".") : d); // 1,250 kg is a kilo and a quarter in any language
  return Math.round(n * k * 100) / 100;
}

export interface Draft extends Omit<Mine, "id"> { guessed: boolean; warn: string[] }
/** Rows to recipes. Returns null when the header has no dish name and ingredient columns. */
export function toDrafts(rows: Table): Draft[] | null {
  const hi = rows.findIndex((r) => findCols(r)); if (hi < 0) return null;
  const c = findCols(rows[hi])!, d = decimalOf(rows.slice(hi + 1).flatMap((r) => [r[c.q], r[c.pg]].map((x) => x || ""))), headUnit = (c.q != null && rows[hi][c.q].match(/(?:^|[\s(,/])(kg|ml|cl|dl|l|g)\)?\s*$/i)?.[1]) || "", out: Draft[] = []; let cur: Draft | null = null;
  const cell = (r: string[], k: string) => (c[k] != null ? (r[c[k]] || "").trim() : "");
  for (const r of rows.slice(hi + 1)) {
    const name = cell(r, "name");
    if (name && (!cur || name !== cur.name)) { cur = { name, N: 1, pg: 0, kcal: 0, diet: 0, algs: [], ing: [], steps: [], st: "", guessed: true, warn: [] }; out.push(cur); }
    if (!cur) continue;
    const N = parseFloat(cell(r, "N").replace(",", ".")); if (N > 0 && cur.N === 1) cur.N = Math.round(N);
    const pg = qty(cell(r, "pg"), "", d); if (typeof pg === "number" && pg > 0 && !cur.pg) cur.pg = pg;
    const ing = cell(r, "ing"); if (ing) cur.ing.push([ing, qty(cell(r, "q"), cell(r, "unit") || headUnit, d)]);
    const st = cell(r, "step"); if (st) cur.steps.push(...st.split(/\n+/).map((x) => x.replace(/^\s*\d+[.)]\s*/, "").trim()).filter(Boolean));
    const sto = cell(r, "st"); if (sto && !cur.st) cur.st = sto;
    const al = cell(r, "al"); if (al) { cur.algs = [...new Set([...cur.algs, ...algsOf(al)])].sort((a, b) => a - b); cur.guessed = false; }
  }
  for (const d of out) {
    if (d.guessed) d.algs = guessAlgs(d.ing.map((x) => libName(String(x[0])) ?? String(x[0])));
    if (!d.ing.length) d.warn.push("No ingredients");
    const txt = d.ing.filter((x) => typeof x[1] !== "number").length; if (txt) d.warn.push(txt + " amount" + (txt > 1 ? "s" : "") + " not in grams");
    if (!d.steps.length) d.warn.push("No method");
  }
  return out.filter((d) => d.ing.length || d.steps.length);
}

export const TEMPLATE = [
  "Recipe,Portions,Ingredient,Quantity,Unit,Method,Storage,Allergens",
  'Beef stew,10,Beef chuck,1.8,kg,"Brown the beef in batches in a hot pan.",0–4 °C 72 h,',
  ',,Onions,600,g,"Sweat the onions, add tomato paste and flour.",,',
  ',,Tomato paste,60,g,"Add the stock, cover and braise at 160 °C for 2½ h to 95 °C core.",,',
  ',,Plain flour,40,g,"Season, cool from 60 °C to below 10 °C in 90 min, label.",,',
  ",,Beef stock,1.5,l,,,",
  ",,Salt,18,g,,,",
].join("\n");
