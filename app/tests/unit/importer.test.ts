import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
vi.mock("../../src/core/catalog", () => ({ libName: (n: string) => ({ Mantequilla: "Butter" } as Record<string, string>)[n] ?? null }));
import { parseText, toDrafts } from "../../src/core/importer";
import { guessAlgs } from "../../src/core/allergenWords";
import { amount, decimalOf, priceRows } from "../../src/core/amount";
import { setDec } from "../../src/core/dec";

afterEach(() => setDec(false));
const q = (rows: string) => toDrafts(parseText(rows))!.flatMap((d) => d.ing.map((i) => i[1]));

describe("amount", () => {
  it("reads thousands the way the app writes them", () => {
    expect(amount("1,250")).toBe(1250); expect(amount("1,250.5")).toBe(1250.5); expect(amount("12,500,000")).toBe(12500000);
    expect(amount("1.250,50")).toBe(1250.5); expect(amount("1 250")).toBe(1250); expect(amount("1\u00a0250,5")).toBe(1250.5); expect(amount("1'250.50")).toBe(1250.5);
  });
  it("keeps a decimal comma and a decimal point", () => {
    expect(amount("1,2")).toBe(1.2); expect(amount("1.25")).toBe(1.25); expect(amount("0,125")).toBe(0.125); expect(amount("0.125")).toBe(0.125); expect(amount("1.250")).toBe(1.25);
  });
  it("in Spanish the point groups and the comma is decimal", () => { setDec(true); expect(amount("1.250")).toBe(1250); expect(amount("1,250")).toBe(1.25); });
  it("says NaN when there is no number", () => { expect(amount("")).toBeNaN(); expect(amount("a pinch")).toBeNaN(); });
  it("the other cells of a table show which sign is the decimal one", () => {
    expect(decimalOf(["0,5", "1.250", "12,75"])).toBe(","); expect(decimalOf(["0.5", "1,250"])).toBe("."); expect(decimalOf(["1,250", "600"])).toBe(".");
  });
});

it("a price list: name, price, pack", () => {
  expect(priceRows("Butter\t8.50\t10\n\nOil; 1,20")).toEqual([["Butter", "8.50", "10"], ["Oil", " 1,20"]]);
  expect(priceRows("Butter, 8,50\nFlour, strong, 0.85, 25\nSalt,0.40,10")).toEqual([["Butter", " 8,50"], ["Flour, strong", " 0.85", " 25"], ["Salt", "0.40", "10"]]);
});

describe("import of a table", () => {
  it("a quantity of 1,250 g is not a gram and a quarter", () => expect(q("Recipe\tIngredient\tQuantity\tUnit\nStew\tBeef\t1,250\tg\n\tStock\t1,250.5\tml")).toEqual([1250, 1250.5]));
  it("a table with decimal commas: 1.250 is one thousand two hundred and fifty", () => expect(q("Recipe\tIngredient\tQuantity\tUnit\nStew\tBeef\t1.250\tg\n\tSalt\t12,5\tg")).toEqual([1250, 12.5]));
  it("kilos and litres with three decimals stay kilos", () => expect(q("Recipe\tIngredient\tQuantity\tUnit\nStew\tBeef\t1,250\tkg\n\tStock\t1.500\tl")).toEqual([1250, 1500]));
  it("the unit can stand in the head of the column", () => {
    expect(q("Recipe\tIngredient\tQuantity (kg)\nStew\tBeef\t1.8\n\tSalt\t0.018")).toEqual([1800, 18]);
    expect(q("Recipe\tIngredient\tNet, g\nStew\tBeef\t1800")).toEqual([1800]);
    expect(q("Recipe\tIngredient\tAmount in kg\nStew\tBeef\t250 g")).toEqual([250]);
  });
});

describe("allergens guessed from names", () => {
  it("English", () => expect(guessAlgs(["Plain flour", "Butter", "Eggplant", "Coconut milk"])).toEqual([1, 7]));
  it("Spanish", () => {
    expect(guessAlgs(["Harina de trigo", "Leche entera", "Huevos camperos", "Gambas rojas"])).toEqual([1, 2, 3, 7]);
    expect(guessAlgs(["Salsa de soja", "Almendra molida", "Mejillones", "Anchoas", "Cacahuetes", "Apio", "Mostaza", "Sésamo", "Vino tinto"])).toEqual([1, 4, 5, 6, 8, 9, 10, 11, 12, 14]); // soy sauce is brewed with wheat
    expect(guessAlgs(["Leche de coco", "Harina de maíz", "Manteca de cacao", "Nuez moscada", "Aceite de oliva", "Harina de arroz", "Pan de azúcar"])).toEqual([]);
  });
  it("what only sounds like an allergen", () => expect(guessAlgs(["Butter beans", "Butternut squash", "Eggplant", "Cream of tartar", "Cocoa butter", "Rice flour", "Gluten-free flour blend", "Tamarind paste", "Codillo de cerdo", "Codornices", "Floury potatoes"])).toEqual([]));
  it("against the library: most allergens of its 8,900 checked cards are found from the names, in English and in Spanish", () => {
    const d = JSON.parse(readFileSync("../index.json", "utf8")), es = JSON.parse(readFileSync("src/core/esNames.json", "utf8"));
    for (const name of [(x: string) => x, (x: string) => es[x] || x]) {
      const by = d.products.map((p: [string]) => guessAlgs([name(p[0])])), all = Array(15).fill(0), hit = Array(15).fill(0), extra = Array(15).fill(0);
      for (const r of d.r) { const g = new Set(r[10].flatMap((l: [number]) => by[l[0]])); for (let a = 1; a < 15; a++) { if (r[7].includes(a)) { all[a]++; if (g.has(a)) hit[a]++; } else if (g.has(a)) extra[a]++; } }
      for (let a = 1; a < 15; a++) if (all[a] > 20) { expect(hit[a] / all[a], `allergen ${a} found`).toBeGreaterThan(0.85); expect(extra[a] / all[a], `allergen ${a} named without reason`).toBeLessThan(0.08); }
    }
  });
  it("Russian and Bulgarian", () => {
    expect(guessAlgs(["Мука пшеничная", "Сливочное масло", "Яйцо", "Лосось"])).toEqual([1, 3, 4, 7]);
    expect(guessAlgs(["Брашно", "Прясно мляко", "Яйца", "Скариди"])).toEqual([1, 2, 3, 7]);
    expect(guessAlgs(["Кокосовое молоко", "Подсолнечное масло", "Олио", "Картофель"])).toEqual([]);
  });
});
