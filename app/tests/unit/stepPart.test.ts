// How much of a product each step takes: half now, the rest later, or the same chicken that was cut in step 1.
import { describe, expect, it } from "vitest";
import sets from "../../src/core/sets.json";
import type { HomeData } from "../../src/core/home";
import { partsOf } from "../../src/core/stepPart";
const p = (name: string, ...texts: string[]) => partsOf(name, texts.map((text, at) => ({ at, text }))).map((x) => (x.from >= 0 ? "from " + x.from : x.f === null ? "?" : Math.round(x.f * 100)));
describe("the share of a product in a step", () => {
  it("half and the rest", () => {
    expect(p("Garlic", "Mix with the yoghurt, half of the grated garlic and ginger, the lemon juice.", "Put in the tomatoes and the rest of the garlic, ginger and salt.")).toEqual([50, 50]);
    expect(p("Ginger", "Mix with the yoghurt, half of the grated garlic and ginger, the lemon juice.", "Put in the tomatoes and the rest of the garlic, ginger and salt.")).toEqual([50, 50]);
    expect(p("Salt", "Stir in a third of the salt.", "Add two thirds of the salt.")).toEqual([33, 67]); expect(p("Salt", "Add ¾ of the salt.", "Add the remaining salt.")).toEqual([75, 25]);
  });
  it("a share belongs to its own product", () => { expect(p("Ground black pepper", "Mix in two thirds of the salt and the pepper.")).toEqual([100]); expect(p("Flour", "Rub half the butter into the flour.")).toEqual([100]); });
  it("what was cut in step 1 is not weighed again", () => { expect(p("Chicken thighs, boneless", "Cut the chicken into strips.", "Roast the chicken.", "Serve the chicken.")).toEqual([100, "from 0", "from 0"]); expect(p("Courgette (zucchini)", "Cut all the vegetables.", "Add the courgette.")).toEqual([100, "from 0"]); });
  it("cut whole first, divided later", () => expect(p("Garlic", "Crush the garlic.", "Fry half the garlic.", "Add the rest of the garlic.")).toEqual([100, 50, 50]));
  it("the last step takes what is left", () => expect(p("Parmesan, grated", "Mix in half the parmesan.", "Finish with parmesan.")).toEqual([50, 50]));
  it("all of it in one step", () => expect(p("Cheddar", "Put half the cheddar between the layers and the rest on top.")).toEqual([100]));
  it("when nobody can tell, it does not guess", () => { expect(p("Olive oil", "Brush with most of the oil.", "Fry in the rest of the oil.")).toEqual(["?", "?"]); expect(p("Salt", "Rub with a little salt.")).toEqual(["?"]); });
  it("a verb, another product or advice is not a share", () => { expect(p("Mushrooms", "Quarter the mushrooms.", "Add the mushrooms.")).toEqual([100, "from 0"]); expect(p("Peanut butter", "Whisk the peanut butter.", "Toss with two thirds of the peanut sauce.")).toEqual([100, "from 0"]); expect(p("Chilli powder", "Add the spices. For children use half the chilli powder.")).toEqual([100]); });
  it("in the home dishes the shares never come to more than the whole, and nearly all are known", () => {
    const d = sets as unknown as HomeData; let n = 0, unknown = 0;
    for (const h of [...Object.values(d.r), ...Object.values(d.sd)]) h.i.forEach((x, i) => {
      const st = h.s.flatMap((s, at) => (s[4].includes(i) ? [{ at, text: s[5] }] : [])); if (!st.length) return; const q = partsOf(x[5], st); n += q.length; unknown += q.filter((y) => y.f === null && y.from < 0).length;
      expect(q.filter((y) => y.f !== null && y.f < 1).reduce((a, y) => a + y.f!, 0), h.n[0] + ": " + x[5]).toBeLessThan(1.03); for (const y of q) expect(y.from).toBeLessThan(h.s.length);
    });
    expect(unknown / n).toBeLessThan(0.02);
  });
});
