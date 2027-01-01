// Which ingredients a step of the method uses, so cook mode shows their grams beside the words. The cards write the way
// cooks talk ("season the lamb", "add the oil"), so after the plain names come the usual words for salt, oil, spices and
// herbs. What no step names is never lost: it stands on the first step of its part as `rest`. Pure, so it is unit-tested.
import { partsOf } from "./stepPart.ts";
export type Comp = [name: string, notes: string[], items: [name: string, grams: number | string][], steps: string[]];
export interface Use { key: string; full: string; n: string; q: number; many: boolean; /** weighed already in this step (counted from 0 over the whole card), -1 = weighed here */ from: number }

const SKIP = new Set("fresh ground whole chopped sliced diced peeled dried unsalted salted minced grated crushed large small medium white black green red yellow brown blue purple pink plain light dark extra virgin cold warm soft hard hot dry with without and the for from cooked raw house dice cubes cube leaf sprig piece pieces cut thin thick fine finely mixed full fat free low style type optional about each per rind skin bone boneless skinless trimmed picked cleaned shredded squeezed drained tinned canned frozen smoked toasted roasted ripe young baby wild long short good strong double single all new old sea baking cooking table".split(" "));
const stem = (w: string) => w === "peppers" ? w : /(ss|us|is)$/.test(w) || w.length < 4 ? w : /ves$/.test(w) && !/(chive|clove|olive|endive|sieve)s$/.test(w) ? w.replace(/ves$/, "f") : /ies$/.test(w) ? w.replace(/ies$/, "y") : /(o|sh|ch|ss|x)es$/.test(w) ? w.slice(0, -2) : w.replace(/s$/, "");
const words = (s: string) => s.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean).map(stem);
const isYield = (n: string) => /^(cooked |total )?yield/i.test(n);

// a clause about the label, the allergens or tasting names products it does not add
const NOT_USED = /\([^)]*\b(contains|allergen)[^)]*\)|\b(label|allergens?)\b[^.;]*|\btaste\b[^.;]*|\b(correct|adjust|check)\b[^.;]*\b(season|salt|acid)[^.;]*/gi;
// what a cook calls it when the product itself is not named; the first list is sure, the second only a good guess
const SAY: [what: RegExp, sure: RegExp, guess?: RegExp][] = [
  [/\bsalt\b|\bpepper(corns?)?$|\bpepper\b(?!s)/i, /\bseason(ed)?\b(?! with sugar)/i, /\bseasonings?\b|\bspices?\b|\brub\b|\bbrine\b|\bboil(ing)?\b[^.;]*\bwater\b|\bblanch|\bsprinkle|\bmarinad/i],
  [/\boil\b|\bghee\b|\blard\b|\bdripping\b|\bbutter\b|\bfat\b/i, /\b(hot|the|in|with|little) (oil|fat)\b|\bfat\b/i, /\b(fry|frying|pan-fry|sear|seared|saut[eé]e?d?|sweat|brown|soften|roast|grill|grease|oiled|brush|dress|drizzle|stir-fry|toss|cook)\b/i],
  [/\b(bay|thyme|rosemary|parsley|dill|basil|oregano|marjoram|sage|mint|coriander|chives?|tarragon|chervil|savory|savoury)\b/i, /\bherbs?\b|\baromatics?\b|\bbouquet\b|\baromats?\b/i, /\bgarnish|\bsimmer\b|\bbraise|\bmarinad|\bspices?\b|\bseason/i],
  [/\b(cumin|paprika|turmeric|cinnamon|cardamom|cloves?|nutmeg|allspice|chilli|cayenne|coriander|fennel seeds?|mustard seeds?|curry|garam|masala|saffron|star anise|sumac|caraway|juniper|peppercorns?|pimento|za.?atar|fenugreek|mace|sichuan|harissa|anise|asafoetida|oregano)\b/i, /\bspic(e|es|ed)\b|\baromatics?\b|\baromats?\b|\bmasala\b|\brub\b/i, /\bseason|\bmarinad|\btoast\b|\bbloom\b|\bsimmer\b/i],
  [/\b(onions?|shallots?|garlic|carrots?|celery|celeriac|leeks?|ginger|chillies|chilli|peppers|courgettes?|zucchini|aubergines?|potato(es)?|tomato(es)?|cabbage|parsnips?|turnips?|mushrooms?|spinach|kale|broccoli|cauliflower|beans|peas|lemongrass|galangal)\b/i, /\bvegetables?\b|\bveg\b|\bmirepoix\b|\baromatics?\b|\baromats?\b|\bsoff?ritto\b|\bsofrito\b|\broots?\b/i, /\bsweat\b|\bmarinad|\bfry\b/i],
  [/\b(flour|sugar|baking powder|bicarbonate|baking soda|cocoa|starch|cornflour|semolina|yeast|milk powder|almonds?|salt|cinnamon)\b/i, /\bdry (ingredients|mix|goods)\b|\bdries\b/i, /\bdough\b|\bbatter\b|\bpastry\b|\bdust(ed)?\b|\bflour(ed)?\b|\bknead\b|\broll\b|\broux\b|\bslurry\b|\bthicken/i],
  [/\b(water|stock|wine|milk|cream|broth|juice|vinegar|beer|dashi|coconut milk|brandy|cognac|port|madeira|passata)\b/i, /\bliquids?\b|\bwet ingredients\b/i, /\bboil\b|\bsimmer\b|\bcover(ed)?\b|\bpoach\b|\bdeglaze\b|\bbraise|\bsteam\b|\bdilute|\bmarinad|\bdough\b|\bbatter\b|\binfuse\b/i],
  [/\b(eggs?|egg yolks?|egg whites?)\b/i, /\begg ?wash\b|\byolks?\b|\bwhites\b|\bcustard\b/i, /\bbatter\b|\bdough\b|\bbind\b|\bpan[eé]\b|\bglaze\b/i],
  [/\b(cheese|parmesan|gruy[eè]re|cheddar|mozzarella|feta|pecorino|emmental|ricotta|manchego|comt[eé]|kashkaval|gorgonzola|halloumi|brie|camembert)\b/i, /\bcheeses?\b/i, /\bgratin|\bsprinkle\b|\bfilling\b/i],
  [/\b(walnuts?|almonds?|hazelnuts?|pistachios?|cashews?|pecans?|peanuts?|pine nuts?)\b/i, /\bnuts\b/i, /\bgarnish|\btoast\b/i],
  [/\b(breadcrumbs?|panko)\b/i, /\bcrumbs?\b|\bpan[eé]\b|\bbread (the|them|each)\b/i, /\bcoat\b/i],
  [/\b(lemon|lime|orange|berries|raspberr(y|ies)|strawberr(y|ies)|blueberr(y|ies)|mango|pineapple|apple|pear)\b/i, /\bfruits?\b|\bcitrus\b|\bzest\b|\bacid\b|\bberries\b/i, /\bgarnish|\bwedges?\b/i],
  [/\b(gelatine?|agar|pectin|xanthan)\b/i, /\bgelatine?\b|\bbloom\b/i, /\bset\b|\bdissolve\b/i],
];
// these go in little by little without the card saying so: two steps that name the salt are not the same salt
const STAPLE = /\b(salt|sugar|pepper|oil|butter|water|flour|stock|broth|dashi|wine|cream|milk|cheese|parmesan|pecorino|parmigiano|starch|cornflour|vinegar|juice|eggs?|yolks?|whites?|soy|honey|syrup|parsley|dill|mint|basil|coriander|chives?|oregano|thyme|sesame|sauce|yoghurt|ghee|lard|cocoa|chilli|cinnamon|paprika|breadcrumbs|panko|lemons?|limes?|mayonnaise|glaze)\b/i;
const ALL = /\b(all|remaining|rest of the|other) (the )?(other |remaining |dry )?(ingredients|products)\b|\beverything\b|\ball (together|in)\b|\bthe rest\b/i;

interface Item { key: string; full: string; n: string; q: number; phrase: string; head: string; mods: string[]; spice: boolean }
function item(key: string, [full, q]: [string, number | string]): Item | null {
  if (typeof q !== "number" || isYield(full)) return null;
  const base = words(full.split(/[,(;]/)[0]).filter((w) => !/^\d/.test(w)), good = base.filter((w) => w.length >= 3 && !SKIP.has(w));
  // "Lemon juice" is asked for as "the lemon" as often as "the juice"
  const last = (a: string[]) => a[a.length - 1] ?? "", juice = last(good) === "juice" && good.length > 1, own = juice ? good.slice(0, -1) : good;
  return { key, full, n: full.split(/[,(]/)[0].trim(), q, phrase: " " + base.join(" ") + " ", head: last(own), mods: own.slice(0, -1).filter((w) => w.length >= 3), spice: last(own) === "pepper" };
}
/** The ingredients of one part that a step names. */
function named(step: string, list: Item[]): Set<Item> {
  let t = " " + words(step.replace(NOT_USED, " ")).join(" ") + " "; const out = new Set<Item>();
  // the longest names first, and each takes its words with it: "beef stock" is not the beef
  for (const x of [...list].sort((a, b) => b.phrase.length - a.phrase.length)) if (x.phrase.length > 4 && t.includes(x.phrase)) { out.add(x); t = t.split(x.phrase).join(" | "); }
  const has = (w: string) => !!w && t.includes(" " + w + " ");
  const spice = list.some((x) => x.spice), taken = new Set<string>();
  for (const x of list) if (!out.has(x) && (has(x.head) || (x.head === "peppers" && !spice && has("pepper")))) { out.add(x); taken.add(x.head); }
  // a word that is not the product itself ("beef" in Beef chuck and Beef stock) goes to the first one only
  for (const x of list) { if (out.has(x)) continue; const w = x.mods.find((m) => !taken.has(m) && has(m)); if (w) { out.add(x); taken.add(w); } }
  return out;
}
/** For every part and every step of it: the ingredients with their grams for the base batch, and those that no step names. */
export function cardUses(c: Comp[]): { use: Use[]; rest: Use[] }[][] {
  const out = c.map((x) => x[3].map(() => ({ use: [] as Use[], rest: [] as Use[] })));
  const steps = c.flatMap(([, , , s], i) => s.map((x, k) => ({ i, text: x, plain: x.replace(NOT_USED, " "), to: out[i][k] })));
  if (!steps.length) return out;
  const at = new Map<Item, number[]>(), open = (l: Item[]) => l.filter((x) => !at.get(x)!.length);
  const find = (l: Item[], ks: number[]) => ks.forEach((k) => { for (const x of named(steps[k].text, l)) at.get(x)!.push(k); });
  // a part written without steps is cooked in the next part that has them ("TOPPING", then "BOWL")
  const cookedIn = c.map((_, i) => steps.find((s) => s.i >= i)?.i ?? steps[steps.length - 1].i);
  const pots = [...new Set(cookedIn)].map((p) => ({ p, ks: steps.flatMap((s, k) => (s.i === p ? [k] : [])), title: c[p][0], list: c.flatMap((x, i) => (cookedIn[i] === p ? x[2].map((y, k) => item(i + ":" + k, y)).filter((y) => y !== null) : [])) }));
  for (const { ks, title, list } of pots) {
    for (const x of list) at.set(x, []);
    find(list, ks);
    const first = (re: RegExp) => ks.find((k) => re.test(steps[k].plain)) ?? -1;
    for (const x of open(list)) {
      const say = SAY.filter(([w]) => w.test(x.full)), sure = ks.filter((k) => say.some(([, re]) => re.test(steps[k].plain)));
      if (sure.length) { at.set(x, sure); continue; }
      const all = first(ALL); if (all >= 0) at.set(x, [all]);
    }
    // the part next door names it: the parsley of the dish is chopped under GARNISH
    // (not when that part has its own: its "salt" is the salt of that part)
    const left = open(list);
    for (const o of pots) if (o.ks !== ks) find(left.filter((x) => !o.list.some((y) => y.head === x.head)), o.ks);
    for (const x of open(list)) { const k = SAY.map(([w, , re]) => (re && w.test(x.full) ? first(re) : -1)).filter((n) => n >= 0); if (k.length) at.set(x, [Math.min(...k)]); }
    // "Whisk the dressing" in the part DRESSING is everything the dressing is made of
    const name = words(title.split("·")[0]).filter((w) => w.length > 3 && !SKIP.has(w)), k = ks.find((n) => words(steps[n].text).some((w) => name.includes(w)));
    if (k !== undefined) for (const x of open(list)) at.set(x, [k]);
    const use = (x: Item): Use => ({ key: x.key, full: x.full, n: x.n, q: x.q, many: at.get(x)!.length > 1, from: -1 });
    for (const x of list) {
      // the plates at the end are made from what is in the pot
      const plate = (n: number) => /^to serve\b/i.test(steps[n].text), ns = [...at.get(x)!].sort((a, b) => a - b).filter((n, k) => !k || !plate(n)), part = partsOf(x.full, ns.map((n) => ({ at: n, text: steps[n].plain })), false), staple = STAPLE.test(x.full);
      ns.forEach((n, k) => { const y = part[k], u = { ...use(x), many: ns.length > 1 };
        if (y.f !== null && y.f < 1 && !plate(n)) { u.q = x.q * y.f; u.many = false; } else if (!staple && y.from >= 0) { u.from = y.from; u.many = false; }
        else if (y.f === null && y.from < 0) u.many = true; else if (!staple && y.f === 1 && part.every((z, j) => j === k || z.from >= 0)) u.many = false;
        steps[n].to.use.push(u); });
    }
    steps[ks[0]].to.rest.push(...open(list).map(use));
  }
  return out;
}
