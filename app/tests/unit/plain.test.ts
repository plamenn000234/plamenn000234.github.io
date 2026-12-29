import { expect, test } from "vitest";
import { PLAIN, plainWords } from "../../src/core/plain";
import { ES } from "../../src/core/es";

const w = (...s: string[]) => plainWords(s).map((x) => x.w);
test("kitchen words come in the order the cook meets them", () => {
  expect(w("Sweat the onion 6 min; deglaze with the wine; reduce by half.", "Pass through a fine sieve; mount with butter. Hold ≥ 63 °C max 2 h.")).toEqual(["Sweat", "Deglaze", "Reduce", "Pass, chinois", "Mount with butter", "Hold hot"]);
});
test("a word that means two things is told apart", () => {
  expect(w("Whisk the yolks and sugar; temper with the hot milk.")).toEqual(["Temper"]);
  expect(w("Dip in tempered dark chocolate.")).toEqual(["Temper the chocolate"]);
  expect(w("Serve at room temperature with the chocolate.")).toEqual([]);
  expect(w("Bloom the gelatine in cold water 5 min.")).toEqual(["Bloom the gelatine"]);
  expect(w("Bloom whole spices in ghee.")).toEqual(["Bloom the spices"]);
  expect(w("Bake to 75 °C core.")).toEqual(["Core"]);
  expect(w("Core and slice the pears, bake at 180 °C. Core the apples; slice. Leave the plate at the pass. Reduce the heat.")).toEqual([]);
});
test("every meaning is translated", () => {
  expect(PLAIN.filter(([, , t]) => !(ES as Record<string, string>)[t]).map(([k]) => k)).toEqual([]);
});
