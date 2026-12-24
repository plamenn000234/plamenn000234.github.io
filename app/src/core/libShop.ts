// Library recipes on the shopping list of a week at home. The cards count in kilos, a shop sells onions, cans and bunches:
// a product the home recipes know too is counted the way they count it, joins their line, and salt and spices go to "Check at home".
import { prodKey, type HomeData, type ShopLine } from "./home";
import { usWords } from "./usWords";

/** A product of the library as tally() adds it up: `q` in kg, L or pieces, as bought (peel and bones counted). */
export interface LibItem { name: string; sec: number; unit: string; q: number }
/** How the home recipes buy a product: names, grams in one piece (0 = by weight), always in the cupboard or not. */
interface Ref { k: string; en: string; es: string; u: string; per: number; p: boolean }

const COUNT = new Set(["", "can", "clove", "stick", "pc"]);
const refs = new WeakMap<HomeData, Map<string, Ref>>();
function refsOf(H: HomeData) {
  let m = refs.get(H); if (m) return m; m = new Map();
  const by = new Map<string, HomeData["r"][string]["i"]>();
  for (const h of [...Object.values(H.r), ...Object.values(H.sd)]) for (const i of h.i) { const k = prodKey(i[5]); by.set(k, [...(by.get(k) || []), i]); }
  for (const [k, l] of by) {
    const n = l.filter((i) => i[1] > 0 && COUNT.has(i[2])), u = n[0]?.[2] ?? "", same = n.filter((i) => i[2] === u), any = l.filter((i) => i[1] > 0 && (i[2] === "large" || i[2] === "small"));
    const use = same.length * 3 >= l.length || (u === "" && (same.length + any.length) * 2 >= l.length) ? (same.length ? same : any) : [];
    const first = l.find((i) => i[5].length === Math.min(...l.map((x) => x[5].length)))!;
    m.set(k, { k, en: first[5].replace(/, (medium|small bunch|cleaned|raw)$/, ""), es: first[6].replace(/ (medianas?)$|, manojo pequeño$/, ""), u, p: l.every((i) => i[3].includes("p")),
      per: use.length ? (use.reduce((a, i) => a + i[0] / i[1], 0) / use.length) * (first[4] === 3 ? 1.15 : 1) : 0 });
  }
  refs.set(H, m); return m;
}

const SAME: [RegExp, string][] = [
  [/^passata$/i, "Tomato passata"], [/^(corn ?starch|cornflour)$/i, "Cornflour"], [/^extra[- ]virgin olive oil$/i, "Olive oil"], [/^(button|chestnut) mushrooms/i, "Mushrooms"], [/^cinnamon$/i, "Ground cinnamon"], [/^allspice$/i, "Ground allspice"],
  [/^chicken thighs?, boneless(, skinless)?$/i, "Chicken thighs, boneless"], [/^(fresh red chilli|chilli, fresh red|red chillies|chilli, red)$/i, "Red chilli"], [/^(green chillies|chilli, green)$/i, "Green chilli"], [/^mince, beef|^beef, minced$/i, "Beef mince"], [/^whipping cream$/i, "Cream"],
];
/** What says nothing about another product: "Leeks, whole" are leeks, "Tomatoes, roasted" are not tomatoes. */
const PLAIN = /^(ripe|fresh|dry|tin|boneless|skinless|boneless, skinless|whole|rough cut|peeled|extra virgin|ground|unsalted)$/i;
/** Sold by the piece, but in no home recipe: grams of one. */
const PIECE: [RegExp, number][] = [[/^celeriac$/i, 700], [/^(red|savoy|green|hispi|napa|chinese) cabbage$/i, 900], [/^fennel( bulbs?)?$/i, 250], [/^parsnips?$/i, 130], [/^turnips?$/i, 130], [/^swede$/i, 500], [/^pears?(, firm)?$/i, 180], [/^(yellow|red and yellow) peppers?$/i, 170], [/^jalapeño/i, 15], [/^(romaine|iceberg|butterhead)( lettuce)?$/i, 350], [/^grapefruit$/i, 300], [/^kohlrabi$/i, 250], [/^(green|golden|dessert|bramley) apples?$/i, 170]];
const PANTRY = /^((black|white) pepper(corns)?\b|bay lea|sea salt|(?!.*(in|with|\/) )[a-z ]*\bvinegar\b|(rapeseed|vegetable|neutral|frying) oil|oregano|thyme, dried|dried thyme|marjoram|savory|rosemary, dried|dried (sage|mint)|cumin|coriander seeds|fennel seeds|mustard seeds|caraway|cayenne|kashmiri chilli|chilli powder|garlic powder|onion powder|cardamom|cloves|star anise|juniper|paprika(?! paste)|(caster|icing|granulated) sugar|cocoa( powder)?$)/i;
const FRUIT: Record<string, [en: string, es: string, g: number]> = { lemon: ["Lemon", "Limón", 110], lime: ["Lime", "Lima", 65], orange: ["Orange", "Naranja", 200] };

/** The name as the home recipes know it, or null. */
function find(m: Map<string, Ref>, name: string): Ref | null {
  const n = SAME.find(([re]) => re.test(name))?.[1] || name.replace(/ \((croutons|from eggs)\)$/, ""), pc = /^([^(]*?),? ?(\d+(?:[.,]\d+)?) ?%(?: fat|, sheet)?$/.exec(n);
  // a 20 % cream does not whip and splits in a hot sauce: it stays a product of its own
  if (pc) return /^cream$/i.test(pc[1]) && Number(pc[2]) < 30 ? null : m.get(prodKey(pc[1])) || null;
  if (n.includes("(")) return m.get(prodKey(n)) || null;
  const c = /^([^,]+), (.+)$/.exec(n);
  if (!c) return m.get(prodKey(n)) || null;
  return m.get(prodKey(c[2] + " " + c[1])) || (PLAIN.test(c[2]) ? m.get(prodKey(c[1])) || null : null) || (n !== name ? m.get(prodKey(n)) || null : null);
}

/** Puts the products of the library cards into the home list. `id` = the key of a line that only library cards need: ticks saved before stay. */
export function addLib(list: { secs: ShopLine[][]; home: ShopLine[] }, items: LibItem[], H: HomeData): { secs: ShopLine[][]; home: ShopLine[] } {
  const m = refsOf(H), secs = list.secs.map((s) => [...s]), home = [...list.home], fruit: Record<string, { juice: number; other: number; name: string; sec: number }> = {};
  const put = (e: ShopLine, pantry: boolean) => {
    const at = home.findIndex((x) => x.k === e.k); let to = secs.find((s) => s.some((x) => x.k === e.k));
    if (at >= 0 && pantry) return;
    if (at >= 0) { home.splice(at, 1); to = undefined; }
    if (!to) { (pantry ? home : secs[e.sec]).push(e); return; }
    const i = to.findIndex((x) => x.k === e.k), o = to[i], herb = e.u === "bunch";
    to[i] = { ...o, g: o.g + e.g, u: herb ? "bunch" : o.u, q: herb ? 1 : o.u === e.u && o.q && e.q ? o.q + e.q : 0, sp: 0 };
  };
  for (const it of items) {
    const g = it.unit === "pcs" ? 0 : it.q * 1000, fr = /^(lemon|lime|orange)s?(?: \((for juice|for zest|wedges)\))?$/i.exec(it.name);
    if (fr) { const k = fr[1].toLowerCase(), f = (fruit[k] ||= { juice: 0, other: 0, name: it.name, sec: it.sec }); if (/^for/.test(fr[2] || "")) f.juice = Math.max(f.juice, g); else f.other += g; continue; }
    const r = find(m, it.name), id = "b:" + it.name, base = { k: r?.k || id, id, sec: it.sec, en: r?.en || it.name, es: r?.es || it.name, fl: "" };
    if (it.unit === "pcs") { put({ ...base, g: 0, q: it.q, u: "" }, false); continue; }
    const pantry = g <= 250 && (r ? r.p : PANTRY.test(it.name));
    if (it.sec === 4 && !/leaves|grass|dried/i.test(it.name)) { put({ ...base, g, q: 1, u: "bunch" }, false); continue; }
    const per = r?.per || PIECE.find(([re]) => re.test(it.name))?.[1] || 0;
    put(per ? { ...base, g, q: g / per, u: r?.per && r.u !== "pc" ? r.u : "" } : it.unit === "L" ? { ...base, g, q: g, u: "ml" } : { ...base, g, q: g, u: "g" }, pantry);
  }
  // the zest and the juice come from the same lemon
  for (const [k, f] of Object.entries(fruit)) { const [en, es, one] = FRUIT[k], g = f.juice + f.other; put({ k, id: "b:" + f.name, sec: f.sec, en, es, fl: "", g, q: g / one, u: "" }, false); }
  const by = (a: ShopLine, b: ShopLine) => usWords(a.en).localeCompare(usWords(b.en));
  secs.forEach((s) => s.sort(by)); home.sort(by); return { secs, home };
}
