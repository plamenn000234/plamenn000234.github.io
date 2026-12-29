// The Spanish text of a tech card (es/<collection>.json) beside the English card, which keeps the numbers.
import { beforeAll, describe, expect, it, vi } from "vitest";
vi.hoisted(() => { (globalThis as any).window ??= { addEventListener() {}, matchMedia: () => ({ matches: false, addEventListener() {} }) }; (globalThis as any).document ??= { addEventListener() {}, documentElement: { dataset: {}, classList: { toggle() {}, add() {} } } }; (globalThis as any).location ??= { href: "http://localhost/v3/", hash: "", hostname: "localhost", origin: "http://localhost", protocol: "http:", search: "" }; });
import { readFileSync } from "node:fs";
import * as C from "../../src/core/catalog";
import * as I from "../../src/core/i18n.svelte";

beforeAll(async () => {
  vi.stubGlobal("fetch", async (u: string) => { const p = /(?:es|r)\/[^/?]+\.json|index\.json/.exec(String(u)); return p ? new Response(readFileSync("../" + p[0], "utf8")) : new Response("", { status: 404 }); });
  I.setLang("es"); await C.load();
});

describe("tech cards in Spanish", () => {
  it("shows the Spanish text and keeps the English card for the sums", async () => {
    const r = C.byId.get("245c2b81")!, d = await C.detail(r);
    expect(C.isEs(d)).toBe(true); expect(I.rs(r)).toContain("Pechuga de pavo"); expect(r.name).toContain("Turkey");
    expect(d.c[2][3][0]).toMatch(/Season/); expect(C.stepsIn(d, d.c[2])[0]).toMatch(/Salpimentar/); expect(C.headIn(d, d.c[0])).toBe("PAVO");
    expect(C.storeIn(d)).toContain("recalentar"); expect(d.st).toContain("reheat");
  });
  it("links to the page of the card on the website, the Spanish one when there is one", () => {
    expect(C.webUrl(C.byId.get("245c2b81"))).toBe("https://toquebook.app/es/r/dinde-aux-marrons-245c2b81/");
    // "Lunch Box · Chicken…": the website leads with the dish, as the app does
    const t = I.titles.v!, x = C.R.find((r) => r.name.startsWith("Lunch Box · ") && !t[r.id])!;
    expect(C.webUrl(x)).not.toContain("/r/lunch-box-"); expect(C.webUrl(x)).toContain("-" + x.id + "/");
  });
  it("a card without a Spanish version stays in English", async () => {
    const t = I.titles.v!, r = C.R.find((x) => !t[x.id])!, d = await C.detail(r);
    expect(C.isEs(d)).toBe(false); expect(I.rt(r)).toBe(r.t); expect(C.stepsIn(d, d.c[0])).toBe(d.c[0][3]);
  });
  it("a copy for the own recipes takes the Spanish text", async () => {
    const r = C.byId.get("245c2b81")!, m = C.mineDraft(r, await C.detail(r));
    expect(m.name).toContain("Pechuga"); expect(m.steps.join(" ")).toContain("mantequilla");
  });
  it("pieces and notes keep the numbers of the card", async () => {
    const t = I.titles.v!; let pcs = 0, notes = 0;
    for (const r of C.R.filter((x) => t[x.id])) {
      const d = await C.detail(r); if (!C.isEs(d)) throw new Error(r.id + " has no Spanish text");
      for (const c of d.c) {
        for (const n of c[1]) { const s = C.noteIn(d, n); if (s !== n) { notes++; expect((s.match(/\d/g) || []).join("")).toBe((n.match(/\d/g) || []).join("")); expect(s).not.toContain("#"); } }
        c[3].forEach((_, i) => C.piecesIn(d, c, i, r.N, r.N * 3).forEach(([q, w]) => { pcs++; expect(q % 3).toBe(0); expect(w).toMatch(/^[\p{L}-]+( [\p{L}-]+)*$/u); }));
      }
    }
    expect(notes).toBeGreaterThan(500); expect(pcs).toBeGreaterThan(20);
  });
});
