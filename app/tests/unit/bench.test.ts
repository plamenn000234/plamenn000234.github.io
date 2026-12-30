import { describe, expect, it } from "vitest";
import { onBench, toBench, type Open } from "../../src/core/bench";
const H = 3600e3, a: Open = { id: "a", t: 0, p: 120, g: ["0:1"], d: [] };
describe("cards open on the bench", () => {
  it("come back as they were left, for a shift", () => { const l = toBench([], a); expect(onBench(l, "a", 5 * H)).toEqual(a); expect(onBench(l, "a", 13 * H)).toBeUndefined(); expect(onBench(l, "b", 0)).toBeUndefined(); });
  it("one place per card, the last one first, twelve at most", () => { let l: Open[] = []; for (let i = 0; i < 15; i++) l = toBench(l, { ...a, id: "r" + i, t: i }); expect(l).toHaveLength(12); l = toBench(l, { ...a, id: "r5", t: 20, p: 7 }); expect(l).toHaveLength(12); expect([l[0].id, l[0].p]).toEqual(["r5", 7]); });
  it("a broken save is an empty bench", () => { for (const x of [null, 5, [{ id: 1 }], "x"]) expect(onBench(x as any, "a", 0)).toBeUndefined(); });
});
