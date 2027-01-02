import { beforeAll, describe, expect, it, vi } from "vitest";
vi.hoisted(() => { (globalThis as any).location ??= { href: "http://localhost/v3/", hash: "", hostname: "localhost" }; });
import { byId, type Recipe } from "../../src/core/catalog";
import { home, knownSec, neededFor, weekShop, wk } from "../../src/core/weekState.svelte";

const id = (k: string) => Object.entries(home.d!.r).find(([, h]) => h.k === k)![0];
const put = (...ks: string[]) => { for (const k of ks) { const i = id(k); byId.set(i, { id: i, name: k, t: k, s: "", N: 4, algs: [], lines: [], tg: [4, 0, 0], w: [2, 72, 0, 0, 0] } as unknown as Recipe); } wk.v.items = ks.map((k, n) => ({ id: id(k), days: [n * 2 + 1], s: 1 })); };
beforeAll(() => home.load());
describe("which dish needs a product", () => {
  it("names every dish of the week that uses it", () => {
    put("butterchicken", "chilli"); const m = neededFor(), lines = weekShop().hs.secs.flat();
    for (const e of lines) expect(m.get(e.k)?.length, e.k).toBeGreaterThan(0);
    expect(m.get("garlic")?.map((r) => r.name)).toEqual(["butterchicken", "chilli"]); expect([...m.values()].some((l) => l.length === 1)).toBe(true);
  });
  it("says nothing when the week has one dish", () => { put("chilli"); expect(neededFor().size).toBe(0); });
  it("knows the section of a recipe's product in both languages", async () => { expect(knownSec("Ground cumin")).toBe(6); expect(knownSec("ground  CUMIN")).toBe(6); expect(knownSec("Toilet paper")).toBe(-1); });
});
