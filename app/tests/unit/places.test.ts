// The screens of the app answer a search too: "allergen", "fridge temperature", "dark", "backup".
import { describe, expect, it, vi } from "vitest";
vi.hoisted(() => { (globalThis as any).location ??= { hash: "", pathname: "/", search: "" }; (globalThis as any).history ??= { replaceState() {}, pushState() {}, state: null }; (globalThis as any).addEventListener ??= () => {}; (globalThis as any).window ??= { addEventListener() {}, matchMedia: () => ({ matches: false, addEventListener() {} }) }; (globalThis as any).document ??= { addEventListener() {}, documentElement: { dataset: {} } }; });
import { PLACES, places } from "../../src/core/places";
import { parse } from "../../src/core/router.svelte";
import { ES } from "../../src/core/es";

const hrefs = (q: string, home: boolean) => places(q, home).map((p) => p.href);
describe("search finds the screens of the app", () => {
  it("at work", () => { expect(hrefs("allergens", false)).toContain("#kitchen"); expect(hrefs("fridge temp", false)[0]).toBe("#haccp"); expect(hrefs("supplier", false)[0]).toBe("#suppliers"); expect(hrefs("menu idea", false)).toContain("#menu-idea"); expect(hrefs("backup", false)).toContain("#settings-data"); });
  it("at home", () => { expect(hrefs("shopping list", true)[0]).toBe("#week"); expect(hrefs("lista de la compra", true)[0]).toBe("#week"); expect(hrefs("dark", true)).toContain("#settings-look"); expect(hrefs("haccp", true)).toEqual([]); });
  it("a dish is not a screen", () => { for (const q of ["beef", "risotto", "lemon tart", "pasta", "chicken stock", "ham", "a"]) expect(hrefs(q, false), q).toEqual([]); });
  it("every address opens its screen and every name is in Spanish", () => { for (const p of PLACES) { expect(parse(p.href).view, p.href).not.toBe("today"); expect(ES[p.name], p.name).toBeTruthy(); expect(ES[p.desc], p.desc).toBeTruthy(); } });
});
