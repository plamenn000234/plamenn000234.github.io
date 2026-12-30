// What was cooked at home and whether to cook it again.
import { describe, expect, it } from "vitest";
import { ask, cleanDiary, cooked, history, liked, mark, skipped, months, uncook } from "../../src/core/diary";
import type { Cooked } from "../../src/core/diary";
const e = (k: string, d: string, m?: 1 | 0 | -1): Cooked => ({ k, d, ...(m === undefined ? {} : { m }) });

describe("the diary page", () => {
  it("a dish has one line a day, also in a copy put together by hand", () => { expect(cleanDiary([{ k: "a", d: "2026-12-29" }, { k: "a", d: "2026-12-29", m: 1 }, { k: "a", d: "2026-12-28" }])).toEqual([{ k: "a", d: "2026-12-29" }, { k: "a", d: "2026-12-28" }]); });
  const l = [{ k: "b", d: "2027-01-02" }, { k: "a", d: "2026-12-29", m: 1 as const }, { k: "b", d: "2026-12-30", m: 0 as const }];
  it("a wrong tap goes away, the other days stay", () => { expect(uncook(l, "b", "2027-01-02")).toEqual(l.slice(1)); expect(uncook(l, "x", "2027-01-02")).toEqual(l); });
  it("months from the newest, days from the newest", () => { expect(months(l).map((m) => [m.k, m.rows.map((r) => r.d)])).toEqual([["2027-01", ["2027-01-02"]], ["2026-12", ["2026-12-30", "2026-12-29"]]]); });
});
describe("cooking diary", () => {
  it("writes a dish once a day, newest first", () => {
    let l = cooked([], "a", "2026-12-01"); l = cooked(l, "a", "2026-12-01"); l = cooked(l, "b", "2026-12-02");
    expect(l).toEqual([e("b", "2026-12-02"), e("a", "2026-12-01")]);
  });
  it("keeps the newest 400", () => { let l: Cooked[] = []; for (let i = 0; i < 420; i++) l = cooked(l, "d" + i, "2026-12-01"); expect(l).toHaveLength(400); expect(l[0].k).toBe("d419"); });
  it("counts a dish and remembers the last answer, also when the newest time has none yet", () => {
    const l = [e("a", "2026-12-20"), e("b", "2026-12-11", -1), e("a", "2026-12-01", 1)];
    expect(history(l, "a")).toEqual({ n: 2, last: "2026-12-20", m: 1 });
    expect(history(l, "c")).toEqual({ n: 0, last: "", m: undefined });
  });
  it("marks the last time it was cooked; a dish never cooked here gets an entry for today", () => {
    expect(mark([e("a", "2026-12-20"), e("a", "2026-12-01", -1)], "a", 1, "2026-12-29")).toEqual([e("a", "2026-12-20", 1), e("a", "2026-12-01", -1)]);
    expect(mark([], "a", 1, "2026-12-29")).toEqual([e("a", "2026-12-29", 1)]);
  });
  it("likes and skips by the last answer only", () => {
    const l = [e("a", "2026-12-20", -1), e("a", "2026-12-01", 1), e("b", "2026-12-02", 1), e("c", "2026-12-02")];
    expect(liked(l)).toEqual(["b"]); expect(skipped(l)).toEqual(["a"]);
  });
  it("asks about the newest dish without an answer, from the next day and for a week", () => {
    const l = [e("a", "2026-12-28"), e("b", "2026-12-27"), e("c", "2026-12-10")];
    expect(ask(l, "2026-12-28")).toBe("b"); expect(ask(l, "2026-12-29")).toBe("a");
    expect(ask([e("a", "2026-12-28", 0)], "2026-12-29")).toBe(""); expect(ask([e("c", "2026-12-10")], "2026-12-29")).toBe("");
  });
  it("reads a broken or foreign record as what is good in it", () => {
    expect(cleanDiary(null)).toEqual([]); expect(cleanDiary([{ k: "a", d: "2026-12-01", m: 1 }, { k: 5 }, "x", { k: "b", d: "soon" }, { k: "c", d: "2026-12-02", m: 9 }])).toEqual([e("a", "2026-12-01", 1), e("c", "2026-12-02")]);
  });
});
