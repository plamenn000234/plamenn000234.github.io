// sets.json is written in two languages side by side. An English phone does not need the Spanish half (230 KB), so the build
// makes two files of it (vite.config.ts): the data with the Spanish places left empty, and the Spanish texts in order.
// Plain data in, plain data out: the same code runs in the build and in the app.
type Any = any;
/** Calls `f` for every array that holds a Spanish text, with the place of that text in it. */
function places(d: Any, f: (a: Any[], i: number) => void) {
  const pair = (x: Any) => { if (Array.isArray(x)) f(x, 1); };
  for (const s of d.sets) { pair(s.n); pair(s.x); }
  for (const h of [...Object.values(d.r), ...Object.values(d.sd)] as Any[]) { pair(h.n); pair(h.e); pair(h.d); pair(h.l); for (const x of h.i) f(x, 6); for (const x of h.s) f(x, 6); }
  for (const k of ["w", "wn", "ws"]) for (const x of Object.values(d.y?.[k] || {})) pair(x);
}
/** Takes the Spanish out of `d` (changes it). */
export function splitEs(d: Any): { en: Any; es: string[] } { const es: string[] = []; places(d, (a, i) => { es.push(a[i]); a[i] = ""; }); return { en: d, es }; }
/** A copy with the Spanish texts back in their places; `en` itself when the two do not belong together. */
export function joinEs<T>(en: T, es: string[]): T { const d = JSON.parse(JSON.stringify(en)); let n = 0; places(d, (a, i) => { a[i] = es[n++]; }); return n === es.length ? d : en; }
