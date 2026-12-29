import { describe, expect, it } from "vitest";
import data from "../../src/core/sets.json";
import type { HomeData } from "../../src/core/home";
import { NO_EAT, fits } from "../../src/core/eat";
import { cookedYear, isSouth, isoWeek, mondayOf, plusDays, yearWeeks } from "../../src/core/year";
const d = data as unknown as HomeData;

describe("52 weeks of dinners", () => {
  it("counts ISO weeks over the turn of the year", () => {
    expect(isoWeek("2027-01-04")).toEqual([2027, 1]); expect(isoWeek("2027-01-03")).toEqual([2026, 53]); expect(isoWeek("2026-12-28")).toEqual([2026, 53]); expect(isoWeek("2027-12-31")).toEqual([2027, 52]);
    expect(mondayOf("2027-01-03")).toBe("2026-12-28"); expect(mondayOf("2027-01-04")).toBe("2027-01-04"); expect(plusDays("2027-02-28", 1)).toBe("2027-03-01");
  });
  it("gives every week a set, the coming week first", () => {
    const y = yearWeeks(d, "2026-12-28", false, NO_EAT);
    expect(y).toHaveLength(52); expect(y[0].mon).toBe("2026-12-28"); expect(y[1].s.id).toBe(d.y!.n[0]); expect(y[51].mon).toBe("2027-12-20");
    for (let i = 1; i < 52; i++) expect(y[i].s.id).not.toBe(y[i - 1].s.id);
    if (new Set(d.y!.n).size === 52) expect(new Set(y.map((x) => x.s.id)).size).toBe(52);
    expect(yearWeeks(d, "2027-01-06", true, NO_EAT)[0].s.id).toBe(d.y!.s[0]);
  });
  it.each([["vegetarian", { no: "v", al: [] }], ["vegan", { no: "w", al: [] }], ["no gluten", { no: "", al: [1] }], ["no fish", { no: "f", al: [] }], ["no milk", { no: "", al: [7] }]])("keeps to what a table eats: %s", (_, e) => {
    const y = yearWeeks(d, "2027-01-04", false, e); expect(y).toHaveLength(52);
    for (const w of y) for (const id of w.f.r) expect(fits(d.r[id], e)).toBe(true);
    for (let i = 3; i < 52; i++) expect(new Set(y.slice(i - 3, i + 1).map((x) => x.s.id)).size).toBe(4); // no set twice within a month
  });
  it("counts the cooked weeks of the last year once", () => {
    const c = cookedYear([{ start: "2027-01-10", set: "comfort" }, { start: "2027-01-03", set: "asian" }, { start: "2027-01-05" }, { start: "2025-12-01", set: "old" }, { start: "2027-02-07", set: "later" }], "2027-01-14");
    expect(c.n).toBe(2); expect(c.last.get("comfort")).toBe("2027-01-10"); expect(c.last.has("old")).toBe(false); expect(c.last.has("later")).toBe(false);
  });
  it("knows where January is summer", () => {
    for (const z of ["Australia/Sydney", "Pacific/Auckland", "America/Argentina/Buenos_Aires", "Africa/Johannesburg", "America/Sao_Paulo"]) expect(isSouth(z)).toBe(true);
    for (const z of ["Europe/Sofia", "America/New_York", "Asia/Singapore", "Australia/Darwin", ""]) expect(isSouth(z)).toBe(false);
  });
});
