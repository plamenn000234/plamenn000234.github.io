// Two devices changed the same part before they met (a phone without internet in the cold room, a laptop at home).
// The newer one leads, what only the older one has is added: a favourite, a recipe or a temperature is never lost.
// The price: something deleted on one of them in that time can come back.
type Any = any;
const arr = (x: Any): Any[] => (Array.isArray(x) ? x.filter((y) => y != null) : []), obj = (x: Any): Record<string, Any> => (x && typeof x === "object" && !Array.isArray(x) ? x : {});
const union = (o: Any, n: Any) => [...new Set([...arr(n), ...arr(o)])];
const both = (o: Any, n: Any) => ({ ...obj(o), ...obj(n) });
function byKey(o: Any, n: Any, k: (x: Any) => unknown, one: (o: Any, n: Any) => Any = (_o, x) => x): Any[] {
  const old = new Map(arr(o).map((x) => [k(x), x])), out = arr(n).map((x) => { const y = old.get(k(x)); old.delete(k(x)); return y ? one(y, x) : x; });
  return [...out, ...old.values()];
}
const id = (x: Any) => x.id, later = (o: Any, n: Any) => ((o.updatedAt || 0) > (n.updatedAt || 0) ? o : n);
/** A log with the newest first stays so after the other device's lines are in. */
const down = (k: string) => (a: Any, b: Any) => (a[k] < b[k] ? 1 : a[k] > b[k] ? -1 : 0);
const log = (o: Any, n: Any) => byKey(o, n, id).sort(down("at"));
const records = (o: Any, n: Any) => byKey(o, n, id, later);

const HOW: Record<string, (o: Any, n: Any) => Any> = {
  "bb-favs": union, "bb-toolfav": union,
  "bb-mine": records, "bb-saved": records, "bb-menus": records,
  "bb-folders": (o, n) => byKey(o, n, id, (a, b) => ({ ...b, ids: union(a.ids, b.ids) })),
  "bb-diary": (o, n) => byKey(o, n, (x) => x.k + "|" + x.d, both).sort(down("d")),
  "bb-weeks": (o, n) => byKey(o, n, (x) => x.start).sort(down("start")).slice(0, 60),
  "bb-notes": (o, n) => { const r = both(o, n); for (const k of Object.keys(obj(o))) if (n[k]) r[k] = later(o[k], n[k]); return r; },
  "bb-prices": both, "bb-packs": both, "bb-checks": both,
  "bb-sup": (o, n) => ({ ...both(o, n), list: byKey(o.list, n.list, id), map: both(o.map, n.map) }),
  "bb-haccp": (o, n) => ({ ...both(o, n), units: byKey(o.units, n.units, id), temps: log(o.temps, n.temps), cool: log(o.cool, n.cool), recv: log(o.recv, n.recv) }),
  "bb-stock": (o, n) => ({ ...both(o, n), have: both(o.have, n.have), log: log(o.log, n.log) }),
  "bb-learn": (o, n) => { const r = both(o, n); for (const k of ["done", "quiz", "miss", "tasks", "exam", "prac", "cex"]) if (o[k] || n[k]) r[k] = both(o[k], n[k]); return r; },
};
/** Parts that are one thing (this week, the open order, the theme) are not joined: there the newer one is taken whole. */
export const joins = (k: string) => k in HOW;
export function join(k: string, older: Any, newer: Any): Any {
  if (!HOW[k] || older == null || newer == null) return newer ?? older;
  try { return HOW[k](older, newer); } catch { return newer; }
}
