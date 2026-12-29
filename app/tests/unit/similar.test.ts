// "More like this" under a card, on the real library.
import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { similar } from "../../src/core/similar";
import type { Recipe } from "../../src/core/catalog";
const j = JSON.parse(readFileSync(new URL("../../../index.json", import.meta.url), "utf8"));
const R = j.r.map((a: any[]) => ({ id: a[0], t: a[1].split(" · ")[0], f: a[2], lines: a[10], diet: a[11], tg: a[12] || [-1, -1, -1] })) as Recipe[];
const by = (t: string) => R.find((r) => r.t === t)!;
test("a dish leads to dishes made of the same things", () => {
  expect(similar(by("Classic Caesar Salad"), R).every((x) => /Caesar|salat/i.test(x.t))).toBe(true);
  expect(similar(by("Goulash Soup"), R).length).toBe(4);
});
test("never itself, never a name twice, never meat under a vegetarian card", () => {
  for (let i = 0; i < R.length; i += 97) {
    const r = R[i], l = similar(r, R), names = l.map((x) => x.t.toLowerCase());
    expect(l.length).toBeLessThanOrEqual(4);
    expect(names).not.toContain(r.t.toLowerCase());
    expect(new Set(names).size).toBe(names.length);
    expect(l.every((x) => x.diet >= r.diet)).toBe(true);
  }
});
test("cards the reader does not eat are skipped", () => {
  const r = by("Goulash Soup"), first = similar(r, R)[0];
  expect(similar(r, R, 4, (x) => x.id === first.id).map((x) => x.id)).not.toContain(first.id);
});
