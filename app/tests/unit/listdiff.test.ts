import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { listDiff, listMerge, SECS, type ListState } from "../../src/core/listdiff";
// the server's own version of the same steps
import { listApply } from "../../../server/worker.js";

const L = (own: string[], done: string[]): ListState => ({ own, done });
const sorted = (s: ListState) => ({ own: [...s.own].sort(), done: [...s.done].sort() });

describe("a shopping list for two", () => {
  it("knows the shop sections before the library is loaded", () => {
    expect(SECS.slice(0, -1)).toEqual(JSON.parse(readFileSync(new URL("../../../index.json", import.meta.url), "utf8")).sections);
  });
  it("sends only what changed", () => {
    expect(listDiff(L([], ["h:a"]), L([], ["h:a"]))).toEqual([]);
    expect(listDiff(L(["Milk"], ["h:a", "o:Milk"]), L(["Tea"], ["h:b", "o:Tea"]))).toEqual([["r", "Milk"], ["a", "Tea"], ["-", "h:a"], ["+", "h:b"], ["+", "o:Tea"]]);
  });
  it("adds up what two phones did at the same time", () => {
    const base = L(["Milk"], ["h:a"]), A = L(["Milk", "Tea"], ["h:a", "h:b"]), B = L([], ["h:c"]);
    const ks = ["h:a", "h:b", "h:c"], s = listMerge(listMerge(base, listDiff(base, A), ks), listDiff(base, B), ks);
    expect(sorted(s)).toEqual(L(["Tea"], ["h:b", "h:c"]));
  });
  it("ends the same on the phones and on the server, whatever was tapped", () => {
    let x = 7; const rnd = (n: number) => (x = (x * 48271) % 2147483647) % n;
    const keys = ["h:a", "h:b", "b:c"], names = ["Milk", "Tea", "Salt"];
    const play = (s: ListState): ListState => { let r = L([...s.own], [...s.done]); for (let i = rnd(6); i > 0; i--) { const n = names[rnd(3)], ks = [...keys, ...r.own.map((o) => "o:" + o)], k = ks[rnd(ks.length)];
      r = rnd(3) ? L(r.own, r.done.includes(k) ? r.done.filter((d) => d !== k) : [...r.done, k]) : r.own.includes(n) ? L(r.own.filter((o) => o !== n), r.done.filter((d) => d !== "o:" + n)) : L([...r.own, n], r.done); } return r; };
    for (let round = 0; round < 300; round++) {
      const l = keys.map((k) => [k, 0, k, ""]), d0 = { l, own: ["Milk"], done: ["h:a"] }, base = L([...d0.own], [...d0.done]);
      const A = play(base), B = play(base), d1 = listApply(d0, listDiff(base, A)), d2 = listApply(d1, listDiff(base, B));
      expect(sorted(L(d1.own, d1.done))).toEqual(sorted(A)); // the server has exactly what the first phone shows
      expect(sorted(listMerge(L(d1.own, d1.done), listDiff(base, B), keys))).toEqual(sorted(L(d2.own, d2.done))); // and the second one shows what the server has
    }
  });
});
