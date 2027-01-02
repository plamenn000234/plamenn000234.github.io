// The search of the calculators answers in the language of the kitchen: "merma", "horno", "vida útil".
import { describe, expect, it, vi } from "vitest";
vi.hoisted(() => { (globalThis as any).localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} }; });
import { findTools, TOOLS } from "../../src/tools/registry.svelte";
import { setLang } from "../../src/core/i18n.svelte";

const ids = (q: string) => findTools(q).map((t) => t.id);
describe("search of the tools", () => {
  it("in English", () => { expect(ids("steak")).toContain("doneness"); expect(ids("how to thaw a turkey")).toEqual(["thaw"]); expect(ids("yield")).toContain("yield"); expect(ids("yield")).not.toContain("trim"); expect(ids("bone")).toContain("trim"); expect(ids("")).toEqual([]); expect(ids("the")).toEqual([]); });
  it("in Spanish", () => {
    setLang("es");
    for (const [q, id] of [["rendimiento", "yield"], ["descongelar", "thaw"], ["masa madre", "bakers"], ["horno", "oven"], ["salmuera", "salt"], ["gelatina", "gel"], ["precio", "cost"], ["punto de la carne", "doneness"], ["vida útil", "shelf"], ["bufé", "buffet"], ["helado", "gelato"]]) expect(ids(q), q).toContain(id);
    expect(ids("sal")).toContain("salt");
    expect(ids("thaw")).toContain("thaw"); // the English words still work
    setLang("en");
  });
  it("every tool has Spanish words", () => { setLang("es"); for (const t of TOOLS) if (t.id !== "trim") expect(ids(t.name.split(" ")[0]), t.id).toContain(t.id); setLang("en"); });
});
