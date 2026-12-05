// Monthly content drop (global plan item 17): drops.json at the site root, newest first. Recipes shows "New this month".
import { ROOT } from "./catalog";
export interface Drop { m: string; t: string; intro: string; hi: [string, string][]; ids: string[] }
let p: Promise<Drop | null> | null = null;
/** The newest drop while it is fresh (this month or last month), else null. */
export function latestDrop() {
  if (!p) p = fetch(ROOT + "drops.json").then((r) => (r.ok ? r.json() : [])).then((a: Drop[]) => {
    const d = a?.[0]; if (!d) return null;
    const now = new Date(), cur = now.getFullYear() * 12 + now.getMonth(), dm = +d.m.slice(0, 4) * 12 + (+d.m.slice(5, 7) - 1);
    return cur - dm <= 1 ? d : null;
  }).catch(() => { p = null; return null; });
  return p;
}
