import { describe, it, expect, vi } from "vitest";
vi.hoisted(() => { (globalThis as any).location ??= { href: "http://localhost/v3/", hash: "", hostname: "localhost" }; });
import type { Recipe } from "../../src/core/catalog";
import type { WeekFacts, WeekPlan } from "../../src/core/week";
import { widgetData } from "../../src/core/widget";

const R = (id: string, w: WeekFacts, o: Partial<Recipe> = {}) => ({ id, name: id, t: id, s: "", N: 4, pg: 300, algs: [], tg: [4, 0, 0], w, ...o }) as unknown as Recipe;
const chili = R("chili", [2, 72, 90, 0, 0]), stew = R("stew", [2, 72, 0, 0, 0]);
const L = [{ r: chili, d: null, days: [1, 5] }, { r: stew, d: null, days: [2] }];
const plan = (o: Partial<WeekPlan> = {}): WeekPlan => ({ start: "2027-01-10", people: 2, items: [{ id: "chili", days: [1, 5] }, { id: "stew", days: [2] }], done: [], ...o });
const buy = [{ n: "Onions 600 g", done: false }, { n: "Beans", done: true }, { n: "Milk", done: false }];
const at = (d: string, w = plan(), b = buy) => widgetData(w, L, b, new Date(d + "T12:00"));
const day = (x: ReturnType<typeof at>, d: string) => x.days.find((y) => y.d === d);

describe("the widget on the phone's first screen", () => {
  it("has a line for every day from today to the last evening, so it is right without opening the app", () => {
    expect(at("2027-01-09").days.map((x) => x.d)).toEqual(["2027-01-09", "2027-01-10", "2027-01-11", "2027-01-12", "2027-01-13", "2027-01-14", "2027-01-15"]);
    expect(at("2027-01-12").days[0].d).toBe("2027-01-12");
  });
  it("names the cooking day and all its dishes", () => {
    const x = day(at("2027-01-09"), "2027-01-10")!;
    expect(x.h).toBe("Cooking day"); expect(x.t.split(", ").sort()).toEqual(["chili", "stew"]); expect(x.u).toBe("#week");
  });
  it("names the dinner, opens its recipe and says what to thaw for tomorrow", () => {
    const x = at("2027-01-09");
    expect(day(x, "2027-01-11")).toMatchObject({ h: "Today", t: "chili", s: "Ready in the fridge", u: "#r-chili?p=2" });
    expect(day(x, "2027-01-14")).toMatchObject({ t: "Nothing planned today", s: "Move to the fridge for tomorrow: chili" });
  });
  it("a day whose jobs are ticked off is done", () => {
    expect(day(at("2027-01-11", plan({ done: ["chili.0.w1"] })), "2027-01-11")!.t).toBe("Done for today");
  });
  it("lists what is left to buy, bought things left out", () => {
    expect(at("2027-01-09").buy).toEqual({ h: "2 left to buy", items: ["Onions 600 g", "Milk"], u: "#week?v=2" });
    expect(at("2027-01-09", plan(), buy.map((x) => ({ ...x, done: true }))).buy).toMatchObject({ h: "Everything is bought", items: [] });
    expect(at("2027-01-09", plan(), []).buy).toBe(null);
  });
  it("invites to plan when the week is empty or over", () => {
    const none = { h: "My week", t: "Cook once, eat all week", s: "Choose the dishes of the week", u: "#week" };
    expect(at("2027-01-20").days).toEqual([]); expect(at("2027-01-20").none).toEqual(none); expect(at("2027-01-20").buy).toBe(null);
    expect(widgetData(plan({ items: [] }), [], [], new Date("2027-01-09T12:00")).days).toEqual([]);
  });
});
