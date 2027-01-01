import { describe, expect, it } from "vitest";
import data from "../../src/core/sets.json";
import { joinEs, splitEs } from "../../src/core/setsLang";
import { loc, prodName } from "../../src/core/home";

describe("the Spanish of the home dishes travels in its own file", () => {
  const src = JSON.parse(JSON.stringify(data)), { en, es } = splitEs(JSON.parse(JSON.stringify(data)));
  it("the English part has no Spanish and is a third smaller", () => {
    expect(JSON.stringify(en)).not.toMatch(/cebolla|Cebolla|minutos/);
    expect(JSON.stringify(en).length).toBeLessThan(JSON.stringify(src).length * 0.67);
  });
  it("the two parts make the whole again, and the English copy is left as it was", () => {
    const before = JSON.stringify(en), whole = joinEs(en, es);
    expect(whole).toEqual(src); expect(JSON.stringify(en)).toBe(before);
  });
  it("without the Spanish file the English words stand in", () => {
    expect(loc(["Beef goulash", ""], "es")).toBe("Beef goulash"); expect(prodName({ en: "Milk", es: "" }, "es")).toBe("Milk");
  });
  it("a Spanish file of another build is not mixed in", () => { expect(joinEs(en, es.slice(1))).toBe(en); });
});
