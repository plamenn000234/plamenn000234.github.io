import { describe, expect, it, vi } from "vitest";
import sets from "../../src/core/sets.json";
import type { HomeData } from "../../src/core/home";
vi.mock("../../src/core/store.svelte", () => ({ read: (_k: string, d: unknown) => d, write: () => {}, onOutside() {}, KEYS: {} }));
(globalThis as any).location = { href: "https://app.toquebook.app/v3/" };
const { portions, toDraft, weigher } = await import("../../src/core/webRecipe");

const w = weigher(sets as unknown as HomeData);
const g = (s: string) => { const r = w(s); return [r.n, r.g]; };

describe("an ingredient line of a web page becomes a name and grams", () => {
  it("takes the weight that is written, metric first", () => {
    expect(g("250 g plain flour")).toEqual(["Plain flour", 250]);
    expect(g("250g plain flour, sifted")).toEqual(["Plain flour, sifted", 250]);
    expect(g("1.5 kg beef chuck, cut into 3 cm cubes")).toEqual(["Beef chuck, cut into 3 cm cubes", 1500]);
    expect(g("2 cups (250 g) all-purpose flour")).toEqual(["All-purpose flour", 250]);
    expect(g("400g/14oz tinned tomatoes")).toEqual(["Tinned tomatoes", 400]);
    expect(g("1 (400g) can chopped tomatoes")).toEqual(["Chopped tomatoes", 400]);
    expect(g("2 x 400g cans chickpeas")).toEqual(["Chickpeas", 800]);
    expect(g("500 ml beef stock")).toEqual(["Beef stock", 500]);
    expect(g("1 litre whole milk")).toEqual(["Whole milk", 1000]);
  });
  it("turns pounds and ounces into grams", () => {
    expect(g("2 pounds beef chuck")).toEqual(["Beef chuck", 907]);
    expect(g("1 1/2 lbs ground beef")).toEqual(["Ground beef", 680]);
    expect(g("8 oz. cream cheese, softened")).toEqual(["Cream cheese, softened", 227]);
    expect(g("1 (14.5 ounce) can diced tomatoes")).toEqual(["Diced tomatoes", 411]);
  });
  it("weighs spoons and cups by the product", () => {
    expect(g("2 tbsp olive oil")).toEqual(["Olive oil", 27]);
    expect(g("1 cup water")).toEqual(["Water", 240]);
    const flour = w("2 cups all-purpose flour").g!; expect(flour).toBeGreaterThan(230); expect(flour).toBeLessThan(290);
    const sugar = w("½ cup sugar").g!; expect(sugar).toBeGreaterThan(90); expect(sugar).toBeLessThan(115);
    const salt = w("1 teaspoon kosher salt").g!; expect(salt).toBeGreaterThan(2.5); expect(salt).toBeLessThan(7);
    expect(w("1 stick butter").g).toBe(113);
  });
  it("weighs pieces by the product, and says the weight is a guess", () => {
    const o = w("2 large onions, diced"); expect(o.n).toBe("Onions, diced"); expect(o.g).toBeGreaterThan(260); expect(o.g).toBeLessThan(400); expect(o.sure).toBe(false);
    expect(g("3 eggs")).toEqual(["Eggs", 150]);
    expect(w("4 cloves garlic, minced").g).toBeGreaterThan(14); expect(w("4 garlic cloves").n).toBe("Garlic");
    expect(w("250 g flour").sure).toBe(true);
  });
  it("takes the middle of a range and mixed fractions", () => {
    expect(g("200-300 g spinach")).toEqual(["Spinach", 250]); expect(g("1 ½ kg potatoes")).toEqual(["Potatoes", 1500]); expect(g("1½kg potatoes")).toEqual(["Potatoes", 1500]); expect(g("0,5 kg patatas")).toEqual(["Patatas", 500]);
  });
  it("loses nothing it can't weigh: the amount stays in the name", () => {
    expect(g("Salt and pepper, to taste")).toEqual(["Salt and pepper, to taste", null]);
    expect(g("2 dragon fruits")).toEqual(["Dragon fruits (2)", null]);
    expect(g("1 bunch of lovage")).toEqual(["Lovage (1 bunch)", null]);
    expect(g("7-up")).toEqual(["7-up", null]);
  });
  it("does not guess wildly", () => {
    expect(w("10 cherry tomatoes").g).toBeLessThan(200); expect(g("1kg/2lb 4oz potatoes")).toEqual(["Potatoes", 1000]); expect(w("1 heaped tsp cornflour").g).toBeLessThan(6);
    expect(g("1 inch piece ginger")).toEqual(["Ginger (1 inch piece)", null]); expect(w("1 celery stalk").g).toBeGreaterThan(30); expect(w("1 red bell pepper, diced").g).toBeGreaterThan(100);
    expect(w("2 large egg yolks").g).toBeLessThan(45); expect(w("1 egg white").g).toBeLessThan(40); expect(w("1 cebolla grande").g).toBeGreaterThan(130); expect(w("juice of 1 lemon").g).toBe(null);
    expect(w("1 lemon, juiced").n).toBe("Lemon, juiced"); expect(w("4 boneless skinless chicken breasts").g).toBeGreaterThan(600); expect(w("1 sweet onion").g).toBeLessThan(200);
  });
  it("reads Spanish lines", () => {
    expect(g("2 cucharadas de aceite de oliva")).toEqual(["Aceite de oliva", 27]); expect(g("500 g de harina")).toEqual(["Harina", 500]);
    expect(w("2 cebollas").g).toBeGreaterThan(180); expect(w("1 taza de azúcar").g).toBeGreaterThan(180);
  });
});

it("portions: the number of people, not of pieces of text", () => {
  expect(["4 servings", "Serves 6-8", "6", "", "Makes 24 cookies", "1 loaf", "Para 4 personas"].map(portions)).toEqual([4, 6, 6, 4, 24, 1, 4]);
});

it("a page becomes a draft for My recipes with its address and allergens to check", () => {
  const d = toDraft({ name: "Pancakes", y: "4 servings", ing: ["200 g flour", "2 eggs", "300 ml milk", "For the topping:", "Maple syrup"], steps: ["Mix.", "Fry."], by: "Jo", url: "https://www.example.com/pancakes" }, w);
  expect(d.name).toBe("Pancakes"); expect(d.N).toBe(4); expect(d.src).toBe("https://www.example.com/pancakes"); expect(d.steps).toEqual(["Mix.", "Fry."]);
  expect(d.ing).toEqual([["Flour", 200], ["Eggs", 100], ["Milk", 300], ["Maple syrup", ""]]);
  expect(d.algs).toEqual([1, 3, 7]); expect(d.lines[1]).toEqual({ was: "2 eggs", n: "Eggs", g: 100, sure: false });
});
