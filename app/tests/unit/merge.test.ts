// Two devices of one cook that were changed apart (one without internet): nothing that was added on either may be lost.
import { beforeEach, describe, expect, test, vi } from "vitest";
vi.hoisted(() => { (globalThis as any).location ??= { href: "http://localhost/v3/", hash: "" }; });
import { KEYS, Persisted, changedHere, mergeIn, mtimes, setBase, write } from "../../src/core/store.svelte";
import { join } from "../../src/core/merge";

const put = (k: string, v: unknown, mt: number) => { localStorage.setItem(k, JSON.stringify(v)); localStorage.setItem("cs-mt", JSON.stringify({ ...mtimes(), [k]: mt })); };
const has = (k: string) => JSON.parse(localStorage.getItem(k)!);
const copy = (data: Record<string, unknown>, mt: Record<string, number>) => ({ app: "chefsheet", data, mt });
beforeEach(() => localStorage.clear());

describe("the copy of another device", () => {
  test("a part changed only there is taken, one changed only here stays", () => {
    setBase({ [KEYS.favs]: 10, [KEYS.prices]: 10 }); put(KEYS.favs, ["a"], 10); put(KEYS.prices, { Butter: 9 }, 20);
    const r = mergeIn(copy({ [KEYS.favs]: [], [KEYS.prices]: { Butter: 8 } }, { [KEYS.favs]: 30, [KEYS.prices]: 10 }));
    expect(has(KEYS.favs)).toEqual([]); expect(has(KEYS.prices)).toEqual({ Butter: 9 }); expect(r).toMatchObject({ n: 1, joined: 0 });
  });
  test("a list changed on both is joined and goes back to the server", () => {
    setBase({ [KEYS.favs]: 10 });
    for (const [here, there] of [[20, 30], [30, 20]]) { put(KEYS.favs, ["old", "here"], here); const r = mergeIn(copy({ [KEYS.favs]: ["old", "there"] }, { [KEYS.favs]: there })); expect(has(KEYS.favs).sort()).toEqual(["here", "old", "there"]); expect(r.joined).toBe(1); expect(mtimes()[KEYS.favs]).toBeGreaterThan(30); setBase({ [KEYS.favs]: 10 }); }
  });
  test("this week is one plan: the later one wins whole", () => {
    setBase({ [KEYS.week]: 10 }); put(KEYS.week, { items: [1] }, 20); mergeIn(copy({ [KEYS.week]: { items: [2] } }, { [KEYS.week]: 30 })); expect(has(KEYS.week)).toEqual({ items: [2] });
  });
  test("signing in on a second device keeps what was saved there before", () => {
    put(KEYS.favs, ["here"], 20); mergeIn(copy({ [KEYS.favs]: ["there"] }, { [KEYS.favs]: 30 }), true); expect(has(KEYS.favs).sort()).toEqual(["here", "there"]);
  });
  test("an open screen shows it at once and does not write its old copy over it", () => {
    put(KEYS.favs, ["a"], 10); setBase({ [KEYS.favs]: 10 }); const f = new Persisted<string[]>(KEYS.favs, []);
    const r = mergeIn(copy({ [KEYS.favs]: ["a", "b"] }, { [KEYS.favs]: 30 })); expect(r.stale).toBe(false); expect([...f.v]).toEqual(["a", "b"]);
    f.set([...f.v, "c"]); expect(has(KEYS.favs)).toEqual(["a", "b", "c"]);
  });
});
describe("a phone with a slow clock", () => {
  test("its change after the meeting still counts as the later one", () => {
    const ahead = Date.now() + 3600e3; put(KEYS.week, { items: [1] }, ahead); setBase({ [KEYS.week]: ahead });
    write(KEYS.week, { items: [2] }); expect(mtimes()[KEYS.week]).toBeGreaterThan(ahead);
    mergeIn(copy({ [KEYS.week]: { items: [1] } }, { [KEYS.week]: ahead })); expect(has(KEYS.week)).toEqual({ items: [2] });
  });
  test("what was changed before the app was closed is known at the next start", () => {
    expect(changedHere(5)).toBe(false); put(KEYS.favs, ["a"], 10); setBase({ [KEYS.favs]: 10 }); expect(changedHere(50)).toBe(false);
    write(KEYS.favs, ["a", "b"]); expect(changedHere(Date.now() + 3600e3)).toBe(true);
    localStorage.removeItem("cs-mt-base"); put(KEYS.favs, ["a"], 10); expect(changedHere(5)).toBe(true); expect(changedHere(50)).toBe(false); // an app from before the base was kept
  });
});
describe("joining two lists", () => {
  test("own recipes: both, and the later edition of the same one", () => expect(join(KEYS.mine, [{ id: "1", name: "late", updatedAt: 9 }, { id: "2" }], [{ id: "1", name: "early", updatedAt: 5 }, { id: "3" }])).toEqual([{ id: "1", name: "late", updatedAt: 9 }, { id: "3" }, { id: "2" }]));
  test("temperature log: every line, newest first", () => expect(join(KEYS.haccp, { temps: [{ id: "b", at: 5 }, { id: "a", at: 1 }] }, { on: true, temps: [{ id: "c", at: 3 }, { id: "a", at: 1 }] })).toMatchObject({ on: true, temps: [{ id: "b" }, { id: "c" }, { id: "a" }] }));
  test("diary, folders, lessons", () => {
    expect(join(KEYS.diary, [{ k: "x", d: "2027-01-01", m: 1 }], [{ k: "x", d: "2027-01-01" }, { k: "y", d: "2027-01-02" }])).toEqual([{ k: "y", d: "2027-01-02" }, { k: "x", d: "2027-01-01", m: 1 }]);
    expect(join(KEYS.folders, [{ id: "f", n: "Old", ids: ["1"] }], [{ id: "f", n: "New", ids: ["2"] }])).toEqual([{ id: "f", n: "New", ids: ["2", "1"] }]);
    expect(join(KEYS.learn, { name: "", done: { l1: 1 } }, { name: "Ana", done: { l2: 1 }, quiz: {} })).toMatchObject({ name: "Ana", done: { l1: 1, l2: 1 } });
  });
  test("a damaged side never stops it", () => { for (const bad of [5, "x", [null], {}]) for (const k of [KEYS.favs, KEYS.haccp, KEYS.learn, KEYS.notes, KEYS.sup, KEYS.stock]) expect(() => { join(k, bad, { a: 1 }); join(k, ["a"], bad); }).not.toThrow(); });
});
