// What a table does not eat, swaps inside a week, sides and breakfasts.
import { afterEach, describe, expect, it } from "vitest";
import data from "../../src/core/sets.json";
import { SET_DAYS, amount, buyText, fill, ingText, leftovers, session, shopping, type HomeData, type HomeIng } from "../../src/core/home";
import { NO_EAT, cardFits, cardKinds, canServe, cleanEat, fits, fitSet, fitSets, options, pickIds, sides, useUp, usualSide, type Eat, serveFits } from "../../src/core/eat";
import { setRegion, withUS } from "../../src/core/region";
const D = data as unknown as HomeData;
const E = (no = "", al: number[] = []): Eat => ({ no, al });

describe("a dish nobody wants again", () => {
  const s = D.sets[0], no: Eat = { no: "", al: [], not: [s.r[1]] };
  it("leaves the ready set, and another one takes its evenings", () => {
    const f = fitSet(D, s, no); expect(f.ok).toBe(true); expect(f.r).not.toContain(s.r[1]); expect([f.r[0], f.r[2]]).toEqual([s.r[0], s.r[2]]); expect(f.out[0][0]).toBe(s.r[1]);
    expect(fitSet(D, s, E()).r).toEqual(s.r); });
  it("is not offered in its place either", () => expect(options(D, s.r.slice(0, 1), SET_DAYS[1], no)).not.toContain(s.r[1]));
});
describe("what a dish has in it", () => {
  it("is read from the ingredients", () => {
    const m = (k: string) => Object.values(D.r).find((h) => h.k === k)!.m;
    expect(m("meatballs")).toBe("pb"); expect(m("cottage")).toBe("cf"); expect(m("irishstew")).toBe("l"); expect(m("moutarde")).toContain("a"); expect(m("leshta")).toBe("");
  });
  it("agrees with the vegetarian mark", () => { for (const h of Object.values(D.r)) expect(h.dt > 0, h.k).toBe(!/[pblcf]/.test(h.m)); });
});
describe("sets for a table", () => {
  const cases: [string, Eat][] = [["pork", E("p")], ["beef", E("b")], ["alcohol", E("a")], ["vegetarian", E("v")], ["vegan", E("w")], ["milk", E("", [7])], ["gluten", E("", [1])], ["celery and eggs", E("", [9, 3])]];
  it.each(cases)("never leave a dish with %s, never repeat one, and still freeze for Thursday", (_, e) => {
    for (const s of D.sets) {
      const f = fitSet(D, s, e); if (!f.ok) continue;
      expect(new Set(f.r).size, s.id).toBe(3);
      f.r.forEach((id, i) => { expect(fits(D.r[id], e), `${s.id} ${D.r[id].k}`).toBe(true); expect(canServe(D.r[id], SET_DAYS[i])).toBe(true); expect(D.r[id].c).toBeUndefined(); });
      expect(f.out).toHaveLength(s.r.filter((id) => !fits(D.r[id], e)).length);
    }
  });
  it("come in the order of fewest changes, without sets that cannot be fitted", () => {
    expect(fitSets(D, E()).map((x) => x.s.id)).toEqual(D.sets.map((s) => s.id));
    const v = fitSets(D, E("v")), n = v.map((x) => x.f.out.length);
    expect(v.length).toBeGreaterThan(3); expect(n[0]).toBe(0); expect(n).toEqual([...n].sort((a, b) => a - b));
    for (const { f } of v) for (const id of f.r) expect(D.r[id].dt).toBeGreaterThan(0);
  });
  it("stay as written when everything is eaten", () => { for (const s of D.sets) expect(fitSet(D, s, E())).toEqual({ r: s.r, out: [], ok: true }); });
  it("can always be cooked in one go, also after any first swap", () => {
    for (const s of D.sets) s.r.forEach((id, i) => { for (const x of options(D, s.r.filter((y) => y !== id), SET_DAYS[i], E(), id).slice(0, 6)) { const r = s.r.map((y) => D.r[y === id ? x : y]); expect(session(r).total, `${s.id} ${D.r[x].k}`).toBeLessThanOrEqual(270); } });
  });
});
describe("library cards", () => {
  const P = ["Pork belly", "Chicken stock", "Chicken of the woods mushrooms", "Red wine, dry", "Red wine vinegar", "Beef shin", "Cod fillet", "Duck eggs"];
  const card = (i: number[], diet = 0, algs: number[] = []) => ({ lines: i.map((p) => [p, 10]), diet, algs, tg: [4, 0] }) as any;
  it("say which meat and drink they have", () => {
    expect(cardKinds(card([0, 1, 3]), P)).toBe("pca"); expect(cardKinds(card([5, 4]), P)).toBe("b"); expect(cardKinds(card([6], 0, [4]), P)).toBe("f"); expect(cardKinds(card([2, 7], 1, [3]), P)).toBe("");
  });
  it("follow what the table eats", () => {
    expect(cardFits(card([0]), P, E("v"))).toBe(false); expect(cardFits(card([0]), P, E("b"))).toBe(true); expect(cardFits(card([2], 1, [7]), P, E("w"))).toBe(false); expect(cardFits(card([5], 0, [7]), P, E("", [7]))).toBe(false); expect(cardFits(card([5]), P, E())).toBe(true);
  });
});
describe("swaps", () => {
  it("keep a meat-free week meat-free at the top", () => { const s = D.sets.find((x) => x.id === "plant")!; for (const id of options(D, s.r.slice(1), SET_DAYS[0], E(), s.r[0]).slice(0, 4)) expect(D.r[id].dt).toBeGreaterThan(0); });
  it("offer a soup for a soup", () => { const s = D.sets[0], light = new Set(D.sets.map((x) => x.r[2])); expect(light.has(options(D, s.r.slice(0, 2) as string[], SET_DAYS[2], E(), s.r[2])[0])).toBe(true); });
  it("accept only three known dishes from an address", () => {
    const r = D.sets[0].r; expect(pickIds(D, r.join())).toEqual(r); expect(pickIds(D, null)).toBeNull(); expect(pickIds(D, "a,b,c")).toBeNull(); expect(pickIds(D, [r[0], r[0], r[2]].join())).toBeNull(); expect(pickIds(D, [r[2], r[1], r[0]].join())).toBeNull(); // the soup does not freeze
  });
  it("clean a broken answer", () => { expect(cleanEat({ no: "ppxz", al: [7, 99, "a"] })).toEqual(E("p", [7])); expect(cleanEat(null)).toEqual(E()); });
});
describe("sides", () => {
  it("exist for every dish that names them, and follow what the table eats", () => {
    for (const h of Object.values(D.r)) for (const k of h.sd || []) expect(D.sd[k], h.k + " " + k).toBeTruthy();
    const g = Object.values(D.r).find((h) => h.k === "cottage")!; expect(usualSide(D, g, E())).toBe("greenbeans");
    const b = Object.values(D.r).find((h) => h.k === "brisket")!; expect(usualSide(D, b, E("", [7]))).toBe("slaw"); expect(sides(D, b, E("", [7]))).not.toContain("mash");
  });
  it("use every ingredient and leave no brackets", () => {
    for (const h of [...Object.values(D.sd), ...Object.values(D.r).filter((x) => x.c)]) { const used = new Set(h.s.flatMap((s) => s[4])); h.i.forEach((x, i) => { if (!x[3].includes("e")) expect(used.has(i), h.k + " " + x[5]).toBe(true); });
      for (const p of [1, 2, 5, 10]) for (const l of ["en", "es"] as const) for (const s of h.s) expect(fill(s[l === "es" ? 6 : 5], p / 4, l)).not.toMatch(/[{}]|NaN|undefined/); }
  });
  it("join the shopping list of the dinner", () => { const c = Object.values(D.r).find((h) => h.k === "cottage")!; const { secs } = shopping([{ dish: c, p: 4 }, { dish: D.sd.mash, p: 4 }]); const po = secs.flat().filter((e) => /potato/i.test(e.en)); expect(po).toHaveLength(1); expect(po[0].g).toBeGreaterThan(900); });
});
describe("in the US", () => {
  afterEach(() => setRegion("eu"));
  it("measures in cups, spoons, pounds and inches", () => {
    setRegion("us");
    expect(amount(600, "ml", "en")).toBe("2½ cups"); expect(amount(240, "ml", "en")).toBe("1 cup"); expect(amount(30, "ml", "en")).toBe("2 tbsp"); expect(amount(3, "l", "en")).toBe("3 quarts"); expect(amount(240, "ml", "es")).toBe("1 taza"); expect(amount(2, "cm", "en")).toBe("¾ in");
    expect(ingText([800, 0, "", "", 0, "Beef chuck", "Aguja de ternera"], 1, "en")).toEqual(["1.8 lb", "800 g"]); expect(ingText([500, 500, "ml", "", 7, "Beef stock", "Caldo"], 1, "en")).toEqual(["2 cups", "500 ml"]);
    expect(withUS("Cut it into 3 cm pieces and bake at 200 °C.")).toBe("Cut it into 1¼ in (3 cm) pieces and bake at 400 °F (200 °C).");
    expect(withUS("Bake in a 20 × 25 cm dish at 180 °C, to 75 °C in the middle.")).toBe("Bake in an 8 × 10 in (20 × 25 cm) dish at 350 °F (180 °C), to 167 °F (75 °C) in the middle.");
    expect(ingText([300, 0, "", "", 1, "Salmon", "Salmón"], 1, "en")).toEqual(["10½ oz", "300 g"]);
    for (const s of D.sets) for (const e of shopping(s.r.map((id) => ({ dish: D.r[id], p: 4 }))).secs.flat()) expect(buyText(e, "en"), e.en).not.toMatch(/\d g\b|\d kg|\d ml|NaN|undefined/);
  });
  it("weighs what would be many spoons", () => { const s: HomeIng = [100, 8, "tbsp", "", 5, "Sugar", "Azúcar"]; expect(ingText(s, 0.5, "en")).toEqual(["4 tbsp", "50 g"]); expect(ingText(s, 3, "en")).toEqual(["300 g", ""]); setRegion("us"); expect(ingText(s, 3, "en")).toEqual(["1½ cups", "10½ oz"]); });
  it("leaves the metric kitchen as it was", () => { expect(ingText([800, 0, "", "", 0, "Beef", "Ternera"], 1, "en")).toEqual(["800 g", ""]); expect(ingText([14, 1, "tbsp", "", 6, "Oil", "Aceite"], 1, "en")).toEqual(["1 tbsp", "14 g"]); });
});

describe("after the week: leftovers, stars and dishes cooked lately", () => {
  const id = (k: string) => Object.keys(D.r).find((x) => D.r[x].k === k)!;
  it("finds half a can of coconut milk and a dish that takes it", () => {
    const secs = shopping([{ dish: D.r[id("cornsoup")], p: 4 }]).secs, coco = leftovers(secs).find((x) => x.e.k === "coconut milk")!;
    expect(coco.left).toBeCloseTo(0.5);
    const to = useUp(D, "coconut milk", coco.left, [id("cornsoup")], NO_EAT);
    expect(to.length).toBeGreaterThan(0); expect(to.every((h) => h.k !== "cornsoup" && h.i.some((x) => /^Coconut milk/.test(x[5])))).toBe(true);
  });
  it("whole cans leave nothing", () => { expect(leftovers(shopping([{ dish: D.r[id("beanchilli")], p: 4 }]).secs).filter((x) => x.e.u === "can")).toEqual([]); });
  it("offers a starred dish earlier and last week's dishes later", () => {
    const o = D.sets[0].r.slice(1), base = options(D, o, [2, 4], NO_EAT, D.sets[0].r[0]), x = base[8];
    expect(options(D, o, [2, 4], NO_EAT, D.sets[0].r[0], [], [x]).indexOf(x)).toBeLessThan(8);
    expect(options(D, o, [2, 4], NO_EAT, D.sets[0].r[0], [base[0]]).indexOf(base[0])).toBeGreaterThan(0);
  });
  it("does not serve cheese to a vegan or bread to a table without gluten", () => {
    const w = { no: "w", al: [] }, g = { no: "", al: [1] };
    expect(serveFits("Feta and bread", w)).toBe(false); expect(serveFits("Feta and bread", g)).toBe(false); expect(serveFits("Feta and bread", NO_EAT)).toBe(true);
    expect(serveFits("Mashed potatoes or soft rolls", g)).toBe(false); expect(serveFits("Rice or mashed potatoes", g)).toBe(true); expect(serveFits("Corn tortillas, avocado, sour cream", { no: "", al: [7] })).toBe(false);
  });
});
