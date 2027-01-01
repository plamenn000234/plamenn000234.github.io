// A search of the home dishes that names a time or a number of guests.
import { beforeAll, describe, expect, it, vi } from "vitest";
vi.hoisted(() => { (globalThis as any).window ??= { addEventListener() {}, matchMedia: () => ({ matches: false, addEventListener() {} }) }; (globalThis as any).document ??= { addEventListener() {}, documentElement: { dataset: {}, classList: { toggle() {}, add() {} } } }; (globalThis as any).location ??= { href: "http://localhost/v3/", hash: "", hostname: "localhost", origin: "http://localhost", protocol: "http:", search: "" }; });
import { readFileSync } from "node:fs";
import sets from "../../src/core/sets.json";
import { homeTime, type HomeData } from "../../src/core/home";
import { homeHits, load } from "../../src/core/catalog";
const d = sets as unknown as HomeData, all = Object.entries(d.r);
beforeAll(async () => { vi.stubGlobal("fetch", async () => new Response(readFileSync("../index.json", "utf8"))); await load(); });
const find = (q: string, l: "en" | "es" = "en") => homeHits(all, q, l).map((x) => d.r[x.id]), min = (h: (typeof all)[0][1]) => homeTime(h).total;
describe("time and guests in a search at home", () => {
  it("quick pasta is quick, the quickest first", () => { const t = find("quick pasta"); expect(t.length).toBeGreaterThan(0); for (const h of t) expect(min(h), h.n[0]).toBeLessThanOrEqual(45); expect(t.map(min)).toEqual([...t.map(min)].sort((a, b) => a - b)); expect(find("pasta rapida", "es").length).toBeGreaterThan(0); });
  it("minutes alone give every dish that fits", () => { const t = find("30 minute dinner"); expect(t.length).toBeGreaterThan(5); for (const h of t) expect(min(h)).toBeLessThanOrEqual(30); });
  it("nothing that quick: the quickest there are", () => { const t = find("quick lasagne"); if (find("lasagne").length) expect(t.length).toBe(find("lasagne").length); });
  it("guests are not a word", () => expect(find("chicken for 12 people").map((h) => h.k)).toEqual(find("chicken").map((h) => h.k)));
});
