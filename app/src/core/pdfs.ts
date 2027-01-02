// Printable files: order list, recipe card, prep list, labels, service cards, allergen matrix, and the CSV.
// Ported from 2.x with the same layouts; colours follow the 3.0 "pro kitchen" style.
import { D, byId, detail, headIn, stepsIn, storeIn, subOf, webUrl, type Recipe, type Detail } from "./catalog";
import { ALG } from "./constants";
import { fmtG, headOf, wholeP, fold, shelf } from "./util";
import { withF } from "./region";
import { ord, portions, compute, qtyText } from "./kitchen.svelte";
import { pdfDoc, pdfSafe, fmtD, fmtDay, madeWith } from "./files";
import { lang, t as tx, tf, tp, dloc, pn, rt, rs, rn } from "./i18n.svelte";
import { dec } from "./dec";
import { dayPlan, prepDetail, DAY_NAME, dayDate, hrsText, type Day } from "./plan";
import { dayOf, plainName, type Box } from "./week";
import { checkOf, cardVer, STANDARD_ED } from "./checks.svelte";

const INK: [number, number, number] = [20, 23, 27], ACC: [number, number, number] = [217, 72, 15], BAND: [number, number, number] = [241, 243, 245];
const LINE: [number, number, number] = [217, 221, 226], MUTED: [number, number, number] = [106, 114, 124], WARN: [number, number, number] = [201, 42, 42];
/** The labels on paper follow the language of the app; the text of a tech card stays as it is written. */
const por = (n: number) => dec(String(n)) + " " + tx(n === 1 ? "portion" : "portions");
const algText = (a: number[], none: string, num = false) => (a.length ? a.map((x) => (num ? x + " " : "") + tx(ALG[x])).join(", ") : tx(none));
const folderText = (r: Recipe) => pdfSafe((tx(D.folders[r.f][0]) + (r.sub ? " / " + tx(subOf(r)) + r.sub.slice(subOf(r).length) : "")).toUpperCase());
/** Parts with nothing to weigh ("Combi oven method", "Variation") have no list and need no label. */
const weighed = (d: Detail | null | undefined) => (d?.c || []).filter((c) => c[2].length);
const isYield = (n: string) => /^(cooked )?yield/i.test(n);

export interface PrepItem { r: Recipe; l: any; d: Detail | null; p: number }
export async function prepData(): Promise<PrepItem[]> {
  const out: PrepItem[] = [];
  for (const l of ord.v.lines) { const r = byId.get(l.id); if (!r) continue; let d: Detail | null = null; try { d = await detail(r); } catch {} out.push({ r, l, d, p: portions(l) }); }
  // the house preps these dishes link to (stocks, pastry, pastes): their own steps decide how early they start
  for (const id of new Set(out.flatMap((x) => Object.values(x.d?.li || {})))) {
    const s = byId.get(id); if (!s || prepDetail.has(id)) continue; try { prepDetail.set(id, await detail(s)); } catch {}
  }
  return out;
}
/** Semi-finished products the dishes in the order need, in grams. */
export function semiNeeds(P: PrepItem[]) {
  const need = new Map<string, number>();
  P.forEach(({ r, p }) => (r.semis || []).forEach(([id, g]) => need.set(id, (need.get(id) || 0) + g * p)));
  return need;
}
export const orderDishes = () => ord.v.lines.map((l) => byId.get(l.id)).filter(Boolean) as Recipe[];

export async function orderPdf() {
  const c = compute(), o = ord.v; if (!c.count) return null;
  const doc = await pdfDoc(); const W = 210, M = 14; let y: number;
  doc.setFillColor(...INK); doc.rect(0, 0, W, 24, "F"); doc.setFillColor(...ACC); doc.rect(0, 24, W, 1.2, "F"); doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold"); const nm = pdfSafe(tx("Order list") + (o.name ? " - " + o.name : "")); // a long name gets smaller letters, then an end
  let sz = 16; doc.setFontSize(sz); while (sz > 10 && doc.getTextWidth(nm) > W - 2 * M) doc.setFontSize(--sz); doc.text(doc.splitTextToSize(nm, W - 2 * M)[0], M, 11);
  doc.setFont("helvetica", "normal"); doc.setFontSize(9.5);
  doc.text(pdfSafe([fmtDay(o.date) || tx("no date"), o.pax + " " + tx("guests"), tx("reserve") + " " + o.reserve + "%", o.lines.length + " " + tx(o.lines.length === 1 ? "dish" : "dishes"), c.count + " " + tx(c.count === 1 ? "item" : "items")].join("  |  ")), M, 18);
  doc.setTextColor(...INK); y = 33; const page = (h = 0) => { if (y + h > 282) { doc.addPage(); y = 16; } };
  c.secs.forEach((s, i) => {
    if (!s.length) return; page(12);
    doc.setFillColor(...BAND); doc.rect(M, y - 4.2, W - 2 * M, 6, "F"); doc.setFont("helvetica", "bold"); doc.setFontSize(10); doc.setTextColor(...ACC);
    doc.text(pdfSafe(tx(D.sections[i]).toUpperCase()), M + 2, y); doc.setTextColor(...INK); y += 6.5;
    s.forEach((it) => {
      doc.setFont("helvetica", "normal"); doc.setFontSize(8); const nt = it.note ? doc.splitTextToSize(pdfSafe(tx(it.note)), 54) : []; doc.setFontSize(10); const nm = doc.splitTextToSize(pdfSafe(pn(it.name)), 92);
      const more = Math.max(nm.length * 4.4, nt.length * 3.5, 4.4) - 4.4; page(more); doc.text(nm, M + 2, y);
      if (nt.length) { doc.setFontSize(8); doc.setTextColor(...MUTED); doc.text(nt, M + 96, y); doc.setTextColor(...INK); }
      doc.setFont("helvetica", "bold"); doc.setFontSize(10); doc.text(pdfSafe(qtyText(it.q, it.unit)), W - M - 2, y, { align: "right" });
      doc.setDrawColor(...LINE); doc.line(M, y + more + 1.6, W - M, y + more + 1.6); y += more + 5.6;
    }); y += 2;
  });
  page(12); y += 2; doc.setFont("helvetica", "bold"); doc.setFontSize(10); doc.text(pdfSafe(tx("Dishes")), M, y); y += 5; doc.setFont("helvetica", "normal"); doc.setFontSize(9);
  o.lines.forEach((l) => { const r = byId.get(l.id); if (!r) return; const ls = doc.splitTextToSize(pdfSafe(`${rn(r)}  -  ${por(wholeP(portions(l)))}`), W - 2 * M - 2); page((ls.length - 1) * 4); doc.text(ls, M + 2, y); y += ls.length * 4 + 0.6; });
  if (c.algs.length) { const ls = doc.splitTextToSize(pdfSafe(tx("Allergens:") + " " + algText(c.algs, "", true)), W - 2 * M); page(2 + ls.length * 4); y += 2; doc.text(ls, M, y); y += ls.length * 4 + 4; }
  if (c.miss.length) { const ls = doc.splitTextToSize(pdfSafe(tx("Not counted (no product data yet):") + " " + c.miss.join(", ")), W - 2 * M); page(ls.length * 4.4); doc.setFontSize(9); doc.setTextColor(...WARN); doc.text(ls, M, y); doc.setTextColor(...INK); y += ls.length * 4.4 + 3; }
  page(4); doc.setFontSize(8); doc.setTextColor(...MUTED);
  doc.text(pdfSafe(tx("Gross (as-bought) quantities from recipe net weights with standard trim losses, rounded up. Deduct stock on hand. Deep-frying oil not included.")), M, y, { maxWidth: W - 2 * M });
  madeWith(doc);
  return doc.output("arraybuffer") as ArrayBuffer;
}

export function orderCsv() {
  const c = compute(); const q = (v: unknown) => '"' + String(v).replace(/"/g, '""') + '"';
  return "﻿" + [lang.v === "es" ? "Sección" : "Section", ...["Item", "Unit", "Qty", "Note"].map((x) => tx(x))].join(",") + "\n" + c.secs.flatMap((s, i) => s.map((it) => [tx(D.sections[i]), pn(it.name), tx(it.unit), String(Math.round(it.q * 1000) / 1000), tx(it.note || "")].map(q).join(","))).join("\n");
}

export async function recipePdf(r: Recipe, d: Detail, n: number, note = "") {
  const doc = await pdfDoc(); drawCard(doc, r, d, n, note);
  return doc.output("arraybuffer") as ArrayBuffer;
}
/** One tech card from the top of the current page (the single-card PDF and every card of the book). */
function drawCard(doc: any, r: Recipe, d: Detail, n: number, note = "", bottom = 284) {
  const W = 210, M = 14, f = n / r.N; let y = 16;
  const page = (h = 0) => { if (y + h > bottom) { doc.addPage(); y = 16; } };
  doc.setFont("helvetica", "bold"); doc.setFontSize(9); doc.setTextColor(...ACC); doc.text(folderText(r), M, y); y += 7;
  doc.setTextColor(...INK); doc.setFontSize(18); const tl = doc.splitTextToSize(pdfSafe(rt(r)), W - 2 * M); doc.text(tl, M, y); y += tl.length * 7;
  if (r.s) { doc.setFont("helvetica", "normal"); doc.setFontSize(11); doc.setTextColor(...MUTED); const sl = doc.splitTextToSize(pdfSafe(rs(r)), W - 2 * M); doc.text(sl, M, y); y += sl.length * 5 + 1; }
  doc.setFont("helvetica", "normal"); doc.setFontSize(9.5); doc.setTextColor(...INK);
  { const ls = doc.splitTextToSize(pdfSafe([por(n) + (r.pg ? " x " + r.pg + " " + (r.pu || "g") : ""), r.kcal ? r.kcal + " " + tx("kcal per portion") : "", tx("Allergens:") + " " + algText(r.algs, "none", true)].filter(Boolean).join("   |   ")), W - 2 * M); doc.text(ls, M, y + 2); y += 6 + ls.length * 4; }
  d.c.forEach((c) => {
    page(14); doc.setFillColor(...BAND); doc.rect(M, y - 4.2, W - 2 * M, 6, "F"); doc.setFont("helvetica", "bold"); doc.setFontSize(10); doc.setTextColor(...ACC); doc.text(pdfSafe(headOf(headIn(d, c), Math.abs(f - 1) > 1e-6) || tx("Ingredients")), M + 2, y); doc.setTextColor(...INK); y += 6.5;
    doc.setFontSize(10);
    c[2].forEach((x) => { doc.setFont("helvetica", "normal"); const nm = doc.splitTextToSize(pdfSafe(isYield(x[0]) ? tp(x[0]) : pn(x[0])), 140); page(1.6 + nm.length * 4.4); doc.text(nm, M + 2, y); doc.setFont("helvetica", "bold"); doc.text(pdfSafe(typeof x[1] === "number" ? fmtG(x[1] * f) : String(x[1])), W - M - 2, y, { align: "right" }); y += (nm.length - 1) * 4.4; doc.setDrawColor(...LINE); doc.line(M, y + 1.6, W - M, y + 1.6); y += 5.6; });
    y += 2; doc.setFont("helvetica", "normal"); doc.setFontSize(9.5);
    stepsIn(d, c).forEach((s, i) => { const ls = doc.splitTextToSize(pdfSafe(withF(s)), W - 2 * M - 8); page(ls.length * 4.4 + 1); doc.setFont("helvetica", "bold"); doc.text(String(i + 1) + ".", M + 2, y); doc.setFont("helvetica", "normal"); doc.text(ls, M + 8, y); y += ls.length * 4.4 + 1.4; });
    y += 4;
  });
  if (note) { const ls = doc.splitTextToSize(pdfSafe(tx("Notes") + ": " + note), W - 2 * M); page(ls.length * 4.4); doc.setFont("helvetica", "bold"); doc.setFontSize(9.5); doc.text(ls, M, y); doc.setFont("helvetica", "normal"); y += ls.length * 4.4 + 2; }
  if (d.st) { const ls = doc.splitTextToSize(pdfSafe(tx("Storage") + ": " + withF(storeIn(d))), W - 2 * M); page(ls.length * 4.4); doc.setFontSize(9.5); doc.text(ls, M, y); y += ls.length * 4.4 + 2; }
  if (d.nu?.p) { page(6); doc.text(pdfSafe(dec(tf("Nutrition per portion: protein {0} g, fat {1} g, carbs {2} g, {3} kcal", ...d.nu.p.slice(0, 4)))), M, y); y += 6; }
  { const ck = checkOf(r), v = cardVer(r);
    const line = (r.mine ? tx("Version") + " " + v.ver + (v.at ? ", " + tx("saved") + " " + fmtD(v.at) : "") : tx("Toquebook tech-card standard") + ", " + tx(STANDARD_ED)) + "   |   " + tx("Checked by") + (ck ? " " + ck.by + ", " + fmtD(ck.at) + (ck.stale ? " (" + tx("changed since, check again") + ")" : "") : ": ____________   " + tx("Date") + ": ________");
    page(6); doc.setFontSize(9); doc.setTextColor(...INK); doc.text(pdfSafe(line), M, y, { maxWidth: W - 2 * M }); y += 6; }
  page(6); doc.setFontSize(8); doc.setTextColor(...MUTED); doc.text(pdfSafe(tx("Made with Toquebook") + " · " + webUrl(r).replace("https://", "") + " · " + tx("Check product labels for allergens.")), M, y, { maxWidth: W - 2 * M });
  doc.setTextColor(...INK);
}

/* ---------- the kitchen's card book (global plan item 11): cover with logo, contents, one card per page, page numbers ---------- */
export interface BookOpts { title: string; kitchen: string; logo: string; n: number | null }
export async function bookPdf(list: Recipe[], o: BookOpts, onProgress?: (i: number) => void) {
  if (!list.length) return null;
  const doc = await pdfDoc(); const W = 210, M = 14, now = Date.now();
  // cover
  let y = 70;
  if (o.logo) { try { const im = doc.getImageProperties(o.logo), h = 36, w = Math.min(120, (im.width / im.height) * h); doc.addImage(o.logo, (W - w) / 2, 34, w, h); y = 92; } catch {} }
  doc.setFont("helvetica", "bold"); doc.setFontSize(9); doc.setTextColor(...ACC); doc.text(pdfSafe(tx("Tech card book").toUpperCase()), W / 2, y, { align: "center" }); y += 14;
  doc.setTextColor(...INK); doc.setFontSize(28); const tl = doc.splitTextToSize(pdfSafe(o.title || tx("Tech cards")), W - 40); doc.text(tl, W / 2, y, { align: "center" }); y += tl.length * 11 + 2;
  if (o.kitchen) { doc.setFont("helvetica", "normal"); doc.setFontSize(14); doc.setTextColor(...MUTED); doc.text(pdfSafe(o.kitchen), W / 2, y, { align: "center" }); y += 10; }
  doc.setFont("helvetica", "normal"); doc.setFontSize(11); doc.setTextColor(...MUTED);
  doc.text(pdfSafe(list.length + " " + tx(list.length > 1 ? "tech cards" : "tech card") + " · " + (o.n ? tx("each for") + " " + por(o.n) : tx("portions as written")) + " · " + fmtD(now)), W / 2, y + 4, { align: "center" });
  doc.setFontSize(9); doc.text(pdfSafe(tx("Made with Toquebook (toquebook.app). Allergens come from the listed ingredients; check the labels of the products you buy.")), W / 2, 280, { align: "center", maxWidth: W - 40 });
  // contents pages are kept free, filled in once the cards know their pages
  const PER = 38, tocN = Math.ceil(list.length / PER), tocFirst = 2;
  for (let i = 0; i < tocN; i++) doc.addPage();
  const at: number[] = [];
  for (let i = 0; i < list.length; i++) {
    const r = list[i]; let d: Detail | null = null; try { d = await detail(r); } catch {}
    doc.addPage(); at.push(doc.getNumberOfPages());
    if (d) drawCard(doc, r, d, o.n || r.N, "", 278);
    else { doc.setFont("helvetica", "bold"); doc.setFontSize(16); doc.text(pdfSafe(rt(r)), M, 24); doc.setFont("helvetica", "normal"); doc.setFontSize(10); doc.text(pdfSafe(tx("This card did not load (no connection). Open it once in the app and make the book again.")), M, 34); }
    onProgress?.(i + 1);
  }
  for (let t = 0; t < tocN; t++) {
    doc.setPage(tocFirst + t); let yy = 22;
    doc.setFont("helvetica", "bold"); doc.setFontSize(16); doc.setTextColor(...INK); doc.text(pdfSafe(tx(t ? "Contents (continued)" : "Contents")), M, yy); yy += 10; doc.setFontSize(10);
    list.slice(t * PER, (t + 1) * PER).forEach((r, k) => {
      const i = t * PER + k; doc.setFont("helvetica", "normal"); doc.setTextColor(...INK);
      { let ln = i + 1 + ".  " + rt(r) + (r.s ? " · " + rs(r) : ""); while (doc.getTextWidth(pdfSafe(ln)) > W - 2 * M - 16 && ln.length > 20) ln = ln.slice(0, -2).trimEnd() + "…"; doc.text(pdfSafe(ln.replace(/……$/, "…")), M, yy); } doc.setFont("helvetica", "bold"); doc.text(String(at[i]), W - M, yy, { align: "right" });
      doc.setDrawColor(...LINE); doc.line(M, yy + 1.8, W - M, yy + 1.8); yy += 6.6;
    });
  }
  const N = doc.getNumberOfPages();
  for (let pg = 2; pg <= N; pg++) { doc.setPage(pg); doc.setFont("helvetica", "normal"); doc.setFontSize(8); doc.setTextColor(...MUTED); doc.text(pdfSafe((o.kitchen ? o.kitchen + " · " : "") + (o.title || tx("Tech cards"))), M, 291); doc.text(pg + " / " + N, W - M, 291, { align: "right" }); }
  return doc.output("arraybuffer") as ArrayBuffer;
}

export async function mxPdf() {
  const ds = orderDishes(); if (!ds.length) return null; const o = ord.v;
  const doc = await pdfDoc(true); const W = 297, M = 12, K = Object.keys(ALG).map(Number), cw = 13.2, dw = W - 2 * M - cw * K.length; let y = 14;
  doc.setFont("helvetica", "bold"); doc.setFontSize(15); doc.setTextColor(...INK); doc.text(pdfSafe(tx("Allergen matrix") + (o.name ? " - " + o.name : "")), M, y);
  doc.setFont("helvetica", "normal"); doc.setFontSize(9); doc.setTextColor(...MUTED); doc.text(pdfSafe((o.date ? fmtDay(o.date) + "   " : "") + tx("The 14 allergens (EU 1169/2011). X = contains, from the listed ingredients.")), M, y + 6); y += 14;
  const head = () => {
    doc.setFillColor(...BAND); doc.rect(M, y - 5, W - 2 * M, 16, "F"); doc.setFont("helvetica", "bold"); doc.setFontSize(8.5); doc.setTextColor(...INK); doc.text(pdfSafe(tx("Dish")), M + 2, y + 4);
    K.forEach((k, i) => { const x = M + dw + i * cw + cw / 2; doc.text(String(k), x, y, { align: "center" }); doc.setFont("helvetica", "normal"); doc.setFontSize(5.6); doc.text(doc.splitTextToSize(pdfSafe(tx(ALG[k])), cw - 1), x, y + 3.5, { align: "center" }); doc.setFont("helvetica", "bold"); doc.setFontSize(8.5); });
    y += 15; doc.setTextColor(...INK);
  };
  head();
  ds.forEach((r, ri) => {
    const ls = doc.splitTextToSize(pdfSafe(rt(r)), dw - 4), rh = Math.max(7, ls.length * 4 + 3); if (y + rh > 200) { doc.addPage(); y = 16; head(); }
    if (ri % 2) { doc.setFillColor(248, 249, 250); doc.rect(M, y - 4.5, W - 2 * M, rh, "F"); }
    doc.setFont("helvetica", "normal"); doc.setFontSize(9.5); doc.text(ls, M + 2, y);
    doc.setFont("helvetica", "bold"); doc.setTextColor(...ACC); K.forEach((k, i) => { if (r.algs.includes(k)) doc.text("X", M + dw + i * cw + cw / 2, y, { align: "center" }); }); doc.setTextColor(...INK);
    doc.setDrawColor(...LINE); doc.line(M, y - 4.5 + rh, W - M, y - 4.5 + rh); y += rh;
  });
  y += 6; if (y > 196) { doc.addPage(); y = 16; } doc.setFont("helvetica", "normal"); doc.setFontSize(8); doc.setTextColor(...MUTED);
  doc.text(pdfSafe(tx("Made with Toquebook (toquebook.app). Allergens come from the listed ingredients; always check the labels of the products you buy and cross-contact in your kitchen.")), M, y, { maxWidth: W - 2 * M });
  return doc.output("arraybuffer") as ArrayBuffer;
}

export async function prepPdf() {
  const P = await prepData(); if (!P.length) return null; const o = ord.v;
  const doc = await pdfDoc(); const W = 210, M = 14; let y = 16; const page = (h = 0) => { if (y + h > 284) { doc.addPage(); y = 16; } };
  doc.setFont("helvetica", "bold"); doc.setFontSize(16); doc.setTextColor(...INK); { const ls = doc.splitTextToSize(pdfSafe(tx("Prep plan") + (o.name ? " - " + o.name : "")), W - 2 * M); doc.text(ls, M, y); y += ls.length * 6.4 - 0.4; }
  doc.setFont("helvetica", "normal"); doc.setFontSize(9.5); doc.setTextColor(...MUTED); doc.text(pdfSafe([fmtDay(o.date) || tx("no date"), o.pax + " " + tx("guests"), tx("reserve") + " " + o.reserve + "%"].join("  |  ")), M, y); y += 8; doc.setTextColor(...INK);
  const plan = dayPlan(P);
  ([-2, -1, 0] as Day[]).forEach((dd) => {
    const T = plan.filter((x) => x.day === dd); if (!T.length) return;
    page(14); doc.setFillColor(...BAND); doc.rect(M, y - 4.5, W - 2 * M, 6.5, "F"); doc.setFont("helvetica", "bold"); doc.setFontSize(11); doc.setTextColor(...ACC);
    doc.text(pdfSafe(tx(DAY_NAME[dd]) + (dayDate(o.date, dd) ? "  |  " + dayDate(o.date, dd, dloc()) : "")), M + 2, y); doc.setTextColor(...INK); y += 7;
    T.forEach((x) => { doc.setFontSize(9.5); doc.setFont("helvetica", "normal");
      const ls = doc.splitTextToSize(pdfSafe(pn(x.dish) + " - " + tp(x.what) + (hrsText(x.hrs) ? " (" + tx("needs") + " " + hrsText(x.hrs) + ")" : "")), 150); page(1 + ls.length * 4); doc.rect(M + 2, y - 3, 3, 3); doc.text(ls, M + 8, y);
      doc.setFont("helvetica", "bold"); doc.text(pdfSafe(fmtG(x.g)), W - M - 2, y, { align: "right" }); y += 1 + ls.length * 4; });
    y += 4;
  });
  y += 4;
  const need = semiNeeds(P);
  if (need.size) {
    page(14); doc.setFont("helvetica", "bold"); doc.setFontSize(12.5); doc.text(pdfSafe(tx("Sub-recipes to make first")), M, y); y += 6; doc.setFontSize(9.5);
    need.forEach((g, id) => { const s = byId.get(id); if (!s) return; page(5); doc.setFont("helvetica", "normal"); doc.rect(M + 2, y - 3, 3, 3); doc.text(pdfSafe(rt(s)), M + 8, y, { maxWidth: 130 }); doc.setFont("helvetica", "bold"); doc.text(pdfSafe(fmtG(g)), W - M - 2, y, { align: "right" }); y += 5; });
    y += 5;
  }
  P.forEach(({ r, d, p }) => {
    const f = p / r.N, C = weighed(d); doc.setFont("helvetica", "bold"); doc.setFontSize(12.5); const nm = doc.splitTextToSize(pdfSafe(rt(r)), W - 2 * M);
    page(16 + nm.length * 5 + Math.min(4, C[0]?.[2].length || 0) * 5); doc.text(nm, M, y); y += nm.length * 5;
    doc.setFont("helvetica", "normal"); doc.setFontSize(9); doc.setTextColor(...MUTED); doc.text(pdfSafe(por(Math.round(p * 10) / 10) + (r.pg ? " x " + r.pg + " " + (r.pu || "g") : "")), M, y); doc.setTextColor(...INK); y += 5;
    C.forEach((c) => {
      page(12); doc.setFillColor(...BAND); doc.rect(M, y - 4, W - 2 * M, 5.6, "F"); doc.setFont("helvetica", "bold"); doc.setFontSize(9); doc.setTextColor(...ACC); doc.text(pdfSafe(headOf(headIn(d, c), Math.abs(f - 1) > 1e-6) || tx("Ingredients")), M + 2, y); doc.setTextColor(...INK); y += 5.5;
      c[2].forEach((x) => { const yl = isYield(x[0]); doc.setFont("helvetica", yl ? "italic" : "normal"); doc.setFontSize(9.5); const nm = doc.splitTextToSize(pdfSafe(yl ? tp(x[0]) : pn(x[0])), 130); page(1 + nm.length * 4); if (!yl) doc.rect(M + 2, y - 3, 3, 3); doc.text(nm, M + (yl ? 2 : 8), y); doc.setFont("helvetica", "bold"); doc.text(pdfSafe(typeof x[1] === "number" ? fmtG(x[1] * f) : String(x[1])), W - M - 2, y, { align: "right" }); y += 1 + nm.length * 4; });
      y += 1.5;
    });
    if (d?.st) { const ls = doc.splitTextToSize(pdfSafe(tx("Storage") + ": " + withF(storeIn(d))), W - 2 * M); page(ls.length * 4); doc.setFont("helvetica", "normal"); doc.setFontSize(8.5); doc.setTextColor(...MUTED); doc.text(ls, M, y); doc.setTextColor(...INK); y += ls.length * 4; }
    y += 5;
  });
  madeWith(doc);
  return doc.output("arraybuffer") as ArrayBuffer;
}

// the colours of kitchen day stickers, Sunday first (the same as --d0..--d6 in app.css); yellow and orange take dark letters
const DAY_RGB: [number, number, number][] = [[26, 28, 31], [31, 95, 168], [242, 194, 48], [196, 38, 46], [122, 75, 42], [47, 125, 59], [238, 138, 42]];
/** Labels for the boxes of My week: one per dish and evening, with the day as a coloured sticker, on the same A4 sheet. */
export async function weekLabelsPdf(B: Box[], start: string) {
  if (!B.length) return null;
  const doc = await pdfDoc(); const LW = 99.1, LH = 38.1, X0 = 4.65, Y0 = 15.15, GX = 2.5;
  B.forEach((b, i) => {
    const k = i % 14; if (i && !k) doc.addPage(); const x = X0 + (k % 2) * (LW + GX), y = Y0 + Math.floor(k / 2) * LH;
    doc.setDrawColor(...LINE); doc.roundedRect(x + 1, y + 1, LW - 2, LH - 2, 2, 2);
    const eat = dayOf(start, b.day), wd = eat.getDay(), TW = LW - 32, sx = x + LW - 14;
    doc.setFillColor(...DAY_RGB[wd]); doc.roundedRect(x + LW - 24, y + 4, 20, LH - 8, 1.5, 1.5, "F");
    if (wd === 2 || wd === 6) doc.setTextColor(...INK); else doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold"); doc.setFontSize(17); doc.text(eat.toLocaleDateString(dloc(), { weekday: "short" }), sx, y + 18, { align: "center" });
    doc.setFontSize(10); doc.text(eat.toLocaleDateString(dloc(), { day: "numeric", month: "short" }), sx, y + 25, { align: "center" });
    let ty = y + 8; doc.setTextColor(...INK); doc.setFontSize(12);
    const tl = doc.splitTextToSize(pdfSafe(plainName(b.r)[0]), TW).slice(0, 2); doc.text(tl, x + 4, ty); ty += tl.length * 4.8;
    doc.setFont("helvetica", "normal"); doc.setFontSize(8.5);
    doc.text(pdfSafe(`${tx("Cooked:")} ${fmtD(+dayOf(start, b.made))}   ${por(b.n)}`), x + 4, ty + 0.6); ty += 4.4;
    { const ls = doc.splitTextToSize(pdfSafe(tx(b.how === "freezer" ? "Freezer. Thaw in the fridge the day before" : "Fridge") + (b.how === "freezer" ? "" : ", " + withF("0–4 °C"))), TW); doc.text(ls, x + 4, ty + 0.6); ty += 1 + ls.length * 3.6; }
    doc.setFontSize(7.8); doc.setTextColor(...WARN); doc.text(doc.splitTextToSize(pdfSafe(tx("Allergens:") + " " + algText(b.r.algs, "none of the 14")), TW).slice(0, 2), x + 4, ty + 0.6); doc.setTextColor(...INK);
  });
  return doc.output("arraybuffer") as ArrayBuffer;
}

/** Labels for an A4 sheet of 14 (2 x 7, 99.1 x 38.1 mm, Avery L7163 and the like). */
export async function labelsPdf() {
  const P = await prepData(); if (!P.length) return null;
  const doc = await pdfDoc(); const L: { t: string; c: string; q: number; sh: ReturnType<typeof shelf>; al: string }[] = []; const now = Date.now();
  P.forEach(({ r, d, p }) => {
    const f = p / r.N, sh = shelf(d?.st), al = algText(r.algs, "none of the 14");
    const C = weighed(d), comps: Detail["c"] = C.length ? C : [["", [], [], []]];
    comps.forEach((c) => {
      const yl = c[2].find((x) => isYield(x[0])); let tot = 0; c[2].forEach((x) => { if (typeof x[1] === "number" && !isYield(x[0])) tot += x[1]; });
      const q = yl && typeof yl[1] === "number" ? yl[1] * f : tot * f;
      L.push({ t: rt(r), c: comps.length > 1 ? headOf(headIn(d, c), Math.abs(f - 1) > 1e-6) : "", q, sh, al });
    });
  });
  const LW = 99.1, LH = 38.1, X0 = 4.65, Y0 = 15.15, GX = 2.5;
  L.forEach((l, i) => {
    const k = i % 14; if (i && !k) doc.addPage(); const x = X0 + (k % 2) * (LW + GX), y = Y0 + Math.floor(k / 2) * LH;
    doc.setDrawColor(...LINE); doc.roundedRect(x + 1, y + 1, LW - 2, LH - 2, 2, 2);
    let ty = y + 7; doc.setTextColor(...INK); doc.setFont("helvetica", "bold"); doc.setFontSize(11);
    const tl = doc.splitTextToSize(pdfSafe(l.t), LW - 8).slice(0, l.c ? 1 : 2); doc.text(tl, x + 4, ty); ty += tl.length * 4.4;
    if (l.c) { doc.setFont("helvetica", "normal"); doc.setFontSize(9); doc.text(doc.splitTextToSize(pdfSafe(l.c), LW - 8)[0], x + 4, ty); ty += 4.2; }
    doc.setFont("helvetica", "normal"); doc.setFontSize(8.5);
    doc.text(pdfSafe(tx("Made:") + " " + fmtD(now) + "     " + tx("By") + ": ____________" + (l.q > 0 ? "     " + tx("Qty") + ": " + fmtG(l.q) : "")), x + 4, ty + 0.6); ty += 4.6;
    doc.setFont("helvetica", "bold"); doc.text(pdfSafe(tx("Use by") + ": " + (l.sh.ms != null ? fmtD(now + l.sh.ms, l.sh.ms < 48 * 36e5 && l.sh.ms > 0) + "  (" + tp(l.sh.txt) + ")" : "______________")), x + 4, ty + 0.6); ty += 4.6;
    doc.setFont("helvetica", "normal"); if (l.sh.temp) { doc.text(pdfSafe(tx("Store:") + " " + withF(l.sh.temp)), x + 4, ty + 0.6); ty += 4.4; }
    doc.setFontSize(7.8); doc.setTextColor(...WARN); doc.text(doc.splitTextToSize(pdfSafe(tx("Allergens:") + " " + l.al), LW - 8).slice(0, 2), x + 4, ty + 0.6); doc.setTextColor(...INK);
  });
  return doc.output("arraybuffer") as ArrayBuffer;
}

function svcIngr(d: Detail | null) {
  const seen = new Set<string>(), out: string[] = [];
  (d?.c || []).forEach((c) => c[2].forEach((x) => {
    const n = String(x[0]).trim(); if (!n || /^(cooked |total )?yield/i.test(n) || /\([A-Z]\)\s*$/.test(n) || /^(water|ice|salt)\b/i.test(n)) return;
    const base = pn(n).replace(/\s*\([^)]*\)/g, "").split(",")[0]; const k = fold(base); if (seen.has(k)) return; seen.add(k); out.push(base.trim());
  }));
  return out;
}
function svcCard(doc: any, r: Recipe, d: Detail | null, top: number) {
  const W = 210, M = 16, H = 148.5; let y = top + 16;
  doc.setTextColor(...ACC); doc.setFont("helvetica", "bold"); doc.setFontSize(8.5); doc.text(folderText(r), M, y); y += 8;
  doc.setTextColor(...INK); doc.setFontSize(20); const tl = doc.splitTextToSize(pdfSafe(rt(r)), W - 2 * M).slice(0, 2); doc.text(tl, M, y); y += tl.length * 7.5;
  if (r.s) { doc.setFont("helvetica", "normal"); doc.setFontSize(11); doc.setTextColor(...MUTED); const sl = doc.splitTextToSize(pdfSafe(rs(r)), W - 2 * M).slice(0, 2); doc.text(sl, M, y); y += sl.length * 5 + 1; }
  doc.setFont("helvetica", "normal"); doc.setFontSize(10); doc.setTextColor(...INK);
  const facts = [r.diet === 2 ? tx("Vegan") : r.diet === 1 ? tx("Vegetarian") : "", r.pg ? tx("Portion") + " " + r.pg + " " + (r.pu || "g") : "", r.kcal ? r.kcal + " " + tx("kcal per portion") : ""].filter(Boolean).join("   |   ");
  if (facts) { doc.text(pdfSafe(facts), M, y + 1); y += 8; }
  const has = r.algs.length > 0, al = algText(r.algs, "None of the 14 allergens in the ingredients here. Check the labels of bought products.");
  if (has) doc.setFillColor(252, 233, 222); else doc.setFillColor(226, 241, 231);
  const al2 = doc.splitTextToSize(pdfSafe(al), W - 2 * M - 8); const bh = 8 + al2.length * 5.6; doc.roundedRect(M, y - 2, W - 2 * M, bh, 2.5, 2.5, "F");
  doc.setFont("helvetica", "bold"); doc.setFontSize(8.5); if (has) doc.setTextColor(...ACC); else doc.setTextColor(46, 125, 79); doc.text(pdfSafe(tx("Allergens").toUpperCase()), M + 4, y + 3.4); doc.setFontSize(12.5); doc.text(al2, M + 4, y + 9.2); y += bh + 5;
  const ing = svcIngr(d);
  if (ing.length) { doc.setTextColor(...INK); doc.setFont("helvetica", "bold"); doc.setFontSize(8.5); doc.text(pdfSafe(tx("Contains").toUpperCase()), M, y); y += 4.6; doc.setFont("helvetica", "normal"); doc.setFontSize(10); const il = doc.splitTextToSize(pdfSafe(ing.join(", ")), W - 2 * M); const room = Math.max(1, Math.floor((top + H - 34 - y) / 4.6)); doc.text(il.slice(0, room), M, y); y += Math.min(il.length, room) * 4.6 + 3; }
  doc.setFont("helvetica", "bold"); doc.setFontSize(8.5); doc.setTextColor(...INK); const ny = Math.max(y + 2, top + H - 28); doc.text(pdfSafe(tx("Notes for service").toUpperCase()), M, ny); doc.setDrawColor(...LINE); [0, 1].forEach((i) => doc.line(M, ny + 7 + i * 7, W - M, ny + 7 + i * 7));
  doc.setFont("helvetica", "normal"); doc.setFontSize(7); doc.setTextColor(...MUTED); doc.text(pdfSafe(tx("Allergens from the listed ingredients. Ask the kitchen about cross-contact.") + " " + tx("Made with Toquebook") + " (toquebook.app)."), M, top + H - 6);
}
/** Front-of-house cards, two per A4 page. */
export async function svcPdf(list: Recipe[]) {
  if (!list.length) return null; const doc = await pdfDoc();
  for (let i = 0; i < list.length; i++) {
    const r = list[i]; let d: Detail | null = null; try { d = await detail(r); } catch {}
    if (i && i % 2 === 0) doc.addPage(); const top = i % 2 ? 148.5 : 0;
    if (i % 2) { doc.setDrawColor(190, 190, 190); doc.setLineDashPattern([2, 2], 0); doc.line(8, 148.5, 202, 148.5); doc.setLineDashPattern([], 0); }
    svcCard(doc, r, d, top);
  }
  return doc.output("arraybuffer") as ArrayBuffer;
}

// ---- Grab & Go / PPDS label (analysis 10.12 item 15) ----
// UK "Natasha's law" style: name, every ingredient in descending weight, allergens in bold inside the list,
// compound preps (linked prep cards) with their own ingredients in brackets.
type Tok = { t: string; b: boolean };
const labelName = (n: string) => n.replace(/\s*\([^)]*\)/g, "").split(",")[0].replace(/\s+/g, " ").trim();
async function ppdsIngr(d: Detail | null, depth = 0): Promise<Tok[][]> {
  const { guessAlgs } = await import("./allergenWords");
  const m = new Map<string, { n: string; g: number; raw: string }>(), order: string[] = [];
  (d?.c || []).forEach((c) => c[2].forEach((x) => {
    const raw = String(x[0]).trim(); if (!raw || isYield(raw) || /^total\b/i.test(raw) || /\([A-Z]\)\s*$/.test(raw)) return;
    const n = labelName(pn(raw)); if (!n) return; const k = fold(n);
    const g = typeof x[1] === "number" ? x[1] : 0;
    const o = m.get(k); if (o) o.g += g; else { m.set(k, { n, g, raw }); order.push(k); }
  }));
  const list = order.map((k) => m.get(k)!).sort((a, b) => b.g - a.g);
  const out: Tok[][] = [];
  for (const it of list) {
    const toks: Tok[] = [{ t: it.n, b: guessAlgs([it.raw]).length > 0 }];
    const id = depth ? "" : d?.li?.[it.raw]; const pr = id ? byId.get(id) : undefined;
    if (pr) {
      let pd: Detail | null = null; try { pd = await detail(pr); } catch { /* offline: name only */ }
      const sub = pd ? await ppdsIngr(pd, 1) : [];
      if (sub.length) { toks.push({ t: " (", b: false }); sub.forEach((s, i) => { toks.push(...s); if (i < sub.length - 1) toks.push({ t: ", ", b: false }); }); toks.push({ t: ")", b: false }); }
    }
    out.push(toks);
  }
  return out;
}
/** Lay out mixed bold/normal words; returns lines of tokens. */
function wrapToks(doc: any, toks: Tok[], w: number, fs: number) {
  const words: Tok[] = []; toks.forEach((t) => t.t.split(/(?<= )/).forEach((p) => p && words.push({ t: pdfSafe(p), b: t.b })));
  const lines: Tok[][] = [[]]; let x = 0; doc.setFontSize(fs);
  for (const wd of words) {
    doc.setFont("helvetica", wd.b ? "bold" : "normal"); const ww = doc.getTextWidth(wd.t);
    if (x + ww > w && x > 0 && wd.t.trim()) { lines.push([]); x = 0; }
    lines[lines.length - 1].push(wd); x += ww;
  }
  return lines;
}
export async function ppdsPdf(r: Recipe, d: Detail | null, n: number, o: { kitchen?: string; days?: number } = {}) {
  const doc = await pdfDoc(); const now = Date.now();
  const ing = await ppdsIngr(d); const toks: Tok[] = [{ t: tx("Ingredients") + ": ", b: true }];
  ing.forEach((s, i) => { toks.push(...s); toks.push({ t: i < ing.length - 1 ? ", " : ".", b: false }); });
  const al = algText(r.algs, "");
  const sh = shelf(d?.st), useMs = o.days ? o.days * 864e5 : sh.ms;
  const LW = 99.1, LH = 67.7, X0 = 4.65, Y0 = 13.1, W = LW - 8;
  // shrink the list until it fits one label (two label slots if it never does)
  let fs = 8, lines = wrapToks(doc, toks, W, fs); const room = (h: number, f: number) => Math.floor((h - 30) / (f * 0.42));
  while (lines.length > room(LH, fs) && fs > 6.5) { fs -= 0.5; lines = wrapToks(doc, toks, W, fs); }
  const slots = lines.length > room(LH, fs) ? 2 : 1, H = LH * slots;
  const count = Math.max(1, Math.min(64, Math.round(n)));
  for (let i = 0; i < count; i++) {
    const k = (i * slots) % 8; if (i && k === 0) doc.addPage();
    const x = X0 + (k % 2) * (LW + 2.5), y = Y0 + Math.floor(k / 2) * LH;
    doc.setDrawColor(...LINE); doc.roundedRect(x + 1, y + 1, LW - 2, H - 2, 2, 2);
    let ty = y + 7; doc.setTextColor(...INK); doc.setFont("helvetica", "bold"); doc.setFontSize(11);
    const tl = doc.splitTextToSize(pdfSafe(rt(r)), W).slice(0, 2); doc.text(tl, x + 4, ty); ty += tl.length * 4.4;
    const lh = fs * 0.42; doc.setFontSize(fs);
    lines.slice(0, room(H, fs)).forEach((ln) => { let lx = x + 4; ln.forEach((wd) => { doc.setFont("helvetica", wd.b ? "bold" : "normal"); doc.text(wd.t, lx, ty); lx += doc.getTextWidth(wd.t); }); ty += lh; });
    ty += 1; doc.setFontSize(7.5); doc.setFont("helvetica", "bold"); doc.setTextColor(...WARN);
    const all = doc.splitTextToSize(pdfSafe(al ? tx("Allergens: see ingredients in bold") + " (" + al + ")" : tx("No allergens from the list of 14 in the recipe")), W).slice(0, 2); doc.text(all, x + 4, ty); ty += all.length * 3.3;
    doc.setTextColor(...INK); doc.setFont("helvetica", "normal"); doc.setFontSize(7.5);
    const by = y + H - 11.5;
    doc.text(pdfSafe((r.pg ? tx("Net") + " " + r.pg + " " + (r.pu || "g") + "   " : "") + (r.kcal ? r.kcal + " kcal   " : "") + tx("Made:") + " " + fmtD(now) + (sh.temp ? "   " + tx("Store:") + " " + withF(sh.temp) : "")), x + 4, by);
    doc.setFont("helvetica", "bold"); doc.text(pdfSafe(tx("Use by") + ": " + (useMs != null && useMs > 0 ? fmtD(now + useMs, useMs < 48 * 36e5) : "______________")), x + 4, by + 3.6);
    doc.setFont("helvetica", "normal"); doc.setFontSize(6.5); doc.setTextColor(...MUTED);
    doc.text(pdfSafe((o.kitchen ? o.kitchen + " · " : "") + tx("Made in a kitchen that handles all 14 allergens.")), x + 4, by + 7);
  }
  return doc.output("arraybuffer") as ArrayBuffer;
}
