import { describe, expect, it, vi } from "vitest";
vi.hoisted(() => { (globalThis as any).location ??= { href: "http://localhost/v3/", hash: "", hostname: "localhost" }; });
import { weekSteps } from "../../src/core/life";

const items = [{ id: "7d679b2b", days: [1] }];
describe("how far a cook gets with My week", () => {
  it("an empty week is no plan", () => expect(weekSteps({ items: [], done: ["o:Coffee"] }, 3)).toEqual([]));
  it("a week with a dish is planned", () => expect(weekSteps({ items, done: [] }, 0)).toEqual(["plan"]));
  it("a ticked product is shopping, a ticked job is cooking", () => {
    expect(weekSteps({ items, done: ["h:onion"] }, 0)).toEqual(["plan", "shop"]);
    expect(weekSteps({ items, done: ["o:St. Peter.1.c"] }, 0)).toEqual(["plan", "shop"]);
    expect(weekSteps({ items, done: ["7d679b2b.0.c"] }, 0)).toEqual(["plan", "cook"]);
  });
  it("a plan after a week that was cooked is a return", () => expect(weekSteps({ items, done: [] }, 1)).toEqual(["plan", "again"]));
});
