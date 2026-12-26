// One product under two names ("Flaked almonds", "Almonds, flaked") is one line to buy, one price and one place in stock.
import { beforeAll, describe, expect, it, vi } from "vitest";
vi.hoisted(() => { (globalThis as any).window ??= { addEventListener() {}, matchMedia: () => ({ matches: false, addEventListener() {} }) }; (globalThis as any).document ??= { addEventListener() {}, documentElement: { dataset: {}, classList: { toggle() {}, add() {} } } }; (globalThis as any).location ??= { href: "http://localhost/v3/", hash: "", hostname: "localhost", origin: "http://localhost", protocol: "http:", search: "" }; });
import { readFileSync } from "node:fs";
import { D, R, leadOf, load, namesOf } from "../../src/core/catalog";
import { priceNamed, prices, setNamed, setSup, sup, supOf, tally } from "../../src/core/kitchen.svelte";
import { S, canon, count, receive, toBuy } from "../../src/core/stock.svelte";

beforeAll(async () => {
  vi.stubGlobal("fetch", async () => new Response(readFileSync("../index.json", "utf8")));
  await load();
});
const pi = (n: string) => D.products.findIndex((p) => p[0] === n);

describe("one product under two names", () => {
  it("knows the same words in another order, and one of many", () => {
    expect(namesOf("Flaked almonds")).toEqual(["Almonds, flaked", "Flaked almonds"]);
    expect(namesOf("Red chilli")).toContain("Red chillies");
    expect(namesOf("Something of mine")).toEqual(["Something of mine"]);
  });
  it("loses the same weight to peel and trim under either name (tools/product_trim.txt)", () => {
    const odd = D.products.map((p, i) => [p[0], p[3], D.products[leadOf(i)]] as const).filter(([, k, l]) => k !== l[3]).map(([n, k, l]) => `${n} ${k}, ${l[0]} ${l[3]}`);
    expect(odd).toEqual([]);
  });
  it("keeps different products apart", () => {
    const apart = [["Beef bone marrow", "Beef marrow bones"], ["Almonds, flaked", "Almonds, blanched"], ["Tofu, firm", "Tofu, silken"], ["Dark chocolate 55%", "Dark chocolate 70%"], ["Orange juice, fresh", "Oranges"]];
    for (const [a, b] of apart) if (pi(a) >= 0 && pi(b) >= 0) expect(leadOf(pi(a)), a).not.toBe(leadOf(pi(b)));
    const u = (i: number) => D.products[i][2].replace("L", "kg"); // litres and kilograms of one product add up, pieces never do
    for (let i = 0; i < D.products.length; i++) expect(u(leadOf(i))).toBe(u(i));
  });
  it("puts them on one line of the order", () => {
    const a = pi("Almonds, flaked"), b = pi("Flaked almonds"), one = (i: number) => R.find((r) => r.lines.some((l) => l[0] === i))!;
    const x = tally([{ r: one(a), p: 100 }, { r: one(b), p: 100 }]).secs.flat().filter((e) => /flaked/i.test(e.name) && /almond/i.test(e.name));
    expect(x.map((e) => e.name)).toEqual(["Almonds, flaked"]);
    const need = [a, b].reduce((s, i) => s + [one(a), one(b)].reduce((t, r) => t + r.lines.filter((l) => l[0] === i).reduce((u, l) => u + (l[1] * 100 * D.products[i][3]) / D.products[i][4], 0), 0), 0);
    expect(x[0].q).toBeGreaterThanOrEqual(need - 1e-6);
  });
  it("never repeats a product in a list of 60 dishes", () => {
    const names = tally(R.filter((_, i) => i % 97 === 0).slice(0, 60).map((r) => ({ r, p: 50 }))).secs.flat().map((e) => namesOf(e.name)[0]);
    expect(new Set(names).size).toBe(names.length);
  });
  it("finds a price, a supplier and the stock saved under the other name", () => {
    prices.v["Flaked almonds"] = 9; expect(priceNamed("Almonds, flaked")).toBe(9);
    setNamed(prices.v, "Flaked almonds", 11); expect(prices.v).toEqual({ "Almonds, flaked": 11 });
    setNamed(prices.v, "Almonds, flaked", null); expect(priceNamed("Flaked almonds")).toBeNull();
    sup.v.list.push({ id: "s1", name: "Nuts" }); sup.v.map["Flaked almonds"] = "s1"; expect(supOf("Almonds, flaked")?.id).toBe("s1");
    setSup("Almonds, flaked", ""); expect(supOf("Flaked almonds")).toBeNull();
    S.v.have["Flaked almonds"] = { q: 2, u: "kg" }; receive("Almonds, flaked", 1);
    expect(S.v.have).toEqual({ "Flaked almonds": { q: 3, u: "kg" } }); expect(toBuy("Almonds, flaked", 5)).toEqual({ have: 3, buy: 2, tracked: true });
    expect(canon("peanuts, ROASTED")).toBe("Peanuts, roasted"); count("Roasted peanuts", 4); expect(S.v.have["Peanuts, roasted"].q).toBe(4);
  });
});
