import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
vi.mock("../../src/core/store.svelte", () => ({ read: (_k: string, d: unknown) => d, write: () => {}, KEYS: {} }));
import { curText, setDec } from "../../src/core/dec";
import { knownScore } from "../../src/core/known";
import { seasonFew } from "../../src/core/year";
import { countWords, whenLabel } from "../../src/core/seasonText";

describe("prices as people write them", () => {
  afterEach(() => setDec(false));
  it("the sign stands before the number in English", () => { expect(curText(12.8, "£")).toBe("£12.80"); expect(curText(1250, "$")).toBe("$1250.00"); });
  it("a code of letters keeps a space", () => expect(curText(12.8, "CHF")).toBe("CHF\u00a012.80"));
  it("the minus goes first", () => expect(curText(-3.456, "€")).toBe("−€3.46"));
  it("in Spanish the sign follows the number", () => { setDec(true); expect(curText(12.8, "€")).toBe("12,80\u00a0€"); });
  it("no number, no price", () => { expect(curText(null, "€")).toBe("–"); expect(curText(NaN, "€")).toBe("–"); expect(curText(Infinity, "€")).toBe("–"); });
});

describe("days to a holiday", () => {
  afterEach(() => vi.useRealTimers());
  const at = (s: string) => { vi.useFakeTimers(); vi.setSystemTime(new Date(s)); };
  it("counts calendar days: on 29 December it is two days to the 31st", () => { at("2026-12-29T19:00:00"); expect(whenLabel("2026-12-31", "days to 31.12")).toBe("2 days to 31.12"); });
  it("the day before is one day, not one days", () => { at("2026-12-30T08:00:00"); expect(whenLabel("2026-12-31", "days to 31.12")).toBe("1 day to 31.12"); });
  it("the big number on the holiday card has its word in the same number", () => { expect(countWords("days to 24.12", 1)).toBe("day to 24.12"); expect(countWords("days to 24.12", 3)).toBe("days to 24.12"); });
});

describe("known dishes first", () => {
  it("a classic, then a take on it, then the rest", () => {
    expect(knownScore("Classic Caesar Salad", 1)).toBeGreaterThan(knownScore("Chicken Caesar Salad · Buffet batch", 1));
    expect(knownScore("Chicken Caesar Salad · Buffet batch", 1)).toBeGreaterThan(knownScore("Celeriac, Apple & Walnut Slaw", 1));
  });
  it("reads the plain name after the local one", () => expect(knownScore("Boeuf Bourguignon · Beef Stew in Red Wine", 1)).toBeGreaterThan(1));
  it("a canapé or a kids' plate of a classic is not the classic", () => expect(knownScore("Canapé · Mini Beef Wellington", 1)).toBeLessThan(knownScore("Beef Wellington", 1)));
  it("a word inside another word does not count", () => expect(knownScore("Älplermagronen · Swiss Alpine Macaroni", 1)).toBe(0));
  it("the library has a few dozen known dishes for the first screen of every course", () => {
    const r = JSON.parse(readFileSync(new URL("../../../index.json", import.meta.url), "utf8")).r as any[], n = new Map<number, number>();
    for (const x of r) if (knownScore(x[1], 1) >= 4) n.set(x[12][0], (n.get(x[12][0]) || 0) + 1);
    for (const c of [0, 1, 2, 3, 4, 5, 8, 9]) expect(n.get(c) || 0, "course " + c).toBeGreaterThan(5);
  });
});

describe("ready sets on the first screen at home", () => {
  const W = ["a", "b", "c", "d", "e", "f", "g"];
  it("starts with the set of this week and adds two from the next weeks", () => { const x = seasonFew(W, 0); expect(x[0]).toBe("a"); expect(x).toHaveLength(3); expect(x.every((k) => W.slice(0, 6).includes(k))).toBe(true); });
  it("the other two change every day", () => expect(seasonFew(W, 0)).not.toEqual(seasonFew(W, 1)));
  it("never twice the same set", () => { for (let d = 0; d < 9; d++) { const x = seasonFew(["a", "a", "b", "a", "c"], d); expect(new Set(x).size).toBe(x.length); } });
  it("a short list is shown as it is", () => { expect(seasonFew(["a", "b"], 3)).toEqual(["a", "b"]); expect(seasonFew([], 3)).toEqual([]); });
});
