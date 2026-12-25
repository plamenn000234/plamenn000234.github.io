// New tech cards from the server in the Android app: the background check and a tap on "Check for new tech cards" at the same moment.
import { describe, expect, it, vi } from "vitest";
const g = globalThis as any, kept = new Map<string, string>();
g.location = { href: "https://app.toquebook.app/v3/" }; g.window = g; g.Capacitor = { isNativePlatform: () => true };
g.localStorage = { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => kept.set(k, String(v)), removeItem: (k: string) => kept.delete(k) };
const boxes = new Map<string, Map<string, unknown>>();
g.caches = { delete: async (n: string) => boxes.delete(n), open: async (n: string) => { const b = boxes.get(n) ?? new Map(); boxes.set(n, b); return { put: async (k: string, v: unknown) => void b.set(k, v), match: async (k: string) => b.get(k) }; } };
const got: string[] = [];
g.fetch = vi.fn(async (u: string) => {
  await new Promise((r) => setTimeout(r, 5)); const there = String(u).includes("pages.dev"), p = String(u).split("?")[0].split("/").slice(there ? 3 : -1).join("/"); if (there && p !== "data.json") got.push(p);
  return new Response(p === "data.json" ? JSON.stringify({ v: there ? "new" : "old", f: { "index.json": there ? "2" : "1", "r/soups.json": there ? "2" : "1", "learn.json": "1" } }) : "{}");
});
const { refreshData } = await import("../../src/core/data");
describe("new tech cards from the server", () => {
  it("two checks at once download each changed file once", async () => {
    vi.stubGlobal("navigator", { onLine: true });
    const [a, b] = await Promise.all([refreshData(), refreshData(true)]);
    expect(a).toEqual({ checked: true, v: "new", changed: 2 }); expect(b).toEqual(a); expect(got).toEqual(["index.json", "r/soups.json"]);
    expect(JSON.parse(kept.get("cs-data")!)).toEqual({ base: "old", v: "new", files: ["index.json", "r/soups.json"] });
  });
  it("a tap checks again when the background check had nothing to do yet", async () => {
    const [a, b] = await Promise.all([refreshData(), refreshData(true)]); expect(a.checked).toBe(false); expect(b.checked).toBe(true); expect(got.length).toBe(2);
  });
});
