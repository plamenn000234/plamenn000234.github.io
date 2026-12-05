// "Checked by chef": a chef signs off a tech card for this kitchen, with the date and the card version.
// Library cards follow the Toquebook standard of their edition; own cards count a version on every save.
import { Persisted, KEYS } from "./store.svelte";
import type { Recipe } from "./catalog";
import { mineList } from "./catalog";

export interface Check { by: string; at: number; ver: number }
export const CK = new Persisted<Record<string, Check>>(KEYS.checks, {});
/** Edition of the library tech-card standard (STANDARD.md): methods, core temperatures, EU allergen order. */
export const STANDARD_ED = "December 2026";

export function cardVer(r: Recipe) {
  if (!r.mine) return { ver: 0, at: 0 };
  const u = mineList().find((x) => x.id === r.id);
  return { ver: Number(u?.ver) || 1, at: Number(u?.updatedAt) || 0 };
}
export function checkOf(r: Recipe) {
  const c = CK.v[r.id]; if (!c) return null;
  const v = cardVer(r);
  return { ...c, stale: r.mine && v.ver > c.ver };
}
export function markChecked(r: Recipe, by: string) {
  CK.v[r.id] = { by: by.trim().slice(0, 60), at: Date.now(), ver: cardVer(r).ver }; CK.save();
}
export function unmark(id: string) { delete CK.v[id]; CK.save(); }
