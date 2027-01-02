// A home dish as a message: what to buy for these portions, the steps, and a link. The link is the page of the dish on the website: it opens
// at once without the app and shows the picture of the dish in the chat. The side dishes have no page there, so theirs opens the app.
import { BASE, fill, ingText, loc, type HomeDish } from "./home";
import { t as tx, type Lang } from "./i18n.svelte";
import { withUS } from "./region";
import { slug } from "./util";

export function dishUrl(h: HomeDish, p: number, l: Lang, side = false) {
  if (side) return `https://app.toquebook.app/v3/#h-${h.k}?p=${p}`;
  const es = l === "es" && h.n[1]; return `https://toquebook.app/${es ? "es/meal-prep/recetas" : "meal-prep/recipes"}/${slug(es || h.n[0])}/?p=${p}`;
}
export function shareDish(h: HomeDish, p: number, l: Lang, side = false): string {
  const f = p / BASE, ing = h.i.map((x) => { const [a, g] = ingText(x, f, l); return `${loc([x[5], x[6]], l)}: ${a}${g ? ` (${g})` : ""}`; });
  const steps = h.s.map((s, i) => `${i + 1}. ${withUS(fill(loc([s[5], s[6]], l), f, l))}`);
  return [`${loc(h.n, l)}, ${p} ${tx(p === 1 ? "portion" : "portions")}`, ing.join("\n"), steps.join("\n"), h.e ? withUS(fill(loc(h.e, l), f, l)) : "", dishUrl(h, p, l, side)].filter(Boolean).join("\n\n");
}
