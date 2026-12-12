// Printables for teachers and chefs (Learn item 28): a lesson as an A4 handout, a worksheet with an answer key,
// a paper test with an answer key (module test or class exam, the same questions as on the phone) and a wall chart
// of a lesson's tables. Our own text and drawings: the SVG diagrams are drawn into the PDF as pictures.
import { pdfDoc, pdfSafe } from "./files";
import { LD, loadLesson, modQs, type Lesson, type Module, type Q, type Table } from "./learn";
import { ART } from "./learnArt";
import { STEPS } from "./learnSteps";
import { withF } from "./region";
import { shuf } from "./learnProgress.svelte";

type Doc = Awaited<ReturnType<typeof pdfDoc>>;
const INK: [number, number, number] = [20, 23, 27], MUT: [number, number, number] = [96, 104, 114], ACC: [number, number, number] = [194, 65, 12];
const ABC = "abcdefgh";

/** A page writer: margins, the running y, page breaks with a footer and page numbers. */
function writer(doc: Doc, land = false) {
  const W = land ? 297 : 210, H = land ? 210 : 297, X = 16, R = W - 16;
  const o = {
    doc, W, H, X, R, y: 18, foot: "Toquebook · app.toquebook.app · free to print and copy for kitchen training",
    color(c: [number, number, number]) { doc.setTextColor(c[0], c[1], c[2]); },
    font(sz: number, bold = false, c = INK) { doc.setFont("helvetica", bold ? "bold" : "normal"); doc.setFontSize(sz); o.color(c); },
    need(h: number) { if (o.y + h > H - 16) { doc.addPage(); o.y = 18; } },
    /** Wrapped text; returns the height used. */
    text(t: string, sz = 10.5, bold = false, c = INK, x = X, w = R - X, lh = 0.43) {
      o.font(sz, bold, c); const ls = doc.splitTextToSize(pdfSafe(withF(t)), w) as string[], h = sz * lh;
      for (const l of ls) { o.need(h); doc.text(l, x, o.y); o.y += h; } return ls.length * h;
    },
    head(t: string) { o.need(16); o.y += 3; o.font(12.5, true); doc.text(pdfSafe(t), X, o.y); doc.setDrawColor(ACC[0], ACC[1], ACC[2]); doc.setLineWidth(0.6); doc.line(X, o.y + 1.8, X + 12, o.y + 1.8); o.y += 7.5; },
    bullet(t: string, mark = "•", sz = 10.5) {
      o.font(sz); const ls = doc.splitTextToSize(pdfSafe(withF(t)), R - X - 7) as string[], h = sz * 0.43; o.need(h * Math.min(2, ls.length));
      // "box": an empty tick box drawn as a square (the PDF font has no ballot box)
      if (mark === "box") { doc.setDrawColor(120, 126, 134); doc.setLineWidth(0.3); doc.rect(X + 0.6, o.y - 3, 3.2, 3.2); } else { o.font(sz, true, ACC); doc.text(mark, X + 1, o.y); } o.font(sz); for (const l of ls) { o.need(h); doc.text(l, X + 7, o.y); o.y += h; } o.y += 1.4; },
    line(x1 = X, x2 = R) { doc.setDrawColor(200, 204, 209); doc.setLineWidth(0.25); doc.line(x1, o.y, x2, o.y); },
    /** Dark band on top of the first page. */
    band(kicker: string, title: string, sub = "") {
      const h = sub ? 40 : 32; doc.setFillColor(INK[0], INK[1], INK[2]); doc.rect(0, 0, W, h, "F");
      o.font(8.5, true, [255, 154, 92]); doc.text(pdfSafe(kicker.toUpperCase()), X, 12);
      o.font(land ? 24 : 19, true, [255, 255, 255]); doc.text((doc.splitTextToSize(pdfSafe(title), R - X) as string[])[0], X, 23);
      if (sub) { o.font(10, false, [205, 210, 216]); doc.text((doc.splitTextToSize(pdfSafe(withF(sub)), R - X) as string[]).slice(0, 2), X, 30.5); }
      o.y = h + 10;
    },
    /** Name, class, date (and score) lines for a sheet a student fills in. */
    who(score = false) {
      o.font(10, false, MUT); const f = score ? ["Name", "Class", "Date", "Score"] : ["Name", "Class", "Date"], w = (R - X) / f.length;
      f.forEach((k, i) => { doc.text(k, X + i * w, o.y); doc.setDrawColor(150, 156, 163); doc.setLineWidth(0.3); doc.line(X + i * w + doc.getTextWidth(k) + 2, o.y + 0.8, X + (i + 1) * w - 5, o.y + 0.8); });
      o.y += 10;
    },
    finish() {
      const n = doc.getNumberOfPages();
      for (let i = 1; i <= n; i++) { doc.setPage(i); o.font(7.5, false, MUT); doc.text(pdfSafe(o.foot), X, H - 8); doc.text(i + " / " + n, R, H - 8, { align: "right" }); }
      return doc.output("arraybuffer") as ArrayBuffer;
    },
  };
  return o;
}
type Wr = ReturnType<typeof writer>;

/** A table with columns sized to their text; header row shaded; blank: only the first column is filled (a worksheet). */
function table(w: Wr, tb: Table, o: { sz?: number; blank?: boolean } = {}) {
  const { doc, X, R } = w, sz = o.sz || 9.5, lh = sz * 0.42, pad = 2;
  const rows = tb.r.map((r) => r.map((c) => pdfSafe(withF(String(c ?? ""))))), hd = (tb.h || []).some(Boolean) ? tb.h.map((h) => pdfSafe(h || "")) : null;
  const nc = Math.max(hd?.length || 0, ...rows.map((r) => r.length)); if (!nc) return;
  // each column is at least as wide as its longest word; the rest of the width goes by the length of the text
  const longest = (c: string) => Math.max(0, ...c.split("\n").map((x) => x.length));
  const len = Array.from({ length: nc }, (_, i) => Math.max(4, ...(hd ? [hd[i]?.length || 0] : []), ...rows.map((r) => Math.min(60, longest(r[i] || "")))));
  w.font(sz, true); const minW = Array.from({ length: nc }, (_, i) => Math.min(60, Math.max(...[hd?.[i] || "", ...rows.map((r) => r[i] || "")].flatMap((c) => c.split(/\s+/)).map((x) => doc.getTextWidth(x))) + pad * 2 + 1));
  const free = Math.max(0, R - X - minW.reduce((a, b) => a + b, 0)), tot = len.reduce((a, b) => a + b, 0), cw = len.map((l, i) => minW[i] + (l / tot) * free);
  const k = (R - X) / cw.reduce((a, b) => a + b, 0); for (let i = 0; i < nc; i++) cw[i] *= k;
  if (tb.c) { w.need(14); w.text(tb.c, sz + 0.5, true, MUT); w.y += 1; }
  const draw = (cells: string[], head: boolean, empty: boolean) => {
    w.font(sz, head); const lines = cells.map((c, i) => (empty && i > 0 ? [""] : (doc.splitTextToSize(c || "", cw[i] - pad * 2) as string[])));
    const h = Math.max(...lines.map((l) => l.length)) * lh + pad * 2 + (empty ? 3 : 0); w.need(h);
    let x = X; doc.setDrawColor(200, 204, 209); doc.setLineWidth(0.25);
    if (head) { doc.setFillColor(238, 240, 243); doc.rect(X, w.y, R - X, h, "F"); }
    lines.forEach((l, i) => { w.font(sz, head || i === 0, head ? MUT : INK); doc.text(l, x + pad, w.y + pad + sz * 0.33); doc.rect(x, w.y, cw[i], h); x += cw[i]; });
    w.y += h;
  };
  if (hd) draw(Array.from({ length: nc }, (_, i) => hd[i] || ""), true, false);
  for (const r of rows) draw(Array.from({ length: nc }, (_, i) => r[i] || ""), false, !!o.blank);
  w.y += 5;
}

/** The lesson's diagrams as pictures: each SVG drawn on a canvas (white ground), with its caption text. */
async function pictures(html: string) {
  const box = document.createElement("div"); box.innerHTML = html;
  const cap = box.querySelector("figcaption"), title = cap?.querySelector("b")?.textContent || "", sub = cap?.querySelector("small")?.textContent || "";
  const steps = [...box.querySelectorAll(".sgr li")];
  const frames = steps.length ? steps.map((li) => ({ svg: li.querySelector("svg, img") as SVGSVGElement | HTMLImageElement, c: li.querySelector("span")?.textContent?.replace(/^\d+/, "").trim() || "" })) : [...box.querySelectorAll("svg")].map((svg) => ({ svg, c: "" }));
  const out: { u: string; ar: number; c: string }[] = [];
  for (const f of frames) { const p = await png(f.svg); if (p) out.push({ ...p, c: f.c }); }
  const note = [...box.querySelectorAll(".lcap")].map((e) => e.textContent || "").join(" ");
  return { title, sub, steps: !!steps.length, out, note };
}
async function png(svg: SVGSVGElement | HTMLImageElement | null, px = 1100) {
  if (!svg) return null;
  if (svg instanceof HTMLImageElement) { // a photo step: drawn as it is
    try {
      const img = new Image(); await new Promise((ok, no) => { img.onload = ok; img.onerror = no; img.src = svg.src; });
      const ar = img.naturalHeight / img.naturalWidth, cv = document.createElement("canvas"); cv.width = Math.min(px, img.naturalWidth); cv.height = Math.round(cv.width * ar);
      cv.getContext("2d")!.drawImage(img, 0, 0, cv.width, cv.height); return { u: cv.toDataURL("image/jpeg", 0.88), ar };
    } catch { return null; }
  }
  const vb = (svg.getAttribute("viewBox") || "").split(/[\s,]+/).map(Number), ar = vb.length === 4 && vb[2] ? vb[3] / vb[2] : 0.75;
  const c = svg.cloneNode(true) as SVGSVGElement; c.setAttribute("xmlns", "http://www.w3.org/2000/svg"); c.setAttribute("width", String(px)); c.setAttribute("height", String(Math.round(px * ar)));
  c.insertAdjacentHTML("afterbegin", "<style>text{font-family:Helvetica,Arial,sans-serif}</style>");
  try {
    const img = new Image(); await new Promise((ok, no) => { img.onload = ok; img.onerror = no; img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(c)); });
    const cv = document.createElement("canvas"); cv.width = px; cv.height = Math.round(px * ar); const x = cv.getContext("2d")!;
    x.fillStyle = "#fff"; x.fillRect(0, 0, cv.width, cv.height); x.drawImage(img, 0, 0, cv.width, cv.height);
    return { u: cv.toDataURL("image/jpeg", 0.9), ar };
  } catch { return null; }
}
async function drawPictures(w: Wr, l: Lesson) {
  for (const f of [ART[l.id], STEPS[l.id]]) {
    if (!f) continue; const p = await pictures(f()); if (!p.out.length) continue;
    w.need(28); w.y += 4; if (p.title) w.text(p.title, 11, true); if (p.sub) w.text(p.sub, 9, false, MUT); w.y += 2;
    if (p.steps) { // step strip: four frames across, caption under each
      const n = Math.min(4, p.out.length), gap = 4, cw = (w.R - w.X - gap * (n - 1)) / n;
      for (let i = 0; i < p.out.length; i += n) {
        const row = p.out.slice(i, i + n), ih = cw * row[0].ar; w.font(8.5);
        const caps = row.map((f) => w.doc.splitTextToSize(pdfSafe(withF(f.c)), cw) as string[]), ch = Math.max(...caps.map((c) => c.length)) * 3.7;
        w.need(ih + ch + 6);
        row.forEach((f, k) => { const x = w.X + k * (cw + gap); w.doc.addImage(f.u, "JPEG", x, w.y, cw, cw * f.ar); w.font(8.5, true, ACC); w.doc.text(String(i + k + 1), x, w.y + ih + 4.2); w.font(8.5); w.doc.text(caps[k], x + 4, w.y + ih + 4.2); });
        w.y += ih + ch + 6;
      }
    } else for (const f of p.out) { const iw = Math.min(w.R - w.X, 150), ih = iw * f.ar; w.need(ih + 4); w.doc.addImage(f.u, "JPEG", w.X + (w.R - w.X - iw) / 2, w.y, iw, ih); w.y += ih + 4; }
    if (p.note) w.text(p.note, 9, false, MUT);
    w.y += 4;
  }
}
const where = (l: Lesson) => { const e = LD.byL.get(l.id)!; return { m: e.m, n: e.li + 1 }; };

/** The lesson on A4: key line, points, diagrams, tables, mistakes, the In depth layer and the station task. */
export async function handoutPdf(l: Lesson) {
  await loadLesson(l.id);
  const w = writer(await pdfDoc()), { m, n } = where(l);
  w.band(`Toquebook · Module ${m.n} · Lesson ${n}`, l.t, l.k);
  if (l.p?.length) { w.head("Key points"); for (const p of l.p) w.bullet(p); }
  await drawPictures(w, l);
  for (const tb of l.tb || []) table(w, tb);
  if (l.x?.length) { w.head("Common mistakes"); for (const x of l.x) w.bullet(x, "×"); }
  if (l.d) {
    w.head("Why it works"); w.text(l.d.w); w.y += 3;
    w.head("Step by step"); l.d.s.forEach((s, i) => w.bullet(s, i + 1 + "."));
    w.head("Example with numbers"); w.text(l.d.e); w.y += 3;
    w.head("Control points"); for (const c of l.d.c) w.bullet(c, "•");
  }
  if (l.pr) { w.head("Station practice"); w.text(l.pr.t, 10.5, true); w.y += 1.5; for (const c of l.pr.c) w.bullet(c, "box"); }
  return w.finish();
}

/** A worksheet: questions with boxes, a table to complete, the station checklist with a sign-off line; answer key on the last page. */
export async function worksheetPdf(l: Lesson) {
  await loadLesson(l.id);
  const w = writer(await pdfDoc()), { m, n } = where(l);
  w.band(`Worksheet · Module ${m.n} · Lesson ${n}`, l.t); w.who();
  w.text(l.k, 10, false, MUT); w.y += 3;
  const qs: Q[] = (l.lq || []).map((x, j) => ({ k: "l:" + l.id + ":" + j, m, l, x }));
  const keys: string[] = [];
  if (qs.length) {
    w.head("A. Tick the right answer");
    qs.forEach((q, i) => { keys.push(question(w, q, i, l.id + i)); });
  }
  const tb = (l.tb || []).find((t) => t.r.length >= 3 && t.r[0].length >= 2);
  if (tb) { w.head("B. Complete the table"); w.text("Fill in the empty cells from memory, then check with the lesson.", 9.5, false, MUT); w.y += 2; table(w, tb, { blank: true }); }
  w.head((tb ? "C" : "B") + ". In your own words"); w.text("Why does this matter on a busy service? Give one example from your kitchen.", 10); w.y += 3;
  for (let i = 0; i < 5; i++) { w.need(9); w.y += 7; w.line(); }
  w.y += 6;
  if (l.pr) {
    w.head((tb ? "D" : "C") + ". Station practice"); w.text(l.pr.t, 10.5, true); w.y += 1.5;
    for (const c of l.pr.c) w.bullet(c, "box");
    w.y += 4; w.need(14); w.font(10, false, MUT); w.doc.text("Checked by", w.X, w.y); w.doc.text("Signature", w.X + 75, w.y); w.doc.text("Date", w.X + 135, w.y);
    w.doc.setDrawColor(150, 156, 163); w.doc.line(w.X + 22, w.y + 0.8, w.X + 70, w.y + 0.8); w.doc.line(w.X + 93, w.y + 0.8, w.X + 130, w.y + 0.8); w.doc.line(w.X + 144, w.y + 0.8, w.R, w.y + 0.8); w.y += 8;
  }
  if (keys.length || tb) {
    w.doc.addPage(); w.y = 18; w.head("Answer key · for the teacher"); w.text(l.t, 10, true, MUT); w.y += 2;
    keys.forEach((k, i) => w.bullet(k, i + 1 + "."));
    if (tb) { w.y += 3; table(w, tb, { sz: 8.5 }); }
  }
  return w.finish();
}
/** One multiple-choice question with a)–d) boxes; returns the answer for the key. */
function question(w: Wr, q: Q, i: number, seed: string) {
  const o = shuf(q.x[1].length, seed); w.need(22);
  w.font(10.5, true); const ls = w.doc.splitTextToSize(pdfSafe(withF(q.x[0])), w.R - w.X - 8) as string[];
  w.doc.text(i + 1 + ".", w.X, w.y); for (const l of ls) { w.doc.text(l, w.X + 8, w.y); w.y += 4.6; }
  o.forEach((j, k) => { w.font(10); const t = w.doc.splitTextToSize(pdfSafe(withF(q.x[1][j])), w.R - w.X - 22) as string[]; w.need(t.length * 4.4 + 1);
    w.doc.setDrawColor(120, 126, 134); w.doc.setLineWidth(0.3); w.doc.rect(w.X + 9, w.y - 3, 3.2, 3.2); w.doc.text(ABC[k] + ")", w.X + 14, w.y); w.doc.text(t, w.X + 20, w.y); w.y += t.length * 4.4 + 0.8; });
  w.y += 3;
  const a = o.indexOf(q.x[2]); return ABC[a] + ") " + withF(q.x[1][q.x[2]]);
}

/** A paper test: the module's questions (or a class exam's), name/class/date/score lines, and the answer key on the last page. */
export async function paperTestPdf(title: string, kicker: string, qs: Q[], seed: string, minutes = 0) {
  const w = writer(await pdfDoc());
  w.band(kicker, title, `${qs.length} questions${minutes ? " · " + minutes + " minutes" : ""} · pass mark 80% · tick one answer for each question`); w.who(true);
  const keys = qs.map((q, i) => question(w, q, i, seed + ":" + q.k));
  w.doc.addPage(); w.y = 18; w.head("Answer key · for the teacher"); w.text(title, 10, true, MUT); w.y += 3;
  // a short grid first (quick marking), then the answers in words
  const per = 10, cw = (w.R - w.X) / per; w.font(10);
  keys.forEach((k, i) => { if (i % per === 0) { w.need(8); if (i) w.y += 7; } w.font(10, true); w.doc.text(`${i + 1} ${k[0]}`, w.X + (i % per) * cw, w.y); });
  w.y += 12; keys.forEach((k, i) => w.bullet(k, i + 1 + ".", 9.5));
  w.y += 2; w.text(`Pass mark: ${Math.ceil(qs.length * 0.8)} of ${qs.length} correct (80%).`, 10, true);
  return w.finish();
}
export const moduleTestPdf = (m: Module) => {
  // the whole question bank of the module, in a fixed order for this print
  const qs = modQs(m), o = shuf(qs.length, "paper:" + m.id).map((i) => qs[i]).slice(0, 30);
  return paperTestPdf(`Module ${m.n}: ${m.t}`, "Toquebook · Module test", o, m.id);
};

/** A wall chart: the lesson's tables large on A4 landscape, for the station wall. */
export async function wallPdf(l: Lesson) {
  const w = writer(await pdfDoc(true), true), { m } = where(l);
  w.band(`Toquebook · Module ${m.n} · ${m.t}`, l.t, l.k);
  for (const tb of l.tb || []) table(w, tb, { sz: 12 });
  w.foot = "Toquebook · app.toquebook.app · check against your kitchen's own HACCP plan";
  return w.finish();
}

/** The syllabus map on A4: each programme, its units and the Toquebook modules that teach their topics. */
export async function syllabusPdf() {
  const w = writer(await pdfDoc());
  w.band("Toquebook · For teachers and schools", "Syllabus map", "Where the topics of each unit are taught in Toquebook: City & Guilds Level 2 and 3, the Commis chef standard and CAP Cuisine.");
  const mod = (id: string) => LD.mods.find((m) => m.id === id);
  LD.syl.forEach((p, i) => {
    if (i) { w.doc.addPage(); w.y = 18; }
    w.head(p.t); w.text(p.s, 9.5, false, MUT); w.y += 3;
    table(w, { c: "", h: ["Unit", "Topic", "Toquebook modules", "Covered"], r: p.u.map((u) => [u[0], u[1], u[2].map((id) => { const m = mod(id); return m ? m.n + ". " + m.t : ""; }).filter(Boolean).join("\n"), u[3] ? "Yes" : "Partly: " + u[4]]) }, { sz: 8.5 });
  });
  w.y += 2; w.text("Toquebook is not accredited by City & Guilds, Skills England or the French Ministry of Education. The map shows where the topics of each unit are taught; it does not replace the official specification or its assessments.", 8.5, false, MUT);
  return w.finish();
}
