import { describe, it, expect } from "vitest";
import { cardTime, exactMin, minText, equipment, station, lessonsFor, versions } from "../../src/core/cardinfo";
import type { Recipe, Detail } from "../../src/core/catalog";
const D = (steps: string[], name = "SAUCE"): Detail => ({ c: [[name, [], [], steps]] });
const R = (name: string, sub = "") => ({ id: name, name, t: name, sub } as unknown as Recipe);
describe("facts read from the card text", () => {
  it("time: hands-on and waiting, storage lines do not count", () => {
    const t = cardTime(D(["Sear the beef 10 min on each side.", "Braise at 160 °C for 3 h.", "Rest 20 min.", "Keeps 3 days at 0–4 °C.", "Cool to 5 °C within 90 min."]));
    expect(t.total).toBe(10 + 180 + 20);
    expect(t.active).toBe(10);
    expect([3, 13, 60, 105].map(exactMin)).toEqual(["3 min", "13 min", "1 h", "1 h 45 min"]);
    expect(minText(210)).toBe("3 h 30 min"); expect(minText(3 * 1440)).toBe("3 days");
  });
  it("equipment and station", () => {
    expect(equipment(D(["Cook sous vide at 63 °C.", "Roast in the oven at 180 °C.", "Blend smooth."]))).toEqual(["Oven", "Water bath (sous-vide)", "Blender"]);
    expect(equipment(D(["Sear in a smoking pan 60 s per side.", "Pour over smoking-hot oil (200 °C)."]))).toEqual([]); // hot is not a smoker
    expect(equipment(D(["Smoke at 120 °C over oak to core 93 °C."]))).toEqual(["Smoker"]);
    expect(equipment(D(["Coat; fry at 175 °C 4 min until golden."]))).toEqual(["Deep fryer"]);
    expect(equipment(D(["Shallow-fry at 170 °C 2 min per side.", "Fry onion and garlic at 160 °C 8 min."]))).toEqual([]);
    expect(equipment(D(["Beat the cream cheese smooth on low speed."]))).toEqual(["Stand mixer"]);
    expect(station("RED WINE JUS", [], [4, 0, 0])).toBe("Sauce");
    expect(station("TO SERVE", [], [4, 0, 0])).toBe("Pass");
    expect(station("COD", ["Pan-fry"], [4, 5, 0])).toBe("Fish");
  });
  it("lessons and versions", () => {
    expect(lessonsFor(R("Beef Cheeks · Sous-Vide 68 °C"), null)).toEqual([]);
    expect(lessonsFor(R("Sous-Vide Beef Cheeks · 68 °C 24 h"), null)).toEqual(["sous-vide"]);
    const L = [R("Fennel Salami · Dry-Cured"), R("Béchamel"), R("Béchamel · Vegan")];
    expect(lessonsFor(R("Chocolate Salami"), null)).toEqual([]); expect(lessonsFor(L[0], null)).toEqual(["curing"]);
    expect(versions(L[1], L).map((r) => r.name)).toEqual(["Béchamel · Vegan"]);
  });
});
