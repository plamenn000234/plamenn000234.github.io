/** A table as a CSV file for the spreadsheet of this phone. Where numbers are written "1,5", Excel divides cells by semicolons: with commas the whole line lands in one cell. */
export function csv(rows: (string | number)[][], locale = typeof navigator === "undefined" ? "en" : navigator.language): string {
  let comma = false; try { comma = new Intl.NumberFormat(locale).format(1.5).includes(","); } catch { /* an unknown locale: as in English */ }
  const sep = comma ? ";" : ",", cell = (v: string | number) => {
    if (typeof v === "number") return comma ? String(v).replace(".", ",") : String(v);
    const t = /^[=+@\t]/.test(v) ? "'" + v : v; // never a formula: names in a class come from other people
    return t.includes(sep) || /["\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t;
  };
  return "\uFEFF" + rows.map((r) => r.map(cell).join(sep)).join("\n");
}
