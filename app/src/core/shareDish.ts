// A home dish as a message: what to buy for these portions, the steps, and the link to the same page with the same portions.
import { BASE, fill, ingText, loc, type HomeDish } from "./home";
import { t as tx, type Lang } from "./i18n.svelte";
import { withUS } from "./region";

export const dishUrl = (h: HomeDish, p: number) => `https://app.toquebook.app/v3/#h-${h.k}?p=${p}`;
export function shareDish(h: HomeDish, p: number, l: Lang): string {
  const f = p / BASE, ing = h.i.map((x) => { const [a, g] = ingText(x, f, l); return `${loc([x[5], x[6]], l)}: ${a}${g ? ` (${g})` : ""}`; });
  const steps = h.s.map((s, i) => `${i + 1}. ${withUS(fill(loc([s[5], s[6]], l), f, l))}`);
  return [`${loc(h.n, l)}, ${p} ${tx(p === 1 ? "portion" : "portions")}`, ing.join("\n"), steps.join("\n"), h.e ? withUS(fill(loc(h.e, l), f, l)) : "", dishUrl(h, p)].filter(Boolean).join("\n\n");
}
