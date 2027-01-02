// Product names in the Spanish interface: shown in Spanish, saved in English, understood in both.
import { beforeAll, describe, expect, it, vi } from "vitest";
vi.hoisted(() => { (globalThis as any).window ??= { addEventListener() {}, matchMedia: () => ({ matches: false, addEventListener() {} }) }; (globalThis as any).document ??= { addEventListener() {}, documentElement: { dataset: {}, classList: { toggle() {}, add() {} } } }; (globalThis as any).location ??= { href: "http://localhost/v3/", hash: "", hostname: "localhost", origin: "http://localhost", protocol: "http:", search: "" }; });
import { readFileSync } from "node:fs";
import { D, R, findProducts, leadOf, libName, load, namesOf, prodIndex } from "../../src/core/catalog";
import { orderText, ord, tally } from "../../src/core/kitchen.svelte";
import { S, canon, receive } from "../../src/core/stock.svelte";
import { namesReady, pn, setLang, titlesReady } from "../../src/core/i18n.svelte";
import { SAME } from "../../src/core/sameProduct";

beforeAll(async () => {
  vi.stubGlobal("fetch", async (u: string) => { const p = /(?:es|r)\/[^/?]+\.json|index\.json/.exec(String(u)); return p ? new Response(readFileSync("../" + p[0], "utf8")) : new Response("", { status: 404 }); });
  setLang("es"); await load();
});

describe("names in Spanish", () => {
  it("translates what a kitchen buys most", async () => {
    await namesReady();
    expect(pn("Butter")).toBe("Mantequilla"); expect(pn("Lemons (for juice)")).toBe("Limones (para zumo)"); expect(pn("Something of mine")).toBe("Something of mine");
    const use = D.products.map(() => 0); for (const r of R) for (const [i] of r.lines) use[i]++;
    const top = use.map((n, i) => [n, i]).filter(([n]) => n >= 4).map(([, i]) => D.products[i][0]);
    const same = top.filter((n) => pn(n) === n); // names that are the same in both languages: Tahini, Mozzarella, Kimchi
    expect(same.length / top.length).toBeLessThan(0.15);
  });
  it("understands a product typed in Spanish, and keeps the English name in the data", () => {
    expect(libName("mantequilla")).toBe("Butter"); expect(libName("no existe")).toBeNull();
    receive("Mantequilla", 2); expect(Object.keys(S.v.have)).toEqual(["Butter"]); expect(canon("mantequilla")).toBe("Butter");
    expect(D.products[prodIndex(libName("cebolla")!)][0]).toBe("Onion");
    expect(findProducts("cebolla", 8, true).map((i) => D.products[i][0])).toContain("Onion");
  });
  it("writes the order in Spanish and in English", () => {
    const r = R.find((x) => x.lines.some(([i]) => D.products[i][0] === "Butter"))!;
    ord.v.lines = [{ id: r.id, pax: 20, mode: "plated", gpg: null, pre: null, k: 1 }];
    expect(orderText()).toContain("Mantequilla — "); setLang("en"); expect(orderText()).toContain("Butter — "); setLang("es");
  });
  it("writes the dishes of the order in Spanish too", async () => {
    await titlesReady(); const r = R.find((x) => x.name === "Chocolate Fondant · Molten Dark Chocolate Cake")!;
    ord.v.lines = [{ id: r.id, pax: 20, mode: "plated", gpg: null, pre: null, k: 1 }];
    expect(orderText()).toContain("- Coulant de chocolate · "); expect(orderText()).not.toContain("Fondant");
    setLang("en"); expect(orderText()).toContain("- Chocolate Fondant · Molten Dark"); setLang("es");
  });
});
describe("one product under two different names", () => {
  it("knows every name of the list, once", () => {
    const all = SAME.flat(), lib = new Set(D.products.map((p) => p[0]));
    expect(all.filter((n) => !lib.has(n))).toEqual([]); expect(new Set(all).size).toBe(all.length);
  });
  it("adds corn starch and cornstarch, and cream in kilograms and in litres", () => {
    expect(namesOf("Cornstarch")).toContain("Corn starch"); expect(namesOf("Whipping cream")).toContain("Cream 35%");
    const at = (n: string) => D.products.findIndex((p, i) => p[0] === n && R.some((r) => r.lines.some((l) => l[0] === i))), one = (i: number) => R.find((r) => r.lines.some((l) => l[0] === i))!;
    const a = at("Cream 35%"), b = at("Whipping cream"), x = tally([{ r: one(a), p: 100 }, { r: one(b), p: 100 }]).secs.flat().filter((e) => namesOf(e.name).includes("Cream 35%"));
    expect(x.length).toBe(1); expect(leadOf(a)).toBe(leadOf(b));
  });
  it("keeps apart what a chef buys apart", () => {
    for (const [a, b] of [["Beef stock", "Veal stock"], ["Cream 33 %", "Cream 35%"], ["Chestnut mushrooms", "Button mushrooms, small"], ["Dark soy sauce", "Light soy sauce"], ["Baking soda", "Baking powder"], ["Corn starch", "Cornmeal"]]) expect(namesOf(a), a).not.toContain(b);
  });
});
