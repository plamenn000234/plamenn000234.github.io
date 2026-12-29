// Tables of the logs on paper (food safety, stock). A cell that is too long for its column goes on to a second line
// and the row grows with it; when a table runs over the page, the next page starts with the same column names.
import { t as tx } from "./i18n.svelte";

type RGB = [number, number, number];
export const INK: RGB = [20, 23, 27], ACC: RGB = [194, 65, 12], BAND: RGB = [241, 243, 245], LINE: RGB = [217, 221, 226], WARN: RGB = [201, 42, 42], MUTED: RGB = [106, 114, 124];
/** Column name and where it starts, in mm from the left margin. */
export type Col = [name: string, x: number];
const W = 210, M = 14, BOTTOM = 282, LINE_H = 3.9;

export function logSheet(doc: any, pdfSafe: (s: unknown) => string) {
  let y = 16, cols: Col[] = [];
  const page = (h: number) => { if (y + h <= BOTTOM) return false; doc.addPage(); y = 16; return true; };
  const room = (i: number) => (cols[i + 1]?.[1] ?? W - 2 * M) - cols[i][1] - 1.5;
  const names = () => {
    doc.setFont("helvetica", "bold"); doc.setFontSize(8.5); doc.setTextColor(...INK);
    const L = cols.map(([c], i) => doc.splitTextToSize(pdfSafe(tx(c)), room(i)) as string[]), more = (Math.max(...L.map((l) => l.length)) - 1) * LINE_H;
    doc.setFillColor(...BAND); doc.rect(M, y - 4.2, W - 2 * M, 6 + more, "F"); L.forEach((l, i) => doc.text(l, M + cols[i][1], y)); y += 6 + more;
  };
  return {
    text(s: string, size: number, color: RGB = INK, bold = false, gap = 2) {
      doc.setFont("helvetica", bold ? "bold" : "normal"); doc.setFontSize(size); const h = size * 0.42;
      const ls = doc.splitTextToSize(pdfSafe(s), W - 2 * M) as string[]; page(ls.length * h);
      doc.setTextColor(...color); doc.text(ls, M, y); y += ls.length * h + gap;
    },
    space(mm: number) { y += mm; },
    /** A heading with its column names; it never stands alone at the foot of a page. */
    table(title: string, c: Col[]) {
      page(24); y += 3; doc.setFont("helvetica", "bold"); doc.setFontSize(12); doc.setTextColor(...ACC); doc.text(pdfSafe(tx(title)), M, y); y += 6;
      cols = c; names();
    },
    row(cells: (string | number)[], bad = false) {
      const set = () => { doc.setFont("helvetica", "normal"); doc.setFontSize(9); doc.setTextColor(...(bad ? WARN : INK)); };
      set();
      const L = cells.map((s, i) => doc.splitTextToSize(pdfSafe(s), room(i)) as string[]);
      const h = Math.max(...L.map((l) => l.length)) * LINE_H + 1.5;
      if (page(h)) { names(); set(); }
      L.forEach((l, i) => l.forEach((s, k) => doc.text(s, M + cols[i][1], y + k * LINE_H)));
      y += h - LINE_H; doc.setDrawColor(...LINE); doc.line(M, y + 0.2, W - M, y + 0.2); y += LINE_H;
    },
  };
}
