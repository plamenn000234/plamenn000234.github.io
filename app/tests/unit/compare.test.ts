import { describe, expect, it } from "vitest";
import { compare, eggs, more } from "../../src/core/compare";
const lead = (p: number) => (p === 9 ? 1 : p); // 9 is another name of product 1
const A: [number, number][] = [[1, 60], [2, 30], [3, 10]], B: [number, number][] = [[9, 100], [2, 60], [4, 40]];

describe("words", () => {
  it("knows an egg by every name", () => { const n = (s: string) => eggs(s); for (const s of ["Eggs", "Pasteurised whole egg", "Whole egg, pasteurised", "Egg, beaten", "Eggs, pasteurised"]) expect(n(s), s).toBe("Eggs"); for (const s of ["Egg yolks (from eggs)", "Egg yolk, pasteurised", "Pasteurised egg yolk"]) expect(n(s), s).toBe("Egg yolks (from eggs)"); for (const s of ["Egg white", "Pasteurised egg whites"]) expect(n(s), s).toBe("Egg whites (from eggs)");
    for (const s of ["Egg noodles", "Quail eggs", "Salted egg yolks", "Egg wash", "Garden eggs", "Fresh egg pasta", "Royal icing (icing sugar & egg white)", "Butter"]) expect(n(s), s).toBe(""); });
  it("says how much more", () => { expect(more(12, 23)).toEqual([1, "+92%"]); expect(more(8, 6)).toEqual([0, "+33%"]); expect(more(22, 25)).toBeNull(); expect(more(1, 6)).toEqual([1, "× 6"]); });
});
describe("two cards side by side", () => {
  it("puts one product under one name, the big ones first, then what only one of them has", () => {
    const c = compare(A, B, lead, "portion");
    expect(c.both).toEqual([{ p: 1, a: 60, b: 100 }, { p: 2, a: 30, b: 60 }]); expect(c.onlyA).toEqual([{ p: 3, a: 10, b: 0 }]); expect(c.onlyB).toEqual([{ p: 4, a: 0, b: 40 }]);
  });
  it("in a kilo of the mix the size of the portion does not count", () => {
    const c = compare(A, B, lead, "kilo"); expect(c.both).toEqual([{ p: 1, a: 600, b: 500 }, { p: 2, a: 300, b: 300 }]); expect(c.onlyB[0].b).toBe(200);
  });
  it("adds up a product that stands in two parts of the card", () => { expect(compare([[1, 5], [9, 5]], B, lead, "portion").both[0]).toEqual({ p: 1, a: 10, b: 100 }); });
  it("an empty card gives an empty side, not NaN", () => { const c = compare([], B, lead, "kilo"); expect(c.both).toEqual([]); expect(c.onlyB.every((x) => x.a === 0 && Number.isFinite(x.b))).toBe(true); });
});
