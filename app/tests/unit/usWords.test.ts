// In the US the home recipes speak American; the data, the keys and Europe do not change.
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import data from "../../src/core/sets.json";
import { buyText, ingText, loc, prodName, shopping, type HomeData } from "../../src/core/home";
import { setRegion, withUS } from "../../src/core/region";
import { usWords } from "../../src/core/usWords";
const D = data as unknown as HomeData, all = [...Object.values(D.r), ...Object.values(D.sd)];
const texts = [...all.flatMap((h) => [h.n, h.e, h.d, h.l, ...h.i.map((i) => [i[5], i[6]]), ...h.s.map((s) => [s[5], s[6]])]), ...D.sets.flatMap((s) => [s.n, s.x])].filter(Boolean) as [string, string][];

describe("in the US", () => {
  beforeEach(() => setRegion("us")); afterEach(() => setRegion("eu"));
  it("no British name is left in a home recipe", () => {
    const left = texts.map((t) => loc(t, "en")).filter((t) => /aubergine|courgette|\bmince\b|(?<!ground )coriander|spring onion|chilli|yoghurt|cornflour|sweetcorn|lasagne|sulphite|favourite|flapjack|\btins?\b|\btrays?\b|hot grill|filo\b|sultana|soured|coeliac|icing sugar|paper case|desiccated|pitta|colour|flavour|gherkin|treacle|ready-rolled|\bminces\b|to the boil|litre|\bchips\b/i.test(t.replace(/Ground coriander/g, "")));
    expect(left).toEqual([]);
  });
  it("no ground coriander turns into fresh cilantro in the steps", () => {
    for (const h of all) if (h.i.some((i) => i[5] === "Ground coriander") && !h.i.some((i) => /^Coriander/.test(i[5]))) expect(usWords(h.s.map((x) => x[5]).join(" ")), h.n[0]).not.toMatch(/cilantro/i);
  });
  it("keeps the amounts in the steps and the ground spice", () => {
    const slots = (s: string) => (s.match(/\{[^}]*\}/g) || []).join();
    for (const t of texts) expect(slots(usWords(t[0]))).toBe(slots(t[0]));
    expect(usWords("Ground coriander")).toBe("Ground coriander"); expect(usWords("Black pepper")).toBe("Black pepper"); expect(usWords("Grilled cheese sandwiches")).toBe("Grilled cheese sandwiches");
  });
  it("reads well", () => {
    expect(["Beef mince", "Mince, half beef, half pork", "Coriander, small bunch", "Aubergines (eggplants)", "Tomato passata", "Chilli flakes", "Chilli powder", "Red chilli", "Beef chilli", "Oat flapjacks", "Red peppers"].map(usWords))
      .toEqual(["Ground beef", "Ground meat, half beef, half pork", "Cilantro, small bunch", "Eggplants", "Strained tomatoes (passata)", "Red pepper flakes", "Pure chile powder", "Red chile", "Beef chili", "Chewy oat bars", "Red bell peppers"]);
    expect(loc(["Beef mince", "Carne picada de ternera"], "es")).toBe("Carne picada de ternera");
  });
  it("writes small weights in ounces and thin slices in inches", () => {
    expect(ingText([40, 0, "", "", 1, "Butter", "Mantequilla"], 0.5, "en")).toEqual(["¾ oz", "20 g"]);
    expect(ingText([4, 0, "", "", 1, "Orange peel", ""], 0.5, "en")).toEqual(["2 g", ""]);
    expect(withUS("Slice them 2–3 mm thin")).toBe("Slice them ⅛ in (2–3 mm) thin"); expect(withUS("Cut it 7 mm thick")).toBe("Cut it ¼ in (7 mm) thick");
  });
  it("the shopping list changes its words, not its keys", () => {
    const list = () => shopping([{ dish: all.find((h) => h.n[0] === "Beef chilli")!, p: 4 }]).secs.flat(), us = list();
    setRegion("eu"); const eu = list();
    expect(us.map((e) => e.k).sort()).toEqual(eu.map((e) => e.k).sort()); setRegion("us"); expect(us.map((e) => prodName(e, "en"))).toContain("Ground beef");
  });
});
it("eggs are bought by the piece, without a weight; in Europe the words stay British", () => {
  setRegion("eu"); const e = shopping([{ dish: all.find((h) => h.i.some((i) => i[5] === "Eggs"))!, p: 4 }]).secs.flat().find((x) => x.k === "egg")!;
  expect(buyText(e, "en")).toMatch(/^\d+$/); expect(usWords("Beef mince")).toBe("Beef mince");
});
