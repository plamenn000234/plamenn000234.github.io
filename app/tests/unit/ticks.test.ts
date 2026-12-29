import { describe, expect, it } from "vitest";
import { ticked, toggle } from "../../src/core/ticks";

describe("ticks of an order", () => {
  it("keep how much was made", () => { const t = toggle({}, "a", 8000); expect(t).toEqual({ a: 8000 }); expect(ticked(t, "a", 8000)).toEqual({ done: true, more: 0 }); expect(ticked(t, "b", 5)).toEqual({ done: false, more: 0 }); });
  it("thirty more guests open the line again with what is missing", () => { const t = { a: 8000 }; expect(ticked(t, "a", 10000)).toEqual({ done: false, more: 2000 }); expect(toggle(t, "a", 10000)).toEqual({ a: 10000 }); });
  it("rounding is not a change, and fewer guests leave it done", () => { expect(ticked({ a: 8000 }, "a", 8100).done).toBe(true); expect(ticked({ a: 8000 }, "a", 5000).done).toBe(true); });
  it("a second tap takes the tick away and leaves the others", () => { const t = { a: 1, b: 2 }; expect(toggle(t, "a", 1)).toEqual({ b: 2 }); expect(t).toEqual({ a: 1, b: 2 }); });
  it("a line without grams can be ticked too", () => { const t = toggle(undefined, "pinch", 0); expect(ticked(t, "pinch", 0).done).toBe(true); expect(toggle(t, "pinch", 0)).toEqual({}); });
});
