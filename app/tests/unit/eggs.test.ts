import { describe, it, expect } from "vitest";
import { eggPcs } from "../../src/core/util";
describe("eggs in pieces beside the grams", () => {
  it("whole eggs, yolks, whites", () => {
    expect(eggPcs("Eggs", 400)).toBe(" (≈ 8 pcs)");
    expect(eggPcs("Egg yolks", 90)).toBe(" (≈ 5 pcs)");
    expect(eggPcs("Egg whites", 160)).toBe(" (≈ 5 pcs)");
    expect(eggPcs("Eggs, beaten", 75)).toBe(" (≈ 1.5 pcs)");
    expect(eggPcs("Eggs", 1080)).toBe(" (≈ 22 pcs)");
  });
  it("no count for bought-by-weight egg or other things", () => {
    for (const n of ["Egg yolks, pasteurised", "Egg noodles", "Quail eggs", "Egg wash", "Dried egg powder"]) expect(eggPcs(n, 200)).toBe("");
    expect(eggPcs("Eggs", 20)).toBe("");
  });
});
