// Files: safe names, saving through the Android bridge or a download, and the PDF library (loaded on first use).
import { toast } from "./ui.svelte";
import { win } from "./review";
import { iso } from "./week";
import { t as tx, dloc } from "./i18n.svelte";

const CYR: Record<string, string> = { "а": "a", "б": "b", "в": "v", "г": "g", "д": "d", "е": "e", "ё": "yo", "ж": "zh", "з": "z", "и": "i", "й": "y", "к": "k", "л": "l", "м": "m", "н": "n", "о": "o", "п": "p", "р": "r", "с": "s", "т": "t", "у": "u", "ф": "f", "х": "h", "ц": "ts", "ч": "ch", "ш": "sh", "щ": "sht", "ъ": "a", "ы": "y", "ь": "y", "э": "e", "ю": "yu", "я": "ya" };
const EXTRA: Record<string, string> = { "ı": "i", "ł": "l", "ő": "o", "ű": "u", "œ": "oe", "Œ": "OE" };

/** Latin-1 only (file names, and PDFs when the Inter font could not load): other characters are spelled out. */
function latin1(s: unknown) {
  return String(s ?? "").replace(/≈/g, "~").replace(/[–—]/g, "-").replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/×/g, "x").replace(/·/g, "-").replace(/…/g, "...")
    .replace(/≤/g, "<=").replace(/≥/g, ">=").replace(/→/g, "->")
    .replace(/[а-яёА-ЯЁ]/g, (ch) => { const lo = ch.toLowerCase(), t = CYR[lo]; if (t == null) return ""; return ch === lo ? t : t.charAt(0).toUpperCase() + t.slice(1); })
    .replace(/[^\x00-\xFF]/g, (ch) => { const b = ch.normalize("NFD")[0]; return b.charCodeAt(0) < 256 ? b : EXTRA[ch] || ""; });
}
// Characters the PDF font (Inter, subset in public/fonts/Inter-*-pdf.ttf) can draw: Latin, Latin Extended, Vietnamese, Cyrillic, kitchen symbols.
// eslint-disable-next-line no-misleading-character-class -- a range of combining accents, on purpose
const COVERED = /^[\u0020-\u007E\u00A0-\u024F\u0300-\u036F\u0400-\u052F\u1E00-\u1EFF\u2000-\u206F\u20AC\u2122\u2190-\u2193\u2212\u2215\u2264\u2265\u2248\u2153\u2154\u215B\u2116\u2103\u2030\u2032\u2033\n\r\t]$/;
let uni = false;
/** Text for a PDF: as written when the Unicode font is loaded (Cyrillic, Turkish, Vietnamese...), Latin-1 otherwise. */
export function pdfSafe(s: unknown) {
  const t = String(s ?? "");
  return uni ? [...t.normalize("NFC")].map((ch) => (COVERED.test(ch) ? ch : latin1(ch))).join("") : latin1(t);
}
export function fileBase(s: unknown) {
  return latin1(s || "file").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^\w-]+/g, "_").replace(/_+/g, "_").replace(/^_|_$/g, "").slice(0, 80);
}
const typeOf = (f: string) => /\.pdf$/i.test(f) ? "application/pdf" : /\.png$/i.test(f) ? "image/png" : /\.csv$/i.test(f) ? "text/csv" : /\.json$/i.test(f) ? "application/json" : "application/octet-stream";

const kindOf = (f: string) => "file:" + ((/\.(\w+)$/.exec(f)?.[1] || "x").toLowerCase());

export async function saveFile(filename: string, data: ArrayBuffer | string) {
  const A = window.ChefsheetApp;
  if (A?.saveFile) {
    try {
      const by = typeof data === "string" ? new TextEncoder().encode(data) : new Uint8Array(data);
      let bin = ""; for (let i = 0; i < by.length; i += 32768) bin += String.fromCharCode.apply(null, by.subarray(i, i + 32768) as any);
      if (A.saveFile(filename, typeOf(filename), btoa(bin)) === "ok") { win(kindOf(filename)); return true; }
    } catch {}
    toast.show("Could not save the file. Use Copy."); return false;
  }
  try {
    const u = URL.createObjectURL(new Blob([data], { type: typeOf(filename) }));
    const a = document.createElement("a"); a.href = u; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 4000); toast.show(tx("Saved") + " " + filename); win(kindOf(filename)); return true;
  } catch { toast.show("Could not save the file. Use Copy."); return false; }
}

let lib: Promise<any> | null = null;
let pdfFonts: Promise<[string, string] | null> | null = null;
async function loadFonts(): Promise<[string, string] | null> {
  try {
    const b64 = async (n: string) => { const r = await fetch(import.meta.env.BASE_URL + "fonts/" + n); if (!r.ok) throw 0; const by = new Uint8Array(await r.arrayBuffer()); let bin = ""; for (let i = 0; i < by.length; i += 32768) bin += String.fromCharCode.apply(null, by.subarray(i, i + 32768) as any); return btoa(bin); };
    return [await b64("Inter-Regular-pdf.ttf"), await b64("Inter-Bold-pdf.ttf")];
  } catch { pdfFonts = null; return null; }
}
/** A4 jsPDF document; the library is a separate chunk, so it only loads when a PDF is made. */
export async function pdfDoc(landscape = false) {
  lib ||= import("jspdf").then((m) => m.jsPDF).catch((e) => { lib = null; throw e; });
  const J = await lib;
  const doc = new J({ unit: "mm", format: "a4", orientation: landscape ? "landscape" : "portrait" });
  const f = await (pdfFonts ||= loadFonts());
  if (f) {
    doc.addFileToVFS("Inter-Regular.ttf", f[0]); doc.addFont("Inter-Regular.ttf", "Inter", "normal");
    doc.addFileToVFS("Inter-Bold.ttf", f[1]); doc.addFont("Inter-Bold.ttf", "Inter", "bold");
    const set = doc.setFont.bind(doc); // the PDF builders ask for helvetica; they get Inter
    doc.setFont = (name: string, style?: string, w?: any) => set(name === "helvetica" ? "Inter" : name, style === "italic" ? "normal" : style, w);
    doc.setFont("Inter", "normal");
  }
  uni = !!f;
  return doc;
}
/** A small "Made with Toquebook" line at the foot of every page, a link to the site (PR plan item 20: a sheet that is
 *  printed or passed to a colleague says where it came from). Below the 284 mm content limit of the A4 builders. */
export function madeWith(doc: any) {
  const n = doc.getNumberOfPages(), W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight();
  const line = pdfSafe(tx("Made with Toquebook · free tech cards and kitchen tools · toquebook.app")), url = "https://toquebook.app/?utm_source=pdf&utm_medium=print&utm_campaign=made_with";
  for (let i = 1; i <= n; i++) {
    doc.setPage(i); doc.setFont("helvetica", "normal"); doc.setFontSize(6.5); doc.setTextColor(150, 156, 163);
    doc.text(line, W / 2, H - 4, { align: "center" });
    const w = doc.getTextWidth(line); doc.link((W - w) / 2, H - 6.5, w, 3.5, { url });
    if (n > 1) doc.text(i + " / " + n, W - 14, H - 4, { align: "right" });
  }
}
/** Runs a PDF builder and saves the result, with one message for every failure. */
export async function makePdf(name: string, build: () => Promise<ArrayBuffer | null> | ArrayBuffer | null) {
  toast.show("Making the PDF…");
  try { const b = await build(); if (!b) { toast.show("Nothing to put in the PDF"); return; } await saveFile(name, b); }
  catch { toast.show("The PDF tool did not load. Check the connection and try again."); }
}
export const today = () => iso(new Date()); // the date on the wall, not the one in Greenwich
/** A date nobody can read the wrong way round, on labels above all: "26 Dec 2026", "26 dic 2026", in the US "Dec 26, 2026". */
export function fmtD(t: number, withTime = false) {
  return new Date(t).toLocaleDateString(dloc(), { day: "numeric", month: "short", year: "numeric" }) + (withTime ? " " + fmtHM(t) : "");
}
export const fmtHM = (t: number) => new Date(t).toLocaleTimeString(dloc(), { hour: "2-digit", minute: "2-digit" });
/** The date field of an event ("2026-12-28") for paper; other text stays as it is. */
export const fmtDay = (s: string) => (/^\d{4}-\d{2}-\d{2}$/.test(s || "") ? fmtD(new Date(s + "T12:00:00").getTime()) : s || "");
