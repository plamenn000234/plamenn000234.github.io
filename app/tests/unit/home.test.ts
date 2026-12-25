// Ready sets for a week at home: the content file, amounts for any number of people, the shopping list, one cook at one stove.
import { describe, expect, it } from "vitest";
import data from "../../src/core/sets.json";
import { manyStocks, BASE, SET_DAYS, amount, buyText, clock, fill, frac, session, shopping, type HomeData } from "../../src/core/home";
const D = data as unknown as HomeData;
const dishes = (id: string) => D.sets.find((s) => s.id === id)!.r.map((r) => D.r[r]);

describe("hard cheese", () => {
  it("is one line when Parmesan is on the list, and stays vegetarian when it is not", () => {
    const list = (id: string) => shopping(dishes(id).map((dish) => ({ dish, p: 4 }))).secs.flat().filter((e) => /parmesan|hard cheese/i.test(e.en));
    expect(list("italian").map((e) => e.en)).toEqual(["Parmesan, grated"]);
    expect(list("meatfree").map((e) => e.en)).toEqual(["Vegetarian hard cheese, grated"]);
  });
});

describe("vegetables sold in bunches", () => {
  it("are counted by their own bunch, herbs by 30 g", () => {
    for (const s of D.sets) for (const e of shopping(dishes(s.id).map((dish) => ({ dish, p: 4 }))).secs.flat()) if (e.u === "bunch") expect(Number(/^\d+/.exec(buyText(e, "en"))![0]), s.id + " " + e.en).toBeLessThanOrEqual(3);
    const chard = { ...dishes("easter")[0], i: [[600, 1, "bunch", "", 3, "Swiss chard", "Acelgas"], [10, 1, "bunch", "", 4, "Dill", "Eneldo"]] } as never;
    expect(shopping([{ dish: chard, p: 4 }]).secs.flat().map((e) => buyText(e, "en"))).toEqual(["1 bunch", "1 bunch"]);
  });
});

describe("what to check at home", () => {
  it("is counted in leaves and spoons, not in grams", () => {
    const home = (id: string) => shopping(dishes(id).map((dish) => ({ dish, p: 4 }))).home.map((e) => [e.k, buyText(e, "en")]);
    const all = D.sets.flatMap((s) => home(s.id));
    expect(all.filter(([k, t]) => /bay|clove|cinnamon stick/.test(k) && /g/.test(t))).toEqual([]);
    expect(all.filter(([k, t]) => /oil|cumin|paprika|pepper$/.test(k) && !/tbsp|tsp|pinch| g$/.test(t))).toEqual([]);
    expect(all.filter(([, t]) => /^5 g$/.test(t))).toEqual([]);
  });
});

describe("jars and sauces to buy", () => {
  it("say the spoons first, the weight beside them, and a tea bag weighs nothing", () => {
    const line = (k: string) => D.sets.flatMap((s) => shopping(dishes(s.id).map((dish) => ({ dish, p: 4 }))).secs.flat()).filter((e) => e.k === k).map((e) => buyText(e, "en"));
    expect(line("fish sauce")[0]).toMatch(/^3 tbsp \(\d+ g\)$/); expect(line("star anise")[0]).toBe("2"); expect(line("black tea bag")[0]).toBe("1");
  });
});

describe("the oven", () => {
  it("is never turned to another temperature under a dish that still bakes", () => {
    for (const s of D.sets) { const S = session(dishes(s.id)); for (const o of S.ovens) for (const j of S.jobs) if (j.oven && j.oven !== o.t) expect(j.at + j.act < o.at && j.at + j.act + j.wait > o.at, s.id + " at " + o.at).toBe(false); }
  });
});

describe("lemon and lime", () => {
  it("are bought whole, juice and wedges on one line", () => {
    const line = (id: string, k: string) => shopping(dishes(id).map((dish) => ({ dish, p: 4 }))).secs.flat().filter((e) => e.k === k).map((e) => [e.en, buyText(e, "en")]);
    expect(line("latin", "lime")).toEqual([["Lime", "2"]]); expect(line("curry", "lemon")).toEqual([["Lemon", "1"]]);
    expect(line("french", "orange")).toEqual([["Orange", "1"]]); // a strip of its peel
  });
});

describe("sets.json", () => {
  it("has 52 sets of 3 dishes, all in both languages", () => {
    expect(D.sets).toHaveLength(52); expect(new Set(D.sets.flatMap((s) => s.r)).size).toBe(156);
    for (const s of D.sets) { expect(s.r).toHaveLength(3); for (const r of s.r) expect(D.r[r], r).toBeTruthy(); }
    for (const h of Object.values(D.r)) { expect(h.n.every(Boolean)).toBe(true); for (const s of h.s) expect(s[5] && s[6]).toBeTruthy(); for (const i of h.i) expect(i[5] && i[6]).toBeTruthy(); }
  });
  it("freezes only what may be frozen: dishes for Thursday and Friday freeze well", () => {
    for (const s of D.sets) s.r.forEach((r, i) => { if (Math.max(...SET_DAYS[i]) > 2) expect(D.r[r].fz, `${s.id} ${D.r[r].n[0]}`).toBeGreaterThan(0); });
  });
  it("uses every ingredient in a step or in the evening text", () => {
    for (const h of Object.values(D.r)) { const used = new Set(h.s.flatMap((s) => s[4])); h.i.forEach((x, i) => { if (!x[3].includes("e")) expect(used.has(i), `${h.n[0]}: ${x[5]}`).toBe(true); }); }
  });
});
describe("amounts", () => {
  it("writes spoons in quarters and whole things in halves", () => {
    expect(frac(1.5)).toBe("1½"); expect(frac(0.1)).toBe("¼"); expect(amount(2, "clove", "en")).toBe("2 cloves"); expect(amount(1, "clove", "es")).toBe("1 diente");
    expect(amount(3, "tsp", "en")).toBe("1 tbsp"); expect(amount(347, "ml", "en")).toBe("350 ml"); expect(amount(0.5, "can", "en")).toBe("½ can");
  });
  it("scales the amounts inside a step", () => {
    expect(fill("Pour in {300 ml} water and {1 tbsp} oil.", 0.5, "en")).toBe("Pour in 150 ml water and ½ tbsp oil.");
    expect(fill("Add {600 ml}.", 2, "en")).toBe("Add 1.2 l.");
  });
  it("leaves no brackets in any text for 1 to 12 people", () => {
    for (const h of Object.values(D.r)) for (const p of [1, 2, 3, 6, 12]) for (const s of h.s) for (const l of ["en", "es"] as const) expect(fill(s[l === "es" ? 6 : 5], p / BASE, l)).not.toMatch(/[{}]|NaN|undefined/);
  });
});
describe("shopping", () => {
  it("joins the same product of two dishes and keeps the grams of both", () => {
    for (const s of D.sets) {
      const list = dishes(s.id).map((dish) => ({ dish, p: 4 })), { secs, home } = shopping(list), lines = [...secs.flat(), ...home];
      expect(new Set(lines.map((x) => x.k)).size).toBe(lines.length);
      const want = list.flatMap((x) => x.dish.i).reduce((a, x) => a + x[0], 0);
      expect(Math.round(lines.reduce((a, x) => a + x.g, 0))).toBe(Math.round(want));
      for (const x of secs.flat()) expect(buyText(x, "en")).not.toMatch(/NaN|undefined|^0/);
    }
  });
});
it("writes an amount for every line of the list, whatever two dishes share it", () => {
  const all = Object.values(D.r), empty = new Set<string>();
  for (const a of all) for (const b of all) for (const e of shopping([{ dish: a, p: 4 }, { dish: b, p: 4 }]).secs.flat()) if (!/[\d¼½¾]/.test(buyText(e, "en"))) empty.add(e.en);
  expect([...empty]).toEqual([]);
});
describe("one cook, one oven", () => {
  it("never needs four hands or two oven temperatures at once, and keeps the order of steps", () => {
    for (const s of D.sets) {
      const L = dishes(s.id), S = session(L);
      expect(S.jobs).toHaveLength(L.reduce((a, d) => a + d.s.length, 0));
      for (let i = 1; i < S.jobs.length; i++) expect(S.jobs[i].at, s.id).toBeGreaterThanOrEqual(S.jobs[i - 1].at + S.jobs[i - 1].act);
      L.forEach((_, d) => expect(S.jobs.filter((j) => j.dish === d).map((j) => j.step)).toEqual(L[d].s.map((_, i) => i)));
      const ov = S.jobs.filter((j) => j.oven).map((j) => ({ a: j.at + j.act, b: j.at + j.act + j.wait, t: j.oven }));
      for (const x of ov) for (const y of ov) if (x.t !== y.t) expect(x.b <= y.a || y.b <= x.a, s.id).toBe(true);
      expect(S.total).toBeLessThanOrEqual(240); expect(S.total).toBeGreaterThanOrEqual(S.hands);
      // a step that waits for the one before it (~~) never starts while that one is still on the stove
      for (const j of S.jobs) if (L[j.dish].s[j.step][3] === 2) { const b = S.jobs.find((x) => x.dish === j.dish && x.step === j.step - 1)!; expect(j.at).toBeGreaterThanOrEqual(b.at + b.act + b.wait); }
      // cooking together is faster than one dish after another
      expect(S.total).toBeLessThan(L.reduce((a, d) => a + session([d]).total, 0));
    }
  });
  it("leaves a dish in the oven until it is done: no other temperature between baking and glazing, for any three dinners", () => {
    const all = Object.values(D.r).filter((h) => !h.c), pick = (i: number) => all[i % all.length], bad: string[] = [];
    for (let i = 0; i < 1500; i++) {
      const L = [pick(i), pick(i * 7 + 3), pick(i * 13 + 5)]; if (new Set(L).size < 3) continue;
      const J = session(L).jobs.filter((j) => j.oven).map((j) => ({ ...j, a: j.at + j.act, b: j.at + j.act + j.wait }));
      for (const x of J) {
        for (const y of J) if (x.oven !== y.oven && x.a < y.b && y.a < x.b) bad.push(`two temperatures: ${L.map((d) => d.n[0])}`);
        const y = J.find((z) => z.dish === x.dish && z.step === x.step + 1); if (!y || L[x.dish].s[y.step][3]) continue;
        if (J.some((z) => z.dish !== x.dish && z.oven !== y.oven && z.a >= x.b && z.a < y.a)) bad.push(`taken out half baked: ${L[x.dish].n[0]} with ${L.map((d) => d.n[0])}`);
      }
    }
    expect(bad).toEqual([]);
  });
  it("keeps the oven for a glazing that is late because the hands were busy", () => {
    const by = (k: string) => Object.values(D.r).find((h) => h.k === k)!;
    for (const [glazed, ...rest] of [["charsiu", "enchiladas", "imambayildi"], ["charsiu", "parmigiana", "shepherdspie"], ["cannelloni", "shepherdspie", "enchiladas"]]) {
      const L = [glazed, ...rest].map(by), J = session(L).jobs.filter((j) => j.oven), mine = J.filter((j) => j.dish === 0), last = mine[mine.length - 1], before = mine[mine.length - 2];
      expect(J.filter((j) => j.dish && j.oven !== last.oven && j.at > before.at && j.at < last.at), glazed).toEqual([]);
    }
  });
  it("says one stock is enough when a set asks for several, but never counts fish stock", () => {
    const many = D.sets.filter((s) => manyStocks(shopping(s.r.map((r) => ({ dish: D.r[r], p: 4 }))).secs)).map((s) => s.id);
    expect(many).toContain("comfort"); expect(many).not.toContain("fishmonday"); expect(many).not.toContain("vegbakes");
  });
  it("writes the clock", () => expect(clock(75)).toBe("1:15"));
});
