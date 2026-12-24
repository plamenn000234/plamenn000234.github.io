// Library recipes on the home shopping list: one line per product, counted the way a shop sells it.
import { afterEach, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { buyText, shopping, type HomeData, type ShopLine } from "../../src/core/home";
import { addLib, type LibItem } from "../../src/core/libShop";
import { setRegion } from "../../src/core/region";
import { vegPcs } from "../../src/core/util";
import sets from "../../src/core/sets.json";

const H = sets as unknown as HomeData;
const D = JSON.parse(readFileSync("../index.json", "utf8")) as { products: [string, number, string, number, number][]; r: [string, string, number, number, number, number, number, number, number, number, [number, number][]][] };
const none = () => ({ secs: Array.from({ length: 8 }, () => [] as ShopLine[]), home: [] as ShopLine[] });
const add = (items: LibItem[], base = none()) => { const x = addLib(base, items, H); return { buy: x.secs.flat().map((e) => e.en + " " + buyText(e, "en")), home: x.home.map((e) => e.en), lines: x.secs.flat() }; };
const V = 3;
afterEach(() => setRegion("eu"));

describe("a library recipe on the home list", () => {
  it("counts onions, eggs and cans instead of grams", () => {
    expect(add([{ name: "Onion", sec: V, unit: "kg", q: 0.265 }]).buy[0]).toMatch(/^Onion [23] \(270 g\)$/);
    expect(add([{ name: "Eggs", sec: 2, unit: "pcs", q: 1.2 }]).buy).toEqual(["Egg 2"]);
    expect(add([{ name: "Chickpeas, tin", sec: 5, unit: "kg", q: 0.4 }]).buy[0]).toMatch(/cans?$/);
  });
  it("buys one lemon for the juice, the zest and the wedges of a small dish", () => {
    expect(add([{ name: "Lemons (for juice)", sec: V, unit: "kg", q: 0.08 }, { name: "Lemons (for zest)", sec: V, unit: "kg", q: 0.09 }]).buy).toEqual(["Lemon 1"]);
  });
  it("keeps salt and spices for the cupboard", () => {
    const x = add([{ name: "Salt", sec: 6, unit: "kg", q: 0.02 }, { name: "Cumin, ground", sec: 6, unit: "kg", q: 0.004 }, { name: "Black peppercorns", sec: 6, unit: "kg", q: 0.002 }]);
    expect(x.buy).toEqual([]); expect(x.home).toContain("Ground cumin"); expect(x.home).toHaveLength(3);
  });
  it("joins the line of a set dish and keeps its key", () => {
    const dish = Object.values(H.r).find((r) => r.i.some((i) => i[5] === "Onion"))!, base = shopping([{ dish, p: 4 }]), was = base.secs.flat().find((e) => e.k === "onion")!, x = add([{ name: "Onion, rough cut", sec: V, unit: "kg", q: 0.3 }], base), now = x.lines.filter((e) => e.k === "onion");
    expect(now).toHaveLength(1); expect(now[0].g).toBeCloseTo(was.g + 300); expect(now[0].id).toBeUndefined();
  });
  it("does not take one product for another", () => {
    const own = (name: string, sec = V) => add([{ name, sec, unit: "kg", q: 0.4 }]).lines[0].en;
    for (const n of ["Tomatoes, roasted", "Herb stems (parsley, coriander, basil)", "Vegetable peelings (potato, carrot, parsnip), washed", "Cream 20 %", "Dark chocolate 70%, dairy-free", "Tomatoes, sun-dried"]) expect(own(n)).toBe(n);
  });
  it("has an amount for every product of every card, in both measures", () => {
    for (const reg of ["eu", "us"] as const) {
      setRegion(reg);
      for (const r of D.r) {
        const items = r[10].map(([i, g]): LibItem => { const p = D.products[i]; return { name: p[0], sec: p[1], unit: p[2], q: (g * 4 * p[3]) / p[4] }; }).filter((x) => x.q > 0);
        for (const e of add(items).lines) { const b = buyText(e, "en"); if (!b || /NaN|undefined|Infinity|^0/.test(b)) throw new Error(r[1] + ": " + e.en + " = " + b); }
      }
    }
  }, 30000);
});

describe("pieces beside the grams of a library recipe", () => {
  it.each([["Onion", 265, " (≈ 2)"], ["Onion, finely diced", 60, " (≈ ½)"], ["Garlic, peeled", 14, " (≈ 3 cloves)"], ["Garlic", 4, " (≈ 1 clove)"], ["Celery", 75, " (≈ 2 sticks)"], ["Potatoes, floury", 800, " (≈ 5)"], ["Carrot, diced", 120, " (≈ 1½)"], ["Tomatoes, ripe", 30, " (≈ ¼)"],
    ["Garlic powder", 5, ""], ["Tomatoes, chopped, can", 400, ""], ["Red peppers, roasted", 200, ""], ["Black garlic", 20, ""], ["Onion", 5000, ""], ["Onion", 0, ""]])("%s %d g", (n, g, t) => expect(vegPcs(n, g)).toBe(t));
});
