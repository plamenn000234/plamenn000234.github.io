import { beforeEach, expect, test } from "vitest";

(globalThis as any).location = { href: "http://localhost/v3/", hash: "" };
const { KEYS, read } = await import("../../src/core/store.svelte");
const { okWeeks } = await import("../../src/core/week");

beforeEach(() => localStorage.clear());

test("a list that was saved as something else is read as the default", () => {
  for (const bad of ["{}", "5", '"x"', '{"a":null}']) { localStorage.setItem(KEYS.recent, bad); expect(read(KEYS.recent, [])).toEqual([]); }
  localStorage.setItem(KEYS.recent, '["a",null,"b"]'); expect(read(KEYS.recent, [])).toEqual(["a", "b"]);
});
test("an object that was saved as something else is read as the default", () => {
  for (const bad of ["[]", "5", '"x"']) { localStorage.setItem(KEYS.learn, bad); expect(read(KEYS.learn, { done: {} })).toEqual({ done: {} }); }
  localStorage.setItem(KEYS.learn, '{"done":{"l1":1}}'); expect(read(KEYS.learn, { done: {} })).toEqual({ done: { l1: 1 } });
});
test("a plain value or no default lets any saved kind through", () => {
  localStorage.setItem(KEYS.order, '{"pax":3}'); expect(read(KEYS.order, null)).toEqual({ pax: 3 });
  localStorage.setItem(KEYS.tour, '"1"'); expect(read(KEYS.tour, 0)).toBe("1");
});
test("past weeks without a date or dishes are left out", () => {
  const good = { start: "2026-12-14", people: 2, items: [] };
  expect(okWeeks([good, {}, { start: "soon", items: [] }, { start: "2026-12-07" }] as any)).toEqual([good]);
});
