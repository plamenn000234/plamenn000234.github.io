import { describe, it, expect, vi } from "vitest";
vi.hoisted(() => { (globalThis as any).location ??= { href: "http://localhost/v3/", hash: "" }; });
import { readFileSync } from "fs";
import type { Recipe, Detail } from "../../src/core/catalog";
import { boxes, dayTitle, isOver, mealsOf, nice, plainName, reach, suggestDays, weekTasks, offset, nextSunday, cookDays, type WeekFacts } from "../../src/core/week";
import { setRegion } from "../../src/core/region";
import { weekReminders } from "../../src/core/weekRemind";
import { spoons } from "../../src/core/util";

const R = (id: string, w: WeekFacts, o: Partial<Recipe> = {}) => ({ id, name: id, t: id, s: "", N: 4, pg: 300, algs: [], tg: [4, 0, 0], w, ...o }) as unknown as Recipe;
const stew = R("stew", [2, 72, 0, 0, 0]), chili = R("chili", [2, 72, 90, 0, 0]), rice = R("rice", [2, 24, 0, 0, 0]), fish = R("fish", [1, 48, 0, 0, 0]), steak = R("steak", [0, 0, 0, 0, 0]);
const how = (r: Recipe, d: number[]) => mealsOf(r, d).map((m) => `${m.day}${m.how}${m.made}`).join(" ");

describe("my week: where each evening comes from", () => {
  it("never plans a chilled dish past the time on its card", () => {
    expect(how(stew, [1, 2, 3])).toBe("1fridge0 2fridge0 3fridge0");
    expect(how(stew, [2, 4])).toBe("2fridge0 4cook4");
    expect(how(stew, [5, 6])).toBe("5cook5 6fridge5");
    expect(how(rice, [1, 2, 3])).toBe("1fridge0 2cook2 3fridge2");
  });
  it("uses the freezer for later evenings only when the card allows it", () => {
    expect(how(chili, [1, 5])).toBe("1fridge0 5freezer0");
    expect(how(R("x", [2, 0, 30, 0, 0]), [0, 2])).toBe("0cook0 2freezer0");
  });
  it("makes parts ahead within their time, else the evening before", () => {
    expect(how(fish, [2])).toBe("2finish0");
    expect(how(fish, [5])).toBe("5finish4");
    expect(how(steak, [1, 4])).toBe("1cook1 4cook4");
  });
  it("keeps cooked food 48 hours in the UK", () => { setRegion("uk"); expect(reach(stew)).toBe(2); setRegion("eu"); expect(reach(stew)).toBe(3); });
  it("every card of the library stays inside its limits on every evening", () => {
    const rows = JSON.parse(readFileSync(new URL("../../../index.json", import.meta.url), "utf8")).r as any[];
    expect(rows.length).toBeGreaterThan(8700);
    for (const a of rows) {
      const w = a[13] as WeekFacts; expect(w?.length, a[1]).toBe(5);
      const r = R(a[0], w, { tg: a[12] });
      if (a[12][0] <= 5) expect(w[1], a[1]).toBeLessThanOrEqual(72);
      if (w[0] === 0) expect(w[1] + w[2], a[1]).toBe(0);
      if (w[0] === 1) expect(w[1], a[1]).toBeGreaterThanOrEqual(24);
      for (const m of mealsOf(r, [0, 1, 2, 3, 4, 5, 6])) {
        if (m.how === "fridge" || (m.how === "finish" && m.day - m.made > 1)) expect((m.day - m.made) * 24, a[1]).toBeLessThanOrEqual(w[1]);
        if (m.how === "freezer") expect(w[2], a[1]).toBeGreaterThan(0);
      }
    }
  });
});

describe("my week: plan", () => {
  const det: Detail = { c: [["BRINE", [], [["Water", 500], ["Salt", 30]], ["Brine the pork for 12 h."]], ["SAUCE", [], [["Tomatoes", 400]], ["Simmer 40 min."]], ["TO FINISH", [], [["Basil", 5]], ["Serve."]]] };
  it("cooks once, boxes the rest, thaws the day before", () => {
    const T = weekTasks([{ r: chili, d: det, days: [1, 5] }], 2);
    expect(T.map((t) => t.day + t.kind)).toEqual(["-1start", "0cook", "1warm", "4thaw", "5warm"]);
    expect(T[1].n).toBe(4); expect(T[1].box).toEqual({ fridge: 2, freezer: 2 });
    expect(boxes([{ r: chili, days: [1, 5] }], 2).map((b) => b.how + b.day)).toEqual(["fridge1", "freezer5"]);
  });
  it("makes parts ahead and finishes in the evening", () => {
    const T = weekTasks([{ r: fish, d: { c: det.c.slice(1) }, days: [2] }], 2);
    expect(T.map((t) => t.day + t.kind)).toEqual(["0ahead", "2finish"]); expect(T[0].what).toEqual(["Sauce"]);
  });
  it("works without the card text (offline)", () => { expect(weekTasks([{ r: stew, d: null, days: [1, 2] }], 2).map((t) => t.kind)).toEqual(["cook", "warm", "warm"]); });
  it("suggests free evenings the dish can cover", () => {
    const pie = { ...stew, id: "pie", name: "Spinach & Feta Filo Pie", kcal: 450, tg: [9, -1, 1] } as Recipe, bun = { ...pie, name: "Sweet Buns" } as Recipe;
    expect(suggestDays(pie, [{ id: "stew", days: [1, 2] }], (id) => ({ stew })[id] as Recipe)).toEqual([3]); expect(suggestDays(bun, [{ id: "stew", days: [1, 2] }], (id) => ({ stew })[id] as Recipe)).toEqual([1, 2]);
    const f = (id: string) => ({ stew, chili, fish, steak })[id] as Recipe;
    expect(suggestDays(stew, [], f)).toEqual([1, 2]);
    expect(suggestDays(fish, [{ id: "stew", days: [1] }], f)).toEqual([2]);
    expect(suggestDays(stew, [{ id: "steak", days: [1, 2, 3] }], f)).toEqual([4]);
    expect(suggestDays(chili, [{ id: "steak", days: [1, 2, 3] }], f)).toEqual([4, 5]);
  });
  it("names a part without the size of the card's batch", () => {
    for (const [a, b] of [["Adana kebab · 10 skewers", "Adana kebab"], ["Brioche · ø 24 cm", "Brioche"], ["BUTTER (≈ 900 g) + BUTTERMILK (≈ 1 L)", "Butter + buttermilk"], ["MARINADE (3 days)", "Marinade (3 days)"], ["BRINE · 7 days", "Brine · 7 days"], ["Dough · 80 % hydration", "Dough · 80 % hydration"], ["DOUGH · DAY 1", "Dough · day 1"]]) expect(nice(a)).toBe(b);
  });
  it("plain names and dates", () => {
    expect(nice("BEEF CHEEKS · 10 PORTIONS")).toBe("Beef cheeks"); expect(nice("FINISHING · 10 PORTIONS (À LA MINUTE)")).toBe("Finishing"); expect(nice("FOR COOKING (20 PCS)")).toBe("For cooking"); expect(nice("Finish per 10 portions")).toBe("Finish"); expect(nice("Soupe à l’oignon")).toBe("Soupe à l’oignon");
    expect(plainName(R("a", [0, 0, 0, 0, 1], { t: "Joues de Bœuf", s: "Braised Beef Cheeks · Mash" }))).toEqual(["Braised Beef Cheeks", "Joues de Bœuf · Mash"]);
    expect(nextSunday(new Date("2026-12-23T18:00"))).toBe("2026-12-27"); expect(nextSunday(new Date("2026-12-27T18:00"))).toBe("2026-12-27");
    // the cooking day: seven days from today, over the turn of the year; a day further ahead stays in the row
    const now = new Date("2026-12-29T22:00"); expect(cookDays("2027-01-03", now)).toEqual(["2026-12-29", "2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02", "2027-01-03", "2027-01-04"]); expect(cookDays("2027-01-20", now).slice(-2)).toEqual(["2027-01-03", "2027-01-20"]);
    expect(offset("2026-12-27", new Date("2026-12-26T23:30"))).toBe(-1);
  });
});

describe("spoons beside small grams", () => {
  it("common seasonings", () => {
    expect(spoons("Fine salt", 6)).toBe(" (≈ 1 tsp)"); expect(spoons("Smoked paprika", 1.2)).toBe(" (≈ ½ tsp)");
    expect(spoons("Olive oil", 27)).toBe(" (≈ 2 tbsp)"); expect(spoons("Black pepper, ground", 0.2)).toBe(" (a pinch)");
  });
  it("never for curing salt, setting agents, big amounts or whole things", () => {
    for (const n of ["Curing salt (0.6% nitrite)", "Xanthan gum", "Agar powder", "Dried yeast", "Bay leaves", "Beef chuck"]) expect(spoons(n, 3), n).toBe("");
    expect(spoons("Sugar", 200)).toBe("");
  });
});

describe("my week: reminders", () => {
  const L = [{ r: chili, d: null, days: [2, 5] }], w = (done: string[] = []) => ({ start: "2027-01-10", people: 2, items: [], done });
  const keys = (now: string, left = 3, done: string[] = []) => weekReminders(w(done), L, left, new Date(now)).map((x) => `${x.k} ${x.d} ${x.t}`);
  it("buys the day before, cooks, and thaws the evening before a frozen box", () => {
    expect(keys("2027-01-08T12:00")).toEqual(["week-buy 2027-01-09 10:00", "week-cook 2027-01-10 10:00", "week-thaw4 2027-01-14 20:00"]);
  });
  it("leaves out what is bought, done or past", () => {
    expect(keys("2027-01-08T12:00", 0)[0]).toMatch(/^week-cook/);
    expect(keys("2027-01-08T12:00", 3, ["chili.0.c"])).toEqual(["week-thaw4 2027-01-14 20:00"]);
    expect(keys("2027-01-10T10:30")).toEqual(["week-thaw4 2027-01-14 20:00"]);
    expect(keys("2027-01-14T21:00")).toEqual([]);
  });
});

describe("the heading of a day", () => {
  const t = (k: string, kind: "warm" | "thaw") => ({ k, kind });
  it("says what is left to do", () => {
    const day = [t("a", "warm"), t("b", "warm"), t("c", "thaw")];
    expect(dayTitle(day, new Set(), false)).toBe("Eat today"); expect(dayTitle(day, new Set(["a"]), true)).toBe("Tonight");
    expect(dayTitle(day, new Set(["a", "b"]), true)).toBe("For tomorrow"); expect(dayTitle(day, new Set(["a", "b", "c"]), true)).toBe("Done for today");
  });
});

describe("the week is over", () => {
  const w = (...d: number[][]) => ({ start: "2027-01-03", items: d.map((days) => ({ days })) }), at = (d: string) => new Date(d + "T12:00");
  it("the day after its last evening, not a week later", () => {
    expect(isOver(w([2, 4], [3, 5], [1, 2]), at("2027-01-08"))).toBe(false); // Friday, the last dinner
    expect(isOver(w([2, 4], [3, 5], [1, 2]), at("2027-01-09"))).toBe(true); // Saturday: time to choose the next one
    expect(isOver(w([6]), at("2027-01-09"))).toBe(false);
    expect(isOver(w(), at("2027-01-03"))).toBe(false); expect(isOver(w(), at("2027-01-04"))).toBe(true);
  });
});
