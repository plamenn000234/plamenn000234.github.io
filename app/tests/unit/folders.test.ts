import { describe, expect, it } from "vitest";
import { cleanFolders, create, inFolder, put, remove, rename } from "../../src/core/folders";

describe("the cook's own folders", () => {
  it("a new folder takes the recipe and stands first", () => {
    const l = create(create([], "Christmas menu", "a1"), "Tuesday staff meal");
    expect(l.map((f) => [f.n, f.ids])).toEqual([["Tuesday staff meal", []], ["Christmas menu", ["a1"]]]);
    expect(new Set(l.map((f) => f.id)).size).toBe(2);
  });
  it("the same name again is the same folder, whatever the case and the spaces", () => {
    const l = create(create([], "Brunch", "a"), "  brunch ", "b");
    expect(l).toHaveLength(1); expect(l[0].ids).toEqual(["b", "a"]);
  });
  it("an empty name makes nothing and a long one is cut", () => {
    expect(create([], "   ")).toEqual([]);
    expect(create([], "x".repeat(90))[0].n).toHaveLength(40);
  });
  it("a recipe goes in and out, also in two folders at once", () => {
    let l = create(create([], "One"), "Two");
    l = put(put(l, l[0].id, "r"), l[1].id, "r");
    expect(inFolder(l, "r").map((f) => f.n)).toEqual(["Two", "One"]);
    l = put(l, l[0].id, "r");
    expect(inFolder(l, "r").map((f) => f.n)).toEqual(["One"]);
  });
  it("renames, but not to nothing and not to the name of another folder", () => {
    const l = create(create([], "One"), "Two");
    expect(rename(l, l[0].id, " Deux ")[0].n).toBe("Deux");
    expect(rename(l, l[0].id, "")).toEqual(l);
    expect(rename(l, l[0].id, "one")).toEqual(l);
    expect(rename(l, l[0].id, "TWO")[0].n).toBe("TWO");
  });
  it("taking a folder away leaves the others", () => { const l = create(create([], "One"), "Two"); expect(remove(l, l[0].id).map((f) => f.n)).toEqual(["One"]); });
  it("a broken backup does not break the screen", () => {
    expect(cleanFolders(null)).toEqual([]);
    expect(cleanFolders([{ id: "a", n: "Good", ids: ["x", 4, "x"] }, { n: "no id" }, "z", { id: "b", n: "No list" }])).toEqual([{ id: "a", n: "Good", ids: ["x"] }, { id: "b", n: "No list", ids: [] }]);
  });
});
