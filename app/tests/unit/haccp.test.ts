// The food safety log: the limits follow the region, a US kitchen types and reads °F, and long cells wrap on paper.
import { afterEach, expect, test } from "vitest";
import { setRegion } from "../../src/core/region";
import { deg, kindLimit, lim, limitsText, recvOk, tempOk, typed, coolState } from "../../src/core/temps";
import { logSheet } from "../../src/core/pdfTable";

afterEach(() => setRegion("eu"));
const plain = (s: string) => s.replace(/\u00a0/g, " ");

test("Europe: °C in, °C out", () => {
  setRegion("eu");
  expect(typed(3.5)).toBe(3.5); expect(plain(deg(3.5))).toBe("3.5 °C"); expect(lim(5)).toBe("5 °C"); expect(kindLimit("hot")).toBe("63 °C or hotter");
  expect(tempOk("fridge", 5)).toBe(true); expect(tempOk("fridge", 5.1)).toBe(false); expect(tempOk("freezer", -17)).toBe(false);
  expect(limitsText()).toContain("Cooling from 60 °C: 10 °C within 1.5 h, 5 °C within 6 h");
});
test("US: °F in, °F out, judged by the whole °F of the Food Code", () => {
  setRegion("us");
  for (const f of [38, 40.5, 41, 0, -10.3, 135, 70, 165]) expect(plain(deg(typed(f)))).toBe(f + " °F");
  expect(tempOk("fridge", typed(41))).toBe(true); expect(tempOk("fridge", typed(41.2))).toBe(false); expect(tempOk("fridge", typed(30))).toBe(true); expect(tempOk("fridge", typed(29))).toBe(false);
  expect(tempOk("freezer", typed(0))).toBe(true); expect(tempOk("freezer", typed(1))).toBe(false);
  expect(tempOk("hot", typed(135))).toBe(true); expect(tempOk("hot", typed(134))).toBe(false);
  expect(recvOk("chilled", typed(41))).toBe(true); expect(recvOk("chilled", typed(42))).toBe(false);
  const at = Date.now(), c = { id: "a", food: "Stew", t0: typed(140), at, by: "", at1: at + 36e5, at2: at + 4 * 36e5 };
  expect(coolState({ ...c, t1: typed(70), t2: typed(41) })).toBe("ok"); expect(coolState({ ...c, t1: typed(71), t2: typed(41) })).toBe("fail");
  expect(limitsText()).toContain("fridge 41 °F, freezer 0 °F, hot holding 135 °F"); expect(limitsText()).toContain("70 °F within 2 h, 41 °F within 6 h");
});
test("a long cell wraps, the row grows and the column names come again on a new page", () => {
  const out: { s: string; x: number; y: number; p: number }[] = []; let p = 1;
  const doc = { addPage: () => p++, setFillColor() {}, setTextColor() {}, setDrawColor() {}, setFont() {}, setFontSize() {}, rect() {}, line() {},
    splitTextToSize: (s: string, w: number) => { const n = Math.max(1, Math.floor(w / 2)), a: string[] = []; for (let i = 0; i < Math.max(1, s.length); i += n) a.push(s.slice(i, i + n)); return a; },
    text: (s: string | string[], x: number, y: number) => { for (const t of [s].flat()) out.push({ s: t, x, y, p }); } };
  const s = logSheet(doc, String); s.table("Temperatures", [["Unit", 2], ["Note", 42], ["By", 122]]);
  const long = "x".repeat(130);
  for (let i = 0; i < 40; i++) s.row(["Fridge " + i, long, "Ana"]);
  const wide = out.filter((o) => /^x+$/.test(o.s)); expect(Math.max(...wide.map((o) => o.s.length)) * 2).toBeLessThanOrEqual(80);
  expect(Math.max(...out.map((o) => o.y))).toBeLessThanOrEqual(284);
  expect(p).toBeGreaterThan(1); expect(out.filter((o) => o.s === "Note").length).toBe(p);
  const rows = out.filter((o) => /^Fridge/.test(o.s)); for (let i = 1; i < rows.length; i++) if (rows[i].p === rows[i - 1].p) expect(rows[i].y - rows[i - 1].y).toBeGreaterThan(3.9 * 4);
});
