// Two tech cards side by side: the same product on one line, per portion or in a kilo of the mix. Pure, so it is unit-tested.
export interface Pair { p: number; a: number; b: number }
type Lines = [product: number, grams: number][];
/** `lead` gives one number to all the names of a product (catalog.ts leadOf). */
export function compare(a: Lines, b: Lines, lead: (p: number) => number, per: "portion" | "kilo") {
  const sum = (l: Lines) => { const m = new Map<number, number>(), all = l.reduce((n, x) => n + x[1], 0), k = per === "kilo" && all ? 1000 / all : 1; for (const [p, g] of l) m.set(lead(p), (m.get(lead(p)) || 0) + g * k); return m; };
  const A = sum(a), B = sum(b), rows: Pair[] = [...new Set([...A.keys(), ...B.keys()])].map((p) => ({ p, a: A.get(p) || 0, b: B.get(p) || 0 })).sort((x, y) => Math.max(y.a, y.b) - Math.max(x.a, x.b));
  return { both: rows.filter((r) => r.a && r.b), onlyA: rows.filter((r) => !r.b), onlyB: rows.filter((r) => !r.a) };
}
/** Shell eggs, pasteurised and beaten egg are one thing when two cards are compared; quail eggs and salted yolks are not. */
export function eggs(name: string): string {
  const s = name.toLowerCase().replace(/\(from eggs\)|pasteurised|beaten|shelled|whole|,/g, "").trim();
  return /^eggs?$/.test(s) ? "Eggs" : /^egg yolks?$/.test(s) ? "Egg yolks (from eggs)" : /^egg whites?$/.test(s) ? "Egg whites (from eggs)" : "";
}
/** Which side has at least a quarter more, and how much more: [1, "+92%"], "× 6" from three times up. */
export function more(a: number, b: number): [0 | 1, string] | null {
  const r = Math.max(a, b) / Math.min(a, b); if (!(r >= 1.25) || !Number.isFinite(r)) return null;
  return [a > b ? 0 : 1, r >= 3 ? "× " + (r >= 10 ? Math.round(r) : Math.round(r * 10) / 10) : `+${Math.round((r - 1) * 100)}%`];
}
