import { describe, expect, it } from "vitest";
import { addFind } from "../../src/core/finds.svelte";
describe("recent searches", () => {
  it("newest first, one line for one search, six at most", () => {
    let l: string[] = []; for (const q of ["soup", "beef", " Soup ", "a", "", "rice", "egg", "ham", "cod", "lamb"]) l = addFind(l, q);
    expect(l).toEqual(["lamb", "cod", "ham", "egg", "rice", "Soup"]);
  });
  it("the longer word replaces the half of it typed a moment ago", () => { expect(addFind(["chick", "soup"], "chicken")).toEqual(["chicken", "soup"]); });
});
