// Chef's words in search: "parmesan foam" must also look for "parmesan espuma", and so on. Run: npm run unit
import { describe, it, expect, vi } from "vitest";
vi.mock("../../src/core/store.svelte", () => ({ read: (_k: string, d: unknown) => d, write: () => {}, onOutside() {}, KEYS: {} }));
(globalThis as any).location = { href: "https://app.toquebook.app/v3/" };
const { queryAlts, pickMatch, warmSearch } = await import("../../src/core/catalog");
const { maxMin, guests, esStart, enToEs, esToEn, relax, wantsIdeas, potWords } = await import("../../src/core/plainSearch");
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
  it("a Spanish word is not a slip of an English one", () => { for (const q of ["lasaña", "macarrones", "galletas"]) expect(queryAlts(q)[0][0]).toMatch(/^(lasana|macarrone|galleta)/); expect(has("ternera guisada", "beef stew")).toBe(true); });
  it("reads tomatoe and potatoe as one tomato, one potato", () => {
    expect(queryAlts("tomatoe soup")[0]).toEqual(["tomato", "soup"]);
    expect(queryAlts("potatoes")[0]).toEqual(["potato"]);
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

describe("what is in the fridge", () => {
  it("reads Spanish from the first letters", () => {
    expect(esStart("poll")).toBe("chicken"); expect(esStart("pan")).toBe("bread"); expect(esStart("carne picada")).toBe("mince"); expect(esStart("xyz")).toBe("");
    expect(enToEs("chicken")).toBe("pollo"); expect(enToEs("tuna")).toBe("atún"); expect(enToEs("miso")).toBe("miso");
  });
  it("chicken is not its stock, potatoes are not sweet potatoes", () => {
    const chicken = pickMatch("chicken"), rice = pickMatch("rice"), potato = pickMatch("potato"), mince = pickMatch("beef mince");
    expect(chicken("Chicken thighs")).toBe(true); expect(chicken("Chicken stock")).toBe(false); expect(chicken("Chicken legs, skin-on")).toBe(true);
    expect(rice("Basmati rice")).toBe(true); expect(rice("Rice vinegar")).toBe(false); expect(rice("Licorice")).toBe(false);
    expect(potato("Floury potatoes")).toBe(true); expect(potato("Sweet potatoes")).toBe(false);
    expect(mince("Beef mince, 5% fat")).toBe(true); expect(mince("Minced beef")).toBe(true); expect(mince("Beef chuck")).toBe(false);
  });
});

describe("home dishes for a search", async () => {
  const { homeHits } = await import("../../src/core/catalog"), d = (await import("../../src/core/sets.json")).default as any, all = Object.entries(d.r) as any;
  const names = (q: string, l: "en" | "es" = "en") => homeHits(all, q, l).map((x) => d.r[x.id]);
  it("another name or a slip", () => { expect(names("ternera guisada", "es").length).toBeGreaterThan(0); expect(names("lasagna")[0].n[0]).toMatch(/lasagne/i); expect(names("lasange")[0].n[0]).toMatch(/lasagne/i); expect(names("shrimp").length).toBe(names("prawn").length); });
  it("vegan, vegetarian, without gluten", () => {
    const v = names("vegan dinner"); expect(v.length).toBeGreaterThan(5); expect(v.every((h: any) => h.dt > 1)).toBe(true);
    expect(names("vegetarian lasagne").every((h: any) => h.dt > 0)).toBe(true); expect(names("gluten free dinner").every((h: any) => !h.al.includes(1))).toBe(true);
  });
  it("an empty search gives everything", () => expect(names("").length).toBe(all.length));
});

describe("the numbers in a search", () => {
  it("minutes", () => { expect(maxMin("quick pasta")).toBe(35); expect(maxMin("cena rápida")).toBe(35); expect(maxMin("20 minute dinner")).toBe(20); expect(maxMin("pasta en 30 minutos")).toBe(30); expect(maxMin("pasta")).toBe(0); expect(maxMin("breakfast")).toBe(0); });
  it("guests", () => { expect(guests("soup for 80 people")).toEqual({ q: "soup", n: 80 }); expect(guests("100 pax beef stew")).toEqual({ q: "beef stew", n: 100 }); expect(guests("7 up cake")).toEqual({ q: "7 up cake", n: 0 }); });
});

describe("the words of the cards read ahead while the phone is idle", () => {
  it("come in parts and leave the search as it is", async () => {
    let n = 0; await warmSearch(async () => { n++; });
    expect(n).toBeGreaterThan(0);
    expect(queryAlts("parmesan foam")[0]).toEqual(["parmesan", "foam"]);
  });
});
