// What to use when a product is missing.
import { describe, expect, it } from "vitest";
import data from "../../src/core/sets.json";
import type { HomeData } from "../../src/core/home";
import { NO_EAT, type Eat } from "../../src/core/eat";
import { SUBS, findSubs, subFits, subOf, subsFor } from "../../src/core/subs";
const D = data as unknown as HomeData, all = [...Object.values(D.r), ...Object.values(D.sd)];
const E = (no = "", al: number[] = []): Eat => ({ no, al });
const names = new Set(all.flatMap((h) => h.i.map((x) => x[5])));

describe("the table of answers", () => {
  it("has both languages, an amount or a way for each, and known allergens", () => {
    for (const s of SUBS) { expect(s.o.length, s.n[0]).toBeGreaterThan(0); for (const o of s.o) { expect(o[0].length).toBeGreaterThan(10); expect(o[1].length).toBeGreaterThan(10); expect(o[0]).toMatch(/\.$/); expect(o[1]).toMatch(/\.$/); for (const a of o[2] || []) expect(a >= 1 && a <= 14).toBe(true); } }
    expect(new Set(SUBS.map((s) => s.n[0])).size).toBe(SUBS.length);
  });
  it("names the products it brings: milk, egg, fish, wheat, soya and nuts are marked", () => {
    const mark: [RegExp, number][] = [[/\b(milk(?! allerg)|yoghurt|cheese|butter over|paneer|halloumi|gouda|grana|mascarpone|sour cream|cream let|cream,|emmental|sirene)\b/i, 7], [/\b(soya|tofu|soy sauce|tamari|miso)\b/i, 6], [/\b(almonds?|cashew|another nut)\b/i, 8], [/\b(trout|haddock)\b/i, 4], [/\b(breadcrumbs with|oats|oat drink|plain flour|couscous|bulgur|spelt|crackers)\b/i, 1]];
    for (const s of SUBS) for (const o of s.o) for (const [re, a] of mark) if (re.test(o[0].replace(/coconut milk|table without \w+|soya yoghurt|soya cream/gi, (x) => (/soya/i.test(x) ? "soya" : ""))) && !(a === 7 && /coconut/i.test(o[0]))) expect(o[2] || [], `${s.n[0]}: ${o[0]}`).toContain(a);
  });
  it("answers for the product meant, not for a name that only contains it", () => {
    const n = (x: string) => subOf(x)?.n[0];
    expect(n("Cream, 35% fat")).toBe("Cream"); expect(n("Cream cheese")).toBe("Cream cheese"); expect(n("Sour cream")).toBe("Sour cream"); expect(n("Butter")).toBe("Butter"); expect(n("Butter beans (lima beans)")).toBe("White beans");
    expect(n("Peanut butter")).toBe("Peanut butter"); expect(n("Coconut milk")).toBe("Coconut milk"); expect(n("Red wine vinegar")).toBe("Vinegar"); expect(n("Red wine")).toBe("Red wine"); expect(n("Ground ginger")).toBeUndefined(); expect(n("Ground coriander")).toBeUndefined();
    expect(n("Pomegranate molasses")).toBe("Pomegranate molasses"); expect(n("Gluten-free flour mix")).toBeUndefined(); expect(n("Salt")).toBeUndefined(); expect(n("Dijon mustard")).toBe("Dijon mustard"); expect(n("Egg yolk")).toBeUndefined(); expect(n("Gingerbread loaf or rye bread")).toBeUndefined(); expect(n("Coriander, small bunch")).toBe("Fresh coriander"); expect(n("Basil pesto")).toBeUndefined(); expect(n("Cauliflower")).toBeUndefined();
  });
  it("covers most home dishes", () => {
    expect(all.filter((h) => subsFor(h.i.map((x) => [x[5], x[6]]), NO_EAT, "en").length >= 2).length / all.length).toBeGreaterThan(0.9);
    expect([...names].filter((x) => subOf(x)).length).toBeGreaterThan(130);
  });
});
describe("answers for a table", () => {
  it("never bring what the table does not eat", () => {
    for (const e of [E("w"), E("v"), E("p"), E("", [7]), E("", [1, 6, 8]), E("a")]) for (const g of findSubs("", e, "en")) for (const r of g.rows) expect(r.o.length).toBeGreaterThan(0);
    const milk = subsFor([["Sour cream", "Nata agria"], ["Cream, 35% fat", "Nata"]], E("", [7]), "en");
    expect(milk).toEqual([{ name: "Cream, 35% fat", o: ["Coconut milk, the same amount. You will taste the coconut."] }]);
  });
  it("keep a choice of meats while one is left", () => { const mince = subOf("Beef mince")!.o; expect(subFits(mince[0], E("p"))).toBe(true); expect(subFits(mince[0], E("v"))).toBe(false); expect(subFits(mince[1], E("w"))).toBe(true); });
  it("are found by either language", () => {
    expect(findSubs("mantequilla", NO_EAT, "es").flatMap((g) => g.rows.map((r) => r.name))).toContain("Mantequilla");
    expect(findSubs("buttermilk", NO_EAT, "en").flatMap((g) => g.rows.map((r) => r.name))).toEqual(["Buttermilk"]);
    expect(findSubs("kiwi", NO_EAT, "en")).toEqual([]);
  });
});
