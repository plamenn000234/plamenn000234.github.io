import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { suggest, swap, fits, hasPork, meatHidden, FORMATS, type Brief, type Lib } from "../../src/core/menuIdea";
import type { Recipe } from "../../src/core/catalog";

// the real library, read the way catalog.ts reads it
const j = JSON.parse(readFileSync(new URL("../../../index.json", import.meta.url), "utf8"));
const R: Recipe[] = j.r.map((a: any[]) => ({ id: a[0], name: a[1], t: a[1].split(" · ")[0], s: "", f: a[2], sub: a[3], N: a[4] || 1, pg: a[5], pu: a[6], algs: a[7], kcal: a[8], also: a[9], lines: a[10], diet: a[11], tg: a[12] || [-1, -1, -1] }) as Recipe);
const lib: Lib = { R, folders: j.folders.map((f: [string, string]) => f[0]), prod: j.products.map((p: any[]) => p[0]) };
const need = { veg: true, gf: false, noPork: false, noNuts: false, halal: false };
const wedding: Brief = { style: "buffet", pax: 120, cui: 1, counts: { cold: 3, salad: 2, main: 3, vmain: 1, side: 3, dessert: 2 }, need };

describe("menu ideas from the library", () => {
  it("fills every place with distinct dishes of the right course, one cuisine", () => {
    const { picks } = suggest(wedding, lib, 7);
    expect(picks.length).toBe(14);
    expect(new Set(picks.map((p) => p.r.id)).size).toBe(14);
    const course = { cold: 1, salad: 2, main: 4, vmain: 4, side: 5, dessert: 8 } as Record<string, number>;
    for (const p of picks) { expect(p.r.tg[0]).toBe(course[p.slot]); expect([1, -1]).toContain(p.r.tg[2]); }
    expect(picks.filter((p) => p.slot === "vmain").every((p) => p.r.diet >= 1)).toBe(true);
    expect(picks.filter((p) => p.slot === "side").every((p) => p.r.diet >= 1)).toBe(true);
    const mains = picks.filter((p) => p.slot === "main").map((p) => p.r);
    expect(mains.every((r) => r.diet === 0)).toBe(true);
    expect(new Set(mains.map((r) => r.tg[1])).size).toBe(3); // three different main ingredients
  });
  it("the same seed gives the same menu, another seed another one", () => {
    const a = suggest(wedding, lib, 3).picks.map((p) => p.r.id), b = suggest(wedding, lib, 3).picks.map((p) => p.r.id), c = suggest(wedding, lib, 4).picks.map((p) => p.r.id);
    expect(a).toEqual(b); expect(c).not.toEqual(a);
  });
  it("locked dishes stay; a swap brings a new dish of the same place", () => {
    const first = suggest(wedding, lib, 11).picks;
    const keep = first.filter((p) => p.slot === "main").slice(0, 1);
    const again = suggest(wedding, lib, 12, keep).picks;
    expect(again.some((p) => p.r.id === keep[0].r.id)).toBe(true);
    expect(again.length).toBe(14);
    const i = first.findIndex((p) => p.slot === "side");
    const s = swap(wedding, lib, first, i, 5);
    expect(s?.slot).toBe("side");
    expect(first.some((p) => p.r.id === s!.r.id)).toBe(false);
  });
  it("needs: no pork, no nuts and halal take those dishes out; gluten-free choice in each course", () => {
    const b: Brief = { ...wedding, cui: -1, need: { veg: true, gf: true, noPork: true, noNuts: true, halal: true } };
    for (const seed of [1, 2, 3]) {
      const { picks, notes } = suggest(b, lib, seed);
      expect(picks.length).toBe(14);
      expect(picks.some((p) => hasPork(p.r, lib.prod))).toBe(false);
      expect(picks.some((p) => p.r.algs.includes(8) || p.r.algs.includes(5))).toBe(false);
      for (const s of ["cold", "salad", "main", "side", "dessert"]) expect(picks.filter((p) => p.slot === s).some((p) => !p.r.algs.includes(1))).toBe(true);
      expect(notes.join(" ")).toContain("Halal");
    }
  });
  it("every ready format makes a full menu for chef's pick cuisine", () => {
    for (const f of FORMATS) {
      const b: Brief = { style: f.style, pax: 80, cui: f.cui ?? -2, counts: f.counts, need: { ...need, ...f.need } };
      const want = Object.values(f.counts).reduce((t, n) => t + (n || 0), 0);
      for (const seed of [1, 2]) { const { picks } = suggest(b, lib, seed, [], f.prefer); expect(picks.length, f.name).toBe(want); }
    }
  });
  it("tiny components and sandwiches never become a dish", () => {
    const gel = R.find((r) => /Espresso Gel/.test(r.t));
    if (gel) expect(fits(gel, "dessert", wedding, lib)).toBe(false);
    const club = R.find((r) => /Club Sandwich/.test(r.t) && r.tg[0] === 4);
    if (club) expect(fits(club, "vmain", wedding, lib)).toBe(false);
  });
  it("vegetarian places never get meat; parts of a dish, bases and sweets stay out of savoury places (Plamen 20.12.2026)", () => {
    const byId = (id: string) => R.find((r) => r.id === id)!;
    expect(fits(byId("feec17da"), "vmain", wedding, lib)).toBe(false); // Tagliatelle al Ragù alla Bolognese
    expect(fits(byId("59f017ee"), "cold", wedding, lib)).toBe(false); // Beef for Vitello Tonnato: a part, not the dish
    expect(fits(byId("82048a0b"), "cold", wedding, lib)).toBe(true); // Vitello Tonnato itself, an antipasto
    expect(fits(byId("a0e13745"), "cold", wedding, lib)).toBe(false); // Lemon Meringue Pot is a dessert
    expect(R.filter((r) => r.sub === "Bases & Preparations" && fits(r, "dessert", wedding, lib)).length).toBe(0); // lemon curd, chantilly...
    for (let seed = 1; seed <= 12; seed++) {
      for (const cui of [-2, 1, 5]) {
        const { picks } = suggest({ ...wedding, cui }, lib, seed);
        for (const p of picks.filter((x) => x.slot === "vmain" || x.slot === "side")) expect(meatHidden(p.r, lib.prod), p.r.name).toBe(false);
        expect(picks.filter((p) => p.slot === "cold").some((p) => /sweet/i.test(p.r.sub))).toBe(false);
        const starch = picks.filter((p) => p.slot === "side" && (p.r.tg[1] === 11 || /potato|rice|risotto|pilaf|polenta|couscous|gnocchi/i.test(p.r.t)));
        expect(starch.length, starch.map((p) => p.r.t).join(", ")).toBeLessThanOrEqual(1); // one starch, the other sides vegetables
      }
    }
  });
});
