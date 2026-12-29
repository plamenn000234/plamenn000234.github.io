import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
vi.hoisted(() => { (globalThis as any).location ??= { href: "http://localhost/v3/", hash: "", hostname: "localhost" }; });
import { byId, type Recipe } from "../../src/core/catalog";
import { nextSunday } from "../../src/core/week";
import { home, wk } from "../../src/core/weekState.svelte";
import { startWidget } from "../../src/core/widgetSend";

const sent: any[] = [], ID = "7d679b2b"; // beef goulash, a home dish
beforeAll(() => home.load());
beforeEach(() => { vi.useFakeTimers(); sent.length = 0; byId.set(ID, { id: ID, name: "Goulash", t: "Goulash", s: "", N: 4, algs: [], tg: [4, 0, 0], w: [2, 72, 0, 0, 0] } as unknown as Recipe); });
afterEach(() => { vi.useRealTimers(); delete (globalThis as any).window; });

describe("the app tells the Android widget about the week", () => {
  it("an older Android app and the browser have no widget: nothing is sent", async () => {
    (globalThis as any).window = { ChefsheetApp: {} }; startWidget(); wk.save(); await vi.advanceTimersByTimeAsync(9000);
    expect(sent).toEqual([]);
  });
  it("sends on the start and once after several quick changes, own lines included", async () => {
    (globalThis as any).window = { ChefsheetApp: { widget: (x: string) => sent.push(JSON.parse(x)) } };
    startWidget(); await vi.advanceTimersByTimeAsync(9000);
    expect(sent).toHaveLength(1); expect(sent[0].days).toEqual([]);
    wk.v.start = nextSunday(); wk.v.items = [{ id: ID, days: [2], s: 1 }]; wk.save(); wk.v.own = ["Coffee"]; wk.save();
    await vi.advanceTimersByTimeAsync(9000);
    expect(sent).toHaveLength(2); expect(sent[1].days.length).toBeGreaterThan(0); expect(sent[1].buy.items).toContain("Coffee");
  });
});
