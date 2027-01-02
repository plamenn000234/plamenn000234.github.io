import { describe, it, expect } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { folderArt, holidayArt, lessonArt, moduleArt, CHEERS } from "../../src/core/cardArt";

const at = (p: string) => new URL("../../../" + p, import.meta.url);
const json = (p: string) => JSON.parse(readFileSync(at(p), "utf8"));
const has = (pic: string) => !!pic && existsSync(at(`img/dish/${pic}.webp`));

describe("drawings of collections, holidays and lessons", () => {
  it("every collection has its own drawing", () => {
    const names: string[] = json("index.json").folders.map((f: any[]) => f[0]);
    expect(names.filter((n) => !has(folderArt(n)))).toEqual([]);
    expect(new Set(names.map(folderArt)).size).toBe(names.length);
  });
  it("every holiday has its own drawing, an unknown one the laid table", () => {
    const src = readFileSync(at("app/src/core/seasons.ts"), "utf8") + readFileSync(at("app/src/core/seasons-more.ts"), "utf8");
    const ids = [...new Set([...src.matchAll(/\bid: "([a-z-]+-\d{4})"/g)].map((m) => m[1]))];
    expect(ids.length).toBeGreaterThan(18);
    expect(ids.filter((id) => holidayArt(id) === "h-generic" || !has(holidayArt(id)))).toEqual([]);
    expect(holidayArt("harvest-2031")).toBe("h-generic");
  });
  it("every lesson has a drawing", () => {
    const ids: string[] = json("learn.json").mods.flatMap((m: any) => m.L.map((l: any) => l.id));
    expect(ids.filter((id) => !has(lessonArt(id)))).toEqual([]);
    const mods: string[] = json("learn.json").mods.map((m: any) => m.id);
    expect(mods.filter((id) => !has(moduleArt(id)))).toEqual([]);
    expect(has(CHEERS)).toBe(true);
  });
});
