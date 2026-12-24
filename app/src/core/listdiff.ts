// A shopping list two people tick: what changed on this phone, as small steps the server adds to what the other phone did.
// Pure, so it is unit-tested; server/worker.js (listApply) understands the same steps.
/** The shop sections of index.json, by the number a line carries: a guest sees the list before the recipe library is loaded (checked in listdiff.test.ts). */
export const SECS = ["Meat & poultry", "Fish & seafood", "Dairy & eggs", "Vegetables & fruit", "Fresh herbs", "Dry store, cans & pasta", "Oils, spices, sauces & drinks", "Stocks & bases", "Other (my products)"];
export interface ListState { own: string[]; done: string[] }
/** a = a line added by hand, r = that line taken out, + = in the basket, - = back on the list */
export type ListOp = ["a" | "r" | "+" | "-", string];
export function listDiff(from: ListState, to: ListState): ListOp[] {
  const o0 = new Set(from.own), o1 = new Set(to.own), d0 = new Set(from.done), d1 = new Set(to.done), out: ListOp[] = [];
  for (const x of o0) if (!o1.has(x)) out.push(["r", x]);
  for (const x of o1) if (!o0.has(x)) out.push(["a", x]);
  for (const x of d0) if (!d1.has(x) && !(x.startsWith("o:") && !o1.has(x.slice(2)))) out.push(["-", x]);
  for (const x of d1) if (!d0.has(x)) out.push(["+", x]);
  return out;
}
/** The server's answer with the taps that were made here while it was on its way. `lines` = the keys of its lines: a tick without its line goes, or it would be sent again and again. */
export function listMerge(s: ListState, ops: ListOp[], lines: string[]): ListState {
  let own = [...s.own]; const done = new Set(s.done);
  for (const [op, v] of ops) {
    if (op === "a") { if (!own.includes(v)) own.push(v); } else if (op === "r") { own = own.filter((x) => x !== v); done.delete("o:" + v); } else if (op === "+") done.add(v); else done.delete(v);
  }
  const ks = new Set([...lines, ...own.map((n) => "o:" + n)]);
  return { own, done: [...done].filter((k) => ks.has(k)) };
}
