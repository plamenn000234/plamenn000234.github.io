import { describe, expect, it, vi } from "vitest";
import { csv } from "../../src/core/csv";
import { parseText, TEMPLATE, toDrafts } from "../../src/core/importer";
vi.mock("../../src/core/catalog", () => ({ libName: () => null }));

describe("csv for the spreadsheet of this phone", () => {
  it("an English phone: commas between cells, a point in numbers", () => expect(csv([["Item", "Qty"], ["Butter, unsalted", 1250.5]], "en-GB")).toBe('\uFEFFItem,Qty\n"Butter, unsalted",1250.5'));
  it("a Spanish, German or Bulgarian phone: semicolons and a decimal comma, or Excel puts the whole line in one cell", () => {
    for (const l of ["es-ES", "de-DE", "bg-BG"]) expect(csv([["Item", "Qty"], ["Butter, unsalted", 0.625]], l)).toBe("\uFEFFItem;Qty\nButter, unsalted;0,625");
    expect(csv([["Item", 0.5]], "es-MX")).toBe("\uFEFFItem,0.5");
  });
  it("a text that looks like a formula stays a text", () => expect(csv([["=1+1", "@x", "+359 88", "-", "-18 °C", "a\"b"]], "en")).toBe("\uFEFF'=1+1,'@x,'+359 88,-,-18 °C,\"a\"\"b\""));
  it("is read back by the import", () => expect(parseText(csv([["a;b", "c,d"], ["x\ny", 1.5]], "de"))).toEqual([["a;b", "c,d"], ["x\ny", "1,5"]]));
  it("the template comes back as the same recipe from a German Excel", () => {
    const rows = parseText(TEMPLATE).map((r) => r.map((c) => (/^\d+(\.\d+)?$/.test(c) ? Number(c) : c)));
    expect(toDrafts(parseText(csv(rows, "de")))![0].ing).toEqual([["Beef chuck", 1800], ["Onions", 600], ["Tomato paste", 60], ["Plain flour", 40], ["Beef stock", 1500], ["Salt", 18]]);
  });
  it("a wrong locale does not stop the file", () => expect(csv([["a", 1.5]], "xx_bad")).toBe("\uFEFFa,1.5"));
});
