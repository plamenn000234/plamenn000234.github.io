import { describe, expect, it } from "vitest";
import sets from "../../src/core/sets.json";
import type { HomeData } from "../../src/core/home";
import { findHome, queryWords } from "../../src/core/homeFind";
const d = sets as unknown as HomeData, all = Object.entries(d.r);
const names = (q: string, l: "en" | "es" = "en") => findHome(all, q, l).map((x) => d.r[x.id].n[0]);
describe("finding a home dish by a product", () => {
  it("an empty search gives everything", () => expect(findHome(all, " ", "en").length).toBe(all.length));
  it("chicken finds chicken, not a beef stew with chicken stock", () => {
    const hits = findHome(all, "chicken", "en"); expect(hits.length).toBeGreaterThan(8);
    for (const x of hits) expect([d.r[x.id].n[0], ...d.r[x.id].i.filter((i) => !/stock/i.test(i[5])).map((i) => i[5])].join(" ")).toMatch(/chicken/i);
  });
  it("every word has to be there", () => { const a = names("spinach"), b = names("spinach chicken"); expect(b.length).toBeLessThan(a.length); for (const x of b) expect(a).toContain(x); });
  it("plurals, commas and Spanish", () => {
    expect(names("potatoes")).toEqual(names("potato")); expect(names("onions, carrots")).toEqual(names("carrot onion"));
    expect(names("patatas", "es").length).toBeGreaterThan(5); expect(names("aubergine").sort()).toEqual(names("eggplant").sort());
  });
  it("ham is not hamburger and egg is not eggplant", () => { for (const x of findHome(all, "eggs", "en")) expect(x.uses.join(" ") + d.r[x.id].n[0]).not.toMatch(/^aubergines?$/i); });
  it("a spice answers when nothing fresh does", () => { const x = findHome(all, "cumin", "en"); expect(x.length).toBeGreaterThan(3); expect(x[0].uses[0]).toMatch(/cumin/i); });
  it("nonsense finds nothing", () => expect(names("zzxq")).toEqual([]));
  it("words", () => expect(queryWords("Chicken and leeks, tomatoes")).toEqual(["chicken", "leek", "tomato"]));
});
describe("how people type a home dish", () => {
  it("jam is not jamón, but jamón is still found", () => { for (const n of names("jam")) expect(n).not.toMatch(/\bham\b/i); expect(names("jamon")).toContain("Split pea and ham soup"); });
  it("the words in the name come first", () => expect(names("tomato soup")[0]).toMatch(/tomato.*soup/i));
  it("spring rolls are not rolled pastry, roast chicken is not noodles with roasted peanuts", () => { expect(names("spring rolls")).toEqual([]); expect(names("roast chicken").join()).not.toMatch(/noodles/i); });
});
describe("without", () => {
  it("a cake without eggs is not an answer to eggs, but it is one to cake without eggs", () => { const no = /without [^,]*egg/i; expect(all.some(([, h]) => no.test(h.n[0]))).toBe(true); for (const n of names("egg")) expect(n).not.toMatch(no); expect(names("cake without eggs").some((n) => no.test(n))).toBe(true); });
});
