import { describe, expect, it } from "vitest";
import data from "../../src/core/sets.json";
import { homeTime, type HomeData } from "../../src/core/home";
import { NO_EAT, fits } from "../../src/core/eat";
import { TONIGHT, tonight } from "../../src/core/tonight";
const d = data as unknown as HomeData;

describe("dinner tonight: a few home dishes that are ready soon", () => {
  it("gives six different dinners, each on the table within the time", () => {
    for (let day = 20000; day < 20060; day++) {
      const ids = tonight(d, NO_EAT, day);
      expect(ids.length).toBe(6); expect(new Set(ids).size).toBe(6);
      for (const id of ids) { expect(d.r[id].c).toBeFalsy(); expect(homeTime(d.r[id]).total).toBeLessThanOrEqual(TONIGHT); }
    }
  });
  it("is the same all day and another the next day", () => {
    expect(tonight(d, NO_EAT, 20001)).toEqual(tonight(d, NO_EAT, 20001));
    expect(tonight(d, NO_EAT, 20002)).not.toEqual(tonight(d, NO_EAT, 20001));
  });
  it("shows every quick dish within a month, not the same few", () => {
    const seen = new Set<string>(); for (let day = 20000; day < 20030; day++) for (const id of tonight(d, NO_EAT, day)) seen.add(id);
    const all = Object.keys(d.r).filter((id) => !d.r[id].c && homeTime(d.r[id]).total <= TONIGHT);
    expect(seen.size / all.length).toBeGreaterThan(0.9);
  });
  it("mixes: never more than two dishes of one meat, and one without meat", () => {
    for (let day = 20000; day < 20060; day++) {
      const hs = tonight(d, NO_EAT, day).map((id) => d.r[id]);
      for (const m of "pblcf") expect(hs.filter((h) => h.m.includes(m)).length).toBeLessThanOrEqual(2);
      expect(hs.some((h) => h.dt > 0)).toBe(true);
    }
  });
  it("leaves out the dishes nobody wants again", () => {
    const [a, b] = tonight(d, NO_EAT, 20001), l = tonight(d, NO_EAT, 20001, 6, [a, b]);
    expect(l).toHaveLength(6); expect(l).not.toContain(a); expect(l).not.toContain(b);
  });
  it("leaves out what the table does not eat, and gives fewer rather than wrong ones", () => {
    const e = { no: "w", al: [1, 6] };
    for (let day = 20000; day < 20020; day++) for (const id of tonight(d, e, day)) expect(fits(d.r[id], e)).toBe(true);
  });
});
