import { describe, expect, it } from "vitest";
import { aisle, putOwn } from "../../src/core/aisle";

const [MEAT, FISH, DAIRY, VEG, HERB, DRY, SAUCE, STOCK] = [0, 1, 2, 3, 4, 5, 6, 7];
describe("a line added by hand goes to its shop section", () => {
  it.each([
    ["Milk", DAIRY], ["2 l milk", DAIRY], ["Oat milk", DAIRY], ["Coconut milk", DRY], ["Eggs", DAIRY], ["12 eggs", DAIRY], ["Butter", DAIRY], ["Peanut butter", DRY], ["Cheddar cheese", DAIRY],
    ["Bread", DRY], ["Coffee", SAUCE], ["Tea", SAUCE], ["Orange juice", SAUCE], ["Oranges", VEG], ["Apples x6", VEG], ["Cherry tomatoes", VEG], ["Tomato ketchup", SAUCE], ["Red pepper", VEG], ["Black pepper", SAUCE], ["Potatoes", VEG], ["Potato crisps", DRY],
    ["Chicken breast", MEAT], ["Chicken stock", STOCK], ["Stock cubes", STOCK], ["Bacon", MEAT], ["Salmon fillets", FISH], ["Tuna", FISH], ["Tinned tuna", DRY], ["Fresh basil", HERB], ["Dried oregano", SAUCE], ["Ground cumin", SAUCE], ["Olive oil", SAUCE], ["Rice", DRY], ["Dark chocolate", DRY], ["Chocolate milk", DAIRY], ["Milk chocolate", DRY], ["Ice cream", DAIRY], ["Bananas", VEG], ["Frozen peas", VEG], ["Sour cream", DAIRY], ["Salt", SAUCE], ["Sugar", DRY],
    ["Leche", DAIRY], ["Leche de coco", DRY], ["Huevos", DAIRY], ["Pan", DRY], ["Café", SAUCE], ["Zumo de naranja", SAUCE], ["Naranjas", VEG], ["Pechuga de pollo", MEAT], ["Caldo de pollo", STOCK], ["Aceite de oliva", SAUCE], ["Atún en lata", DRY], ["Manzanas", VEG], ["Queso rallado", DAIRY], ["Limones", VEG], ["Cerveza", SAUCE],
  ])("%s", (n, s) => expect(aisle(n)).toBe(s));
  it.each(["Toilet paper", "Washing up liquid", "Papel higiénico", "Cat food", "Batteries", "Baking paper", "Dog food", "x", ""])("%s is not food for a section", (n) => expect(aisle(n)).toBe(-1));
  it("asks the recipes about a product it does not know", () => { const known = (n: string) => (n === "Gochugaru" ? 6 : -1); expect(aisle("Gochugaru")).toBe(-1); expect(aisle("Gochugaru", known)).toBe(6); });
  it("puts the lines at the end of their sections and keeps the rest apart", () => {
    const b = (n: string) => ({ k: "o:" + n, n, a: "" }), secs = Array.from({ length: 8 }, (_, i) => (i === 2 ? [{ k: "h:egg", n: "Egg", a: "1" }] : []));
    const r = putOwn(secs, ["Milk", "Foil", "Bananas"].map(b));
    expect(r.secs[2].map((x) => x.n)).toEqual(["Egg", "Milk"]); expect(r.secs[3].map((x) => x.n)).toEqual(["Bananas"]); expect(r.rest.map((x) => x.n)).toEqual(["Foil"]); expect(secs[2]).toHaveLength(1);
  });
});
