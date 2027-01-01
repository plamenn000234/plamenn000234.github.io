import { beforeEach, describe, expect, it } from "vitest";
import { KEYS, backup, initMt, mtimes, restore } from "../../src/core/store.svelte";

describe("damaged values on the phone", () => {
  beforeEach(() => localStorage.clear());
  it("starts when the list of change times is not an object", () => {
    for (const v of ['"text"', "5", "[1]", "{oops"]) { localStorage.setItem("cs-mt", v); localStorage.setItem(KEYS.theme, '"dark"'); expect(mtimes()).toEqual({}); initMt(); expect(mtimes()[KEYS.theme]).toBe(1); }
  });
  it("one damaged value does not stop the backup of the rest", () => {
    localStorage.setItem(KEYS.favs, '["a"]'); localStorage.setItem(KEYS.notes, "{oops");
    const b: any = backup(); expect(b.data[KEYS.favs]).toEqual(["a"]); expect(KEYS.notes in b.data).toBe(false);
    localStorage.clear(); restore(b); expect(localStorage.getItem(KEYS.favs)).toBe('["a"]');
  });
});
