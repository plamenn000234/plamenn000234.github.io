import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { cardUses, type Comp } from "../../src/core/stepUse";

const one = (items: [string, number | string][], ...steps: string[]) => cardUses([["", [], items, steps] as Comp])[0];
const names = (u: { full: string }[]) => u.map((x) => x.full);

describe("the grams each step of cook mode shows", () => {
  it("names the ingredients of the step", () => {
    const [a, b] = one([["Beef chuck", 2000], ["Onion", 300]], "Sear the beef.", "Chop the onion.");
    expect(names(a.use)).toEqual(["Beef chuck"]); expect(names(b.use)).toEqual(["Onion"]);
  });
  it("finds three-letter words", () => expect(names(one([["Cod fillet", 900], ["Eggs", 100]], "Skin the cod; beat the egg.")[0].use)).toEqual(["Cod fillet", "Eggs"]));
  it("reads the plural both ways", () => expect(names(one([["Tomatoes", 400], ["Bay leaves", 2], ["Radish", 9]], "Dice the tomato, slice the radishes, add the bay leaf.")[0].use)).toEqual(["Tomatoes", "Bay leaves", "Radish"]));
  it("shows more than six", () => expect(one([["Salt", 1], ["Sugar", 1], ["Flour", 1], ["Butter", 1], ["Milk", 1], ["Honey", 1], ["Yeast", 1]], "Mix salt, sugar, flour, butter, milk, honey and yeast.")[0].use).toHaveLength(7));
  it("a word two products share goes to the one named in full", () => expect(names(one([["Beef chuck", 2000], ["Beef stock", 1000]], "Add the beef stock.")[0].use)).toEqual(["Beef stock"]));
  it("a shared kind of product shows them all", () => expect(names(one([["Red peppers", 200], ["Green peppers", 150], ["Black pepper", 2]], "Dice the peppers.", "Add pepper.")[0].use)).toEqual(["Red peppers", "Green peppers"]));
  it("'season' is salt and pepper when no step names them", () => expect(names(one([["Lamb", 900], ["Salt", 9], ["Black pepper", 2]], "Season the lamb.")[0].use)).toEqual(["Lamb", "Salt", "Black pepper"]));
  it("'the oil' is the olive oil, and frying takes the oil nobody named", () => {
    expect(names(one([["Olive oil", 40], ["Onion", 100]], "Sweat the onion in the oil.")[0].use)).toEqual(["Olive oil", "Onion"]);
    expect(names(one([["Sunflower oil", 40], ["Onion", 100]], "Chop the onion.", "Fry until golden.")[1].use)).toEqual(["Sunflower oil"]);
  });
  it("a label is not a use: allergens and tasting add nothing", () => {
    const s = one([["Milk 3%", 700], ["Salt", 6]], "Warm the milk with the salt.", "Label with the date and allergens (milk).", "Taste and adjust with salt.");
    expect(s[1].use).toEqual([]); expect(s[2].use).toEqual([]);
  });
  it("says when a product is used in more than one step", () => {
    const s = one([["Butter", 200], ["Leek", 50]], "Melt the butter.", "Finish with butter and leek.");
    expect(s[0].use[0].many).toBe(true); expect(s[1].use[1].many).toBe(false);
  });
  it("half now and the rest later are two weights", () => {
    const s = one([["Butter", 200], ["Leek", 50]], "Sweat the leek in half the butter.", "Whisk in the remaining butter."), b = (n: number) => s[n].use.find((x) => x.full === "Butter")!;
    expect([b(0).q, b(0).many, b(1).q, b(1).many]).toEqual([100, false, 100, false]);
  });
  it("what was cut or browned before is not weighed again, but salt and butter may be added twice", () => {
    const s = one([["Beef chuck", 2000], ["Salt", 20]], "Dice the beef; add salt.", "Simmer the beef, add salt.");
    expect(s[0].use.find((x) => x.full === "Beef chuck")).toMatchObject({ q: 2000, many: false, from: -1 }); expect(s[1].use.find((x) => x.full === "Beef chuck")).toMatchObject({ from: 0 });
    expect(s[1].use.find((x) => x.full === "Salt")).toMatchObject({ many: true, from: -1 });
  });
  it("the plating step does not ask to weigh the pot again", () => expect(names(one([["Beef chuck", 2000], ["Parsley", 10]], "Braise the beef.", "To serve: 200 g beef per plate, parsley on top.")[1].use)).toEqual(["Parsley"]));
  it("sugar on the plate does not make the sugar of the dough \"in all\"", () => expect(one([["Sugar", 100]], "Whisk the sugar.", "To serve: dust with 1 g icing sugar.")[0].use[0].many).toBe(false));
  it("what no step names stands on the first step of its part", () => {
    const s = one([["Lentils", 500], ["Asafoetida", 1]], "Rinse the lentils.", "Boil.");
    expect(names(s[0].rest)).toEqual(["Asafoetida"]); expect(s[1].rest).toEqual([]);
  });
  it("a part without steps gives its products to the next step", () => {
    const u = cardUses([["GARNISH", [], [["Cress", 20]], []], ["SERVICE", [], [], ["To serve: 200 g."]]] as Comp[]);
    expect(names(u[1][0].rest)).toEqual(["Cress"]);
    expect(names(cardUses([["A", [], [], ["Boil."]], ["B", [], [["Cress", 20]], []]] as Comp[])[0][0].rest)).toEqual(["Cress"]);
  });
  it("a part without steps is cooked in the next one", () => {
    const u = cardUses([["TOPPING", [], [["Shallots", 200]], []], ["BOWL", [], [["Noodles", 900]], ["Boil the noodles.", "Fry the shallots."]]] as Comp[]);
    expect(names(u[1][1].use)).toEqual(["Shallots"]); expect(u[1][0].rest).toEqual([]);
  });
  it("finds a product that another part of the card names", () => {
    const u = cardUses([["STEW", [], [["Lamb", 900], ["Parsley", 10]], ["Brown the lamb."]], ["GARNISH", [], [], ["Scatter the parsley."]]] as Comp[]);
    expect(names(u[1][0].use)).toEqual(["Parsley"]);
  });
  it("skips yields and amounts without a number", () => expect(one([["Yield", 900], ["Salt", "to taste"]], "Salt; the yield is 900 g.")[0]).toEqual({ use: [], rest: [] }));

  it("no ingredient of the library is lost, and few are left for the list of the rest", () => {
    const dir = new URL("../../../r/", import.meta.url); let all = 0, rest = 0, lost = 0;
    for (const f of readdirSync(dir)) for (const d of Object.values(JSON.parse(readFileSync(new URL(f, dir), "utf8"))) as { c?: Comp[] }[]) {
      const c = d?.c; if (!Array.isArray(c) || !c.some((x) => x[3]?.length)) continue;
      const u = cardUses(c).flat(), seen = new Set(u.flatMap((s) => [...s.use, ...s.rest].map((x) => x.key))); rest += u.reduce((n, s) => n + s.rest.length, 0);
      c.forEach((x, i) => x[2].forEach((y, k) => { if (typeof y[1] !== "number" || /^(cooked |total )?yield/i.test(y[0])) return; all++; if (!seen.has(i + ":" + k)) lost++; }));
    }
    console.info(`steps: ${all} ingredient lines, ${rest} named by no step`);
    expect(all).toBeGreaterThan(90000); expect(lost).toBe(0); expect(rest / all).toBeLessThan(0.03);
  }, 30000); // the whole library, on a slow machine too
  it("does not lend the salt of one part to another part that has its own", () => {
    const u = cardUses([["FISH", [], [["Sea bass", 1600], ["Salt", 12]], ["Dry the fish; salt before cooking."]], ["ARTICHOKES", [], [["Artichokes", 500], ["Salt", 4]], ["Cook the artichokes until tender."]]] as Comp[]);
    expect(u[0][0].use.filter((x) => x.n === "Salt").map((x) => x.q)).toEqual([12]);
    expect([...u[1][0].use, ...u[1][0].rest].map((x) => x.q)).toContain(4);
  });
});
