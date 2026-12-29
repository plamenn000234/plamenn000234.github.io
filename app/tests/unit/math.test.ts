// Unit tests for the kitchen math: rounding, weights, °F, timers in steps, prep plan by day.
// The browser tests (tests/run.mjs) check the screens; these check the numbers. Run: npm run unit
import { describe, it, expect, vi, beforeEach } from "vitest";
vi.mock("../../src/core/catalog", () => ({ headIn: (_d: unknown, c: any) => c[0], byId: new Map([["s1", { t: "Chicken stock" }]]) }));
import { fmtG, roundQty, fmtQ, num, fmtT, timeParts } from "../../src/core/util";
import { withF, toF, usWeight, setRegion, RULES } from "../../src/core/region";
import { stepHours, dayPlan } from "../../src/core/plan";

beforeEach(() => { localStorage.clear(); setRegion("eu"); });

describe("weights and quantities", () => {
  it("kitchen rounding of grams", () => {
    expect(fmtG(5.25)).toBe("5.3 g");
    expect(fmtG(123.4)).toBe("123 g");
    expect(fmtG(512)).toBe("510 g");
    expect(fmtG(1234)).toBe("1.23 kg");
    expect(fmtG(0)).toBe("–");
    expect(fmtG(NaN)).toBe("–");
  });
  it("US kitchens see oz and lb next to grams", () => {
    setRegion("us");
    expect(fmtG(100)).toBe("100 g (3.5 oz)");
    expect(fmtG(454)).toBe("454 g (1 lb)");
    expect(fmtG(20)).toBe("20 g");
    expect(usWeight(1000, "eu")).toBe("");
  });
  it("order quantities round up, pieces to whole ones", () => {
    expect(roundQty(4.01, "kg")).toBe(4.1);
    expect(roundQty(5.2, "kg")).toBe(5.5);
    expect(roundQty(0.123, "l")).toBe(0.13);
    expect(roundQty(2.0000000001, "pcs")).toBe(2);
    expect(roundQty(2.2, "pcs")).toBe(3);
    expect(roundQty(0, "kg")).toBe(0);
    expect(fmtQ(0.25)).toBe("0.25");
    expect(fmtQ(0.5)).toBe("0.5");
    expect(fmtQ(12.34)).toBe("12.3");
  });
  it("numbers in table cells: ranges give the middle, comma decimals", () => {
    expect(num("60–65 °C")).toBe(62.5);
    expect(num("1,5 kg")).toBe(1.5);
    expect(num("—")).toBeNaN();
  });
});

describe("temperatures", () => {
  it("°F only in the US, ranges and idempotent", () => {
    expect(toF(4)).toBe(39);
    expect(withF("Store at 0–4 °C", "us")).toBe("Store at 0–4 °C (32–39 °F)");
    expect(withF("Core 75 °C", "us")).toBe("Core 75 °C (167 °F)");
    expect(withF(withF("Core 75 °C", "us"), "us")).toBe("Core 75 °C (167 °F)");
    expect(withF("Core 75 °C", "eu")).toBe("Core 75 °C");
  });
  it("cooling rules per region", () => {
    expect(RULES.eu.cool1).toEqual({ t: 10, h: 1.5 });
    expect(RULES.us.cool0).toBe(57);
    expect(RULES.us.cool1).toEqual({ t: 21, h: 2 });
    expect(RULES.uk.chilledIn).toBe(8);
  });
});

describe("timers in steps", () => {
  it("finds times and makes tap-to-start timers", () => {
    const t = timeParts("Simmer 20 min, then rest 1 h.").filter((x) => x.sec);
    expect(t.map((x) => x.sec)).toEqual([1200, 3600]);
    expect(timeParts("Cut into 2 cm dice").some((x) => x.sec)).toBe(false);
    // text, seconds: halves and quarters, hours with minutes as one timer, the shorter end of a range, Spanish
    const all = (s: string) => timeParts(s).filter((x) => x.sec).map((x) => [x.t, x.sec]);
    expect(all("Simmer for 1½ hours, then 2½ min.")).toEqual([["1½ hours", 5400], ["2½ min", 150]]);
    expect(all("Cook ½ h; bake 1 h 30 min or 1 hour and 15 minutes")).toEqual([["½ h", 1800], ["1 h 30 min", 5400], ["1 hour and 15 minutes", 4500]]);
    expect(all("3–3 h 30 min, 2 to 2½ hours, 8–10 min")).toEqual([["3–3 h 30 min", 10800], ["2 to 2½ hours", 7200], ["8–10 min", 480]]);
    expect(all("Cuece 3 minutos, 30 segundos por lado, 1 hora y 15 minutos y 2 horas y media.")).toEqual([["3 minutos", 180], ["30 segundos", 30], ["1 hora y 15 minutos", 4500], ["2 horas y media", 9000]]);
    expect(all("de 1½ a 2 horas, 2 o 3 minutos")).toEqual([["1½ a 2 horas", 5400], ["2 o 3 minutos", 120]]);
    expect(all("Cut 4 slices, 2 sticks, 5 mm, 3 homas, 72 h")).toEqual([]);
    expect(timeParts("Simmer for 1½ hours, stir.").map((x) => x.t).join("")).toBe("Simmer for 1½ hours, stir.");
    expect(fmtT(3725)).toBe("1:02:05");
    expect(fmtT(65)).toBe("1:05");
  });
});

describe("prep plan by day", () => {
  it("longest wait, storage lines ignored, overnight = 12 h, capped at 4 days", () => {
    expect(stepHours(["Brine 24 h.", "Keeps 3 days chilled at 0–4 °C."])).toBe(24);
    expect(stepHours(["Rest overnight in the chiller."])).toBe(12);
    expect(stepHours(["Simmer 2–3 hours."])).toBe(3);
    expect(stepHours(["Dry-age 10 days."])).toBe(96);
    expect(stepHours(["Whisk and serve."])).toBe(0);
  });
  it("brine two days before, fresh part on the day, frozen thawed two days before, semis first", () => {
    const r = { id: "a", t: "Pork belly", N: 10, pg: 200, semis: [["s1", 50]] } as any;
    const d = { c: [
      ["Brine", [], [["Pork belly", 2000], ["Salt", 100]], ["Brine 24 h."]],
      ["Peas", [], [["Frozen peas", 500]], ["Blanch 2 min."]],
      ["Herb salad", [], [["Parsley", 100]], ["Pick and dress."]],
    ] } as any;
    const plan = dayPlan([{ r, d, p: 20 } as any]);
    const by = (k: string) => plan.find((x) => x.what.startsWith(k) || x.dish === k)!;
    expect(by("Brine").day).toBe(-2);
    expect(by("Brine").g).toBe(4200); // (2000 + 100) × 20/10
    expect(by("Peas").day).toBe(-1); // cooked (blanch)
    expect(by("Frozen peas")).toMatchObject({ kind: "thaw", day: -2, g: 1000 });
    expect(by("Chicken stock")).toMatchObject({ kind: "semi", day: -1, g: 1000 }); // 50 g × 20 portions
    const last = plan[plan.length - 1];
    expect(last).toMatchObject({ kind: "serve", day: 0, g: 4000 }); // 200 g × 20
    expect(plan.map((x) => x.day)).toEqual([...plan.map((x) => x.day)].sort((a, b) => a - b));
  });
});
