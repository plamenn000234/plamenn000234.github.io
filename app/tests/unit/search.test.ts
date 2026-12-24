// Chef's words in search: "parmesan foam" must also look for "parmesan espuma", and so on. Run: npm run unit
import { describe, it, expect, vi } from "vitest";
vi.mock("../../src/core/store.svelte", () => ({ read: (_k: string, d: unknown) => d, write: () => {}, KEYS: {} }));
(globalThis as any).location = { href: "https://app.toquebook.app/v3/" };
const { queryAlts } = await import("../../src/core/catalog");
const { esToEn, relax, wantsIdeas, potWords } = await import("../../src/core/plainSearch");
const has = (q: string, alt: string) => queryAlts(q).some((toks) => toks.join(" ") === alt);

describe("search synonyms", () => {
  it("finds a card under its kitchen name", () => {
    expect(has("parmesan foam", "parmesan espuma")).toBe(true);
    expect(has("lava cake", "fondant au chocolat")).toBe(true);
    expect(has("floating islands", "ile flottante")).toBe(true);
    expect(has("ox cheek", "beef cheek")).toBe(true);
    expect(has("simple syrup", "sugar syrup")).toBe(true);
    expect(has("shish taouk", "shish tawook")).toBe(true);
  });
  it("keeps the query as typed first", () => {
    expect(queryAlts("parmesan foam")[0]).toEqual(["parmesan", "foam"]);
  });
});

describe("how people at home type", () => {
  it("leaves out the evening, the pot and the wallet", () => {
    expect(relax("Air fryer chicken")).toBe("chicken");
    expect(relax("one pot pasta")).toBe("pasta");
    expect(relax("healthy lunch")).toBe("");
    expect(relax("cena rápida")).toBe("");
    expect(relax("chicken")).toBeNull();
  });
  it("knows when any dinner will do", () => {
    for (const q of ["easy dinner", "meal prep", "30 minute meals", "cena para dos"]) expect(wantsIdeas(q)).toBe(true);
    for (const q of ["chicken dinner", "quick", "dinner rolls"]) expect(wantsIdeas(q)).toBe(false);
    expect(potWords("sheet pan chicken")).toBe(true);
    expect(potWords("pan-roasted cod")).toBe(false);
  });
  it("reads Spanish food words and leaves the rest alone", () => {
    expect(esToEn("arroz con pollo")).toBe("rice chicken");
    expect(esToEn("tortilla de patatas")).toBe("spanish omelette");
    expect(esToEn("camarones")).toBe("prawn");
    for (const q of ["gazpacho", "pan", "chicken with rice", "crème brûlée"]) expect(esToEn(q)).toBe(q);
    expect(has("ensalada", "ensalada")).toBe(true); expect(has("ensalada", "salad")).toBe(true);
  });
  it("does not look for 'and' in sandwich", () => expect(has("chicken and rice", "chicken rice")).toBe(true));
});
