// The order of what a search finds: the dish people mean when they type one word comes before the alphabet.
import { beforeAll, describe, expect, it, vi } from "vitest";
vi.hoisted(() => { (globalThis as any).window ??= { addEventListener() {}, matchMedia: () => ({ matches: false, addEventListener() {} }) }; (globalThis as any).document ??= { addEventListener() {}, documentElement: { dataset: {}, classList: { toggle() {}, add() {} } } }; (globalThis as any).location ??= { href: "http://localhost/v3/", hash: "", hostname: "localhost", origin: "http://localhost", protocol: "http:", search: "" }; });
import { readFileSync } from "node:fs";
import { recipeOfDay } from "../../src/core/daypick";
import { known, load, search } from "../../src/core/catalog";

beforeAll(async () => { vi.stubGlobal("fetch", async () => new Response(readFileSync("../index.json", "utf8"))); await load(); });
const top = (q: string, n = 8, home = false) => search({ q, coll: -1, diet: 0, free: new Set(), low: false, sort: "rel", home }).list.slice(0, n).map((r) => r.t);

describe("search puts the known dish first", () => {
  it("one product or one kind of dish: the classics are on the first screen", () => {
    expect(top("chicken").join("|")).toMatch(/Roast Chicken|Butter Chicken|Chicken Schnitzel/i);
    expect(top("soup").join("|")).toMatch(/French Onion Soup|Tomato Soup|Miso Soup/i); expect(top("soup")).not.toContain("Soup-e Jo");
    expect(top("salad").join("|")).toMatch(/Caesar Salad|Greek Salad/i); expect(top("cake").join("|")).toMatch(/Carrot Cake|Black Forest Cake/i);
  });
  it("the exact name wins over everything", () => { expect(top("fish and chips", 1)[0]).toMatch(/^Fish (and|&) Chips/i); expect(top("chicken soup", 1)[0]).toBe("Chicken Soup"); expect(top("beef burger", 1)[0]).toMatch(/^Beef Burger/); });
  it("does not fill the first screen with one dish", () => { for (const q of ["pizza", "burger", "stew", "fish"]) { const t = top(q, 6); expect(new Set(t).size, q + ": " + t.join("|")).toBeGreaterThan(4); } });
  it("the alphabet stays when the person asks for it", () => { const t = search({ q: "soup", coll: -1, diet: 0, free: new Set(), low: false, sort: "az" }).list.map((r) => r.t); expect(t[0] <= t[1]).toBe(true); });
});

describe("the recipe of the day", () => {
  it("is a dish people know by name, and changes from day to day", () => {
    const l = Array.from({ length: 60 }, (_, d) => recipeOfDay(20800 + d)!);
    expect(l.filter((r) => known(r) < 3).map((r) => r.t)).toEqual([]);
    expect(new Set(l.map((r) => r.id)).size).toBeGreaterThan(55);
    expect(l.some((r) => /Sauce$|^Béchamel/.test(r.t) || /Mulled/.test(r.t))).toBe(false);
  });
});
