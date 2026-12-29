import { afterEach, describe, expect, it } from "vitest";
import { dec, setDec } from "../../src/core/dec";
import { batchNote, fmtG0, fmtQ, partOf, stepPieces, stepWeights } from "../../src/core/util";

afterEach(() => setDec(false));
describe("numbers in the reader's language", () => {
  it("English stays as it was", () => {
    expect(dec("1,250.5 g")).toBe("1,250.5 g");
    expect(fmtG0(1120)).toBe("1.12 kg");
  });
  it("Spanish: comma for decimals, no sign for thousands", () => {
    setDec(true);
    expect(dec("1,250 g")).toBe("1250 g");
    expect(dec("1,250.5 g")).toBe("1250,5 g");
    expect(dec("12,345,678")).toBe("12345678");
    expect(dec("0.6–0.8 %")).toBe("0,6–0,8 %");
    expect(dec("Milk · 1.03 g/ml")).toBe("Milk · 1,03 g/ml");
    expect(fmtG0(1120)).toBe("1,12 kg");
    expect(fmtG0(2.5)).toBe("2,5 g");
    expect(fmtQ(0.25)).toBe("0,25");
  });
  it("Spanish: a text that went through once does not change again", () => {
    setDec(true);
    for (const s of ["1,250.5 g", "0.125", "1.1", "3.25 €"]) expect(dec(dec(s))).toBe(dec(s));
  });
});
describe("notes of the full batch on a card scaled to other portions", () => {
  it("knows amounts of the batch from sizes, times and amounts per portion", () => {
    for (const s of ["Batch · Yield ≈ 300 g", "30 patties × 70 g raw", "Raw 1800 g → ≈ 1300 g", "1.2 kg", "10 portions"]) expect(batchNote(s), s).toBe(true);
    for (const s of ["80% hydration", "250 g raw per plate", "GN 1/1, 4 cm deep", "28 °Brix", "6 h", "slow-baked 4 h", "Batch"]) expect(batchNote(s), s).toBe(false);
  });
  it("takes the amount off the heading only when the card is scaled", () => {
    expect(partOf("PATTIES · 50 PCS", true)).toBe("Patties");
    expect(partOf("TOMATO SAUCE → 760 g", true)).toBe("Tomato sauce");
    expect(partOf("TOMATO SAUCE → 760 g", false)).toBe("Tomato sauce → 760 g");
    expect(partOf("PARMIGIANA · 1 GN 1/1", true)).toBe("Parmigiana");
    expect(partOf("PATTIES · 50 PCS", false)).toBe("Patties · 50 pcs");
    expect(partOf("DOUGH · 80 % HYDRATION", true)).toBe("Dough · 80 % hydration");
  });
});
describe("pieces in the steps of a scaled card", () => {
  it("counts them for the new number of portions", () => {
    expect(stepPieces("Shape 20 patties 1.5 cm; shallow-fry at 170–180 °C 3–4 min", 10, 30)).toEqual([[60, "patties"]]);
    expect(stepPieces("Roll puff 4 mm; cut 50 discs Ø 4.5 cm", 50, 20)).toEqual([[20, "discs"]]);
    expect(stepPieces("Shape 20 patties", 10, 10)).toEqual([]);
  });
  it("leaves times, sizes, weights and amounts per plate alone", () => {
    for (const s of ["Bake 20 minutes", "Rest 10–12 pieces apart", "Lay 3 slices on the plate", "Cut 2 × 20 strips", "≈ 20 leaves", "10 g herbs", "20 pieces per plate", "fold 10 times"]) expect(stepPieces(s, 10, 30), s).toEqual([]);
  });
});
describe("whole amounts repeated in a step", () => {
  const ings: [string, number][] = [["Water", 700], ["Butter, soft", 150], ["Rice", 200]];
  it("are counted for the new batch when the step names the ingredient", () => {
    expect(stepWeights("Pour 700 g boiling water over the bulgur", ings, 3)).toEqual([[2100, "Water"]]);
    expect(stepWeights("Brush both with 150 g butter, season", ings, 0.5)).toEqual([[75, "Butter, soft"]]);
  });
  it("amounts on the plate and other amounts stay", () => {
    for (const s of ["To serve: 200 g rice on one side", "200 g rice per portion", "Mix 100 g water", "Shape balls of 150 g each"]) expect(stepWeights(s, ings, 3), s).toEqual([]);
    expect(stepWeights("Pour 700 g boiling water", ings, 1)).toEqual([]);
  });
});
