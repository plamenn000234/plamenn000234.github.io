import { describe, it, expect } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { dishArt } from "../../src/core/dishArt";
import { NAMES } from "../../src/core/dishArtNames";
import { CLOSER } from "../../src/core/dishArtMore";
import { HONEST } from "../../src/core/dishArtTruth";
import { SHOWS } from "./dishArtShows";
import { fold, splitName } from "../../src/core/util";

const j = JSON.parse(readFileSync(new URL("../../../index.json", import.meta.url), "utf8"));
const art = (a: any[]) => {
  const [t, s] = splitName(a[1]); let meat = 0, fish = 0;
  for (const [pi, g] of a[10]) { const p = j.products[pi]; if (p[2] === "pcs") continue; if (p[1] === 0) meat += g; else if (p[1] === 1) fish += g; }
  return dishArt({ t: fold(t), s: fold(s), folder: j.folders[a[2]][0], tg: a[12] || [-1, -1, -1], meat, fish, diet: a[11], al: a[7] });
};
const own = (t: string, s = "", tg: [number, number, number] = [4, 9, 0], folder = "Main Courses") => dishArt({ t: fold(t), s: fold(s), folder, tg, meat: 0, fish: 0 });

describe("drawing of a dish", () => {
  it("every card gets a drawing that exists", () => {
    const pics = new Set<string>(j.r.map(art));
    expect([...pics].filter((p) => !existsSync(new URL(`../../../img/dish/${p}.webp`, import.meta.url)))).toEqual([]);
    // the library is not one lettuce and one pot
    expect(pics.size).toBeGreaterThan(400);
  });
  it("every name in the list is a card, once, and every drawing of a second look exists", () => {
    const cards = new Set(j.r.map((a: any[]) => fold(splitName(a[1])[0]).trim().toLowerCase())), names = Object.values(NAMES).flatMap((l) => l.split("|"));
    expect(names.filter((n) => !cards.has(n))).toEqual([]);
    expect(names.filter((n, i) => names.indexOf(n) !== i)).toEqual([]);
    expect([...Object.keys(NAMES), ...CLOSER].filter((p) => !existsSync(new URL(`../../../img/dish/${p}.webp`, import.meta.url)))).toEqual([]);
  });
  it("a drawing shows no meat, egg, nuts, milk or seafood that the card does not have", () => {
    const shows = Object.entries(SHOWS).map(([k, l]) => [Number(k), new Set(l.split(" "))] as const), wrong: string[] = [];
    for (const a of j.r) { const p = art(a); for (const [k, set] of shows) if (set.has(p) && (k ? !a[7].includes(k) : a[11] > 0)) wrong.push(`${p}: ${a[1]}`); }
    // eggs for a station that lists only the fillings, a block of plant butter that looks like butter, nuts beside a jar of peanut butter, shells beside sea urchins
    expect(wrong.filter((w) => !/^egg: Egg Station|^butter: Plant Butter|^nutspread: House Roasted Peanut|^yieldseafood: Sea Urchin/.test(w))).toEqual([]);
    expect(HONEST.filter((p) => !existsSync(new URL(`../../../img/dish/${p}.webp`, import.meta.url)))).toEqual([]);
  });
  it("one drawing does not stand for fifty dishes", () => {
    const n: Record<string, number> = {}; for (const a of j.r) { const p = art(a); n[p] = (n[p] || 0) + 1; }
    expect(Object.entries(n).filter(([, k]) => k > 50)).toEqual([]);
  });
  it("only salads and greens show lettuce", () => {
    const wrong = j.r.filter((a: any[]) => art(a) === "leaf" && a[12][0] !== 2).map((a: any[]) => a[1]);
    expect(wrong).toEqual([]);
  });
  it("the name of the dish decides, its garnish does not", () => {
    expect(own("Dark Chocolate Crémeux", "", [8, -1, 2], "Desserts")).toBe("chocmousse");
    expect(own("Avocado Toast with Poached Egg", "", [0, 9, 1], "Breakfast")).toBe("poachedegg");
    expect(own("Salmon Trout Fish Cakes with Tartare Sauce", "", [4, 5, 3])).toBe("fishcakes");
    expect(own("Tochitură", "Pork & Sausage Stew · Fried Egg", [4, 1, 0])).toBe("beefstew");
    expect(own("Tamarind Okra", "Okra in Tomato & Olive Oil", [4, 9, 5])).toBe("okrapot");
    expect(own("Char Siu Sou", "Barbecued Pork Puffs", [1, 1, 7])).toBe("charsiu");
    expect(own("Dry Martini", "Gin, Dry Vermouth", [10, -1, -1], "Drinks")).toBe("cocktailcoupe");
    expect(own("Peach Iced Tea", "", [10, -1, -1], "Drinks")).toBe("icedtea");
    expect(own("Tempeh Mendoan", "Javanese Battered Tempeh", [1, 12, 7])).toBe("tofu");
  });
  it("a wrong course or a side in the name does not win", () => {
    expect(own("Pierogi z Mięsem", "Braised Pork & Beef Pierogi · Bacon Crackling", [8, -1, 4], "Eastern European")).toBe("halfmoons");
    expect(own("Room Service Cheese Plate", "3 Cheeses × 30 g", [8, 8, 2], "Cheese Course & Trolley")).toBe("cheese");
    expect(own("Roast Pheasant", "Bread Sauce, Game Chips", [10, -1, -1], "Game")).toBe("pheasant");
    expect(own("Gaska s Kiselo Zele", "Roast Goose with Sauerkraut", [4, 3, 0], "Adriatic & Balkan")).toBe("carvedduck");
    expect(own("Sunday Roast", "Roast Chicken · Sage & Onion Stuffing", [4, 3, 3])).toBe("roastchicken");
    expect(own("Roast Potatoes", "Duck Fat · Rosemary", [5, 3, -1], "Sides")).toMatch(/potatoes/);
    expect(own("Steamed Salmon Trout, Cauliflower", "", [4, -1, -1], "Buffet")).toBe("salmon");
    expect(own("Steamed Pork Buns", "", [1, 1, 7], "Pan-Asian")).toBe("steamer");
    expect(own("Cornetto Integrale al Miele", "Wholemeal Honey Croissant", [0, 11, 1], "Italian")).toBe("croissant");
    expect(own("Lahanodolmades", "Cabbage Rolls with Pork, Beef & Rice", [1, 1, 1], "Greek")).toBe("cabbagerolls");
  });
  it("a cook's own card without a course is read from its words", () => {
    const mine = (t: string) => own(t, "", [-1, -1, -1], "My recipes");
    expect(mine("Grandma's apple cake")).toBe("applecake");
    expect(mine("Tomato soup")).toBe("tomatosoup");
    expect(mine("Family secret")).toBe("pot");
    expect(dishArt({ t: "demi", s: "", folder: "My recipes", tg: [-1, -1, -1], semi: true, meat: 0, fish: 0 })).toBe("semi");
  });
});
