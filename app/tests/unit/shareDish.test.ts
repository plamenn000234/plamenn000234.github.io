import { afterEach, describe, expect, it } from "vitest";
import data from "../../src/core/sets.json";
import type { HomeData } from "../../src/core/home";
import { shareDish } from "../../src/core/shareDish";
import { setRegion } from "../../src/core/region";
const D = data as unknown as HomeData, dish = (k: string) => Object.values(D.r).find((h) => h.k === k)!;
afterEach(() => setRegion("eu"));
describe("a home dish as a message", () => {
  it("has the amounts for the portions chosen, every step and the link that opens the same portions", () => {
    const h = dish("goulash"), t = shareDish(h, 8, "en");
    expect(t.split("\n")[0]).toBe("Beef goulash, 8 portions"); expect(t).toContain("Beef chuck: 1.3 kg"); expect(t).toContain(h.s.length + ". "); expect(t).toMatch(/https:\/\/toquebook\.app\/meal-prep\/recipes\/beef-goulash\/\?p=8$/);
    expect(t).not.toMatch(/[{}]|undefined/);
  });
  it("speaks Spanish", () => { const t = shareDish(dish("goulash"), 4, "es"); expect(t).toContain("Aguja de ternera"); expect(t).not.toContain("Beef chuck"); expect(t).toMatch(/\/es\/meal-prep\/recetas\/gulash-de-ternera\/\?p=4$/); });
  it("a side dish has no page on the website: its link opens the app", () => expect(shareDish(Object.values(D.sd)[0], 2, "en", true)).toMatch(/app\.toquebook\.app\/v3\/#h-[a-z]+\?p=2$/));
  it("is clean for every dish", () => { for (const h of Object.values(D.r)) for (const l of ["en", "es"] as const) expect(shareDish(h, 3, l), h.k).not.toMatch(/[{}]|undefined|NaN/); });
});
