// Chef's words in search: "parmesan foam" must also look for "parmesan espuma", and so on. Run: npm run unit
import { describe, it, expect, vi } from "vitest";
vi.mock("../../src/core/store.svelte", () => ({ read: (_k: string, d: unknown) => d, write: () => {}, KEYS: {} }));
(globalThis as any).location = { href: "https://app.toquebook.app/v3/" };
const { queryAlts } = await import("../../src/core/catalog");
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
