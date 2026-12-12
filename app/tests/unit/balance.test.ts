import { describe, it, expect } from "vitest";
import { menuBalance } from "../../src/core/balance";
import type { Recipe } from "../../src/core/catalog";
const R = (t: string, course: number, main: number, diet = 0, algs: number[] = [], kcal = 400) =>
  ({ t, tg: [course, main, 0], diet, algs, kcal } as unknown as Recipe);
describe("menu balance for an event", () => {
  it("flags no vegetarian main, repeated chicken, milk in every dish, no dessert", () => {
    const L = [R("Chicken soup", 3, 3, 0, [7]), R("Chicken roast", 4, 3, 0, [7]), R("Chicken pie", 4, 3, 0, [1, 7]), R("Leek gratin", 5, 9, 1, [7])].map((r) => ({ r, portions: 10 }));
    const t = menuBalance(L, 10).filter((x) => !x.ok).map((x) => x.t).join(" | ");
    expect(t).toContain("No vegetarian main");
    expect(t).toContain("Poultry in 3 dishes");
    expect(t).toContain("Every dish contains Milk");
    expect(t).toContain("No dessert");
  });
  it("a balanced menu has no warnings; sauces are not counted", () => {
    const L = [R("Salad", 2, 9, 2), R("Fish", 4, 5, 0, [4]), R("Risotto", 4, 11, 1, [7]), R("Tart", 8, -1, 1, [1, 3, 7]), R("Jus", 6, 0)].map((r) => ({ r, portions: 10 }));
    expect(menuBalance(L, 10).filter((x) => !x.ok)).toEqual([]);
  });
});
