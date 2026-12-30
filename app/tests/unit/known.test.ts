import { describe, expect, it } from "vitest";
import { knownScore } from "../../src/core/known";
describe("the order of a list without a search", () => {
  it("puts the dish people know first", () => { for (const n of ["Greek Salad · Feta", "Croquetas de Jamón · Ibérico Ham", "Miso Soup · Tofu", "Club Sandwich"]) expect(knownScore(n, 1), n).toBe(4); });
  it("puts a chef's take with a surprise in it after them", () => { for (const n of ["Croquetas de Jamón · Black Garlic · Eel & Apple Purée", "Bansko Club Sandwich", "Duck Breast · Tamarind & Palm Sugar Glaze", "Ratatouille · Combi Oven"]) expect(knownScore(n, 1), n).toBe(2); });
});
