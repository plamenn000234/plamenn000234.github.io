// Menu ideas for an event (Plamen 17.12.2026): the cook says how many dishes of each kind, the guests, the cuisine and who needs what;
// the app picks a menu from the library. "What goes with what" is not stored in the cards, so it is rules:
// one cuisine, different main ingredients, vegetarian sides, a vegetarian and a gluten-free choice where asked.
// Pure (no stores), so it is unit-tested; the screen is screens/MenuIdea.svelte.
import type { Recipe } from "./catalog";

export type Slot = "cold" | "salad" | "soup" | "main" | "vmain" | "side" | "bowl" | "dessert" | "bread" | "drink";
export type Style = "buffet" | "plated" | "canape";
export interface Need { veg: boolean; gf: boolean; noPork: boolean; noNuts: boolean; halal: boolean }
export interface Brief { style: Style; pax: number; cui: number; counts: Partial<Record<Slot, number>>; need: Need; fmt?: string }
export interface Pick { slot: Slot; r: Recipe }
export interface Idea { picks: Pick[]; notes: string[] }
/** What the generator needs from the library: cards, collection names, product names (for pork and alcohol). */
export interface Lib { R: Recipe[]; folders: string[]; prod: string[] }

export const SLOTS: [Slot, string, string][] = [
  ["cold", "Starters", "Mezze, dips, small plates, canapés"], ["salad", "Salads", ""], ["soup", "Soups", ""],
  ["main", "Mains", "Meat and fish, a different one each"], ["vmain", "Vegetarian mains", "Counted apart from the mains"],
  ["side", "Sides", "Vegetarian, in the cuisine of the mains"], ["bowl", "Hot bites and bowl food", ""],
  ["dessert", "Desserts", ""], ["bread", "Bread and bakery", ""], ["drink", "Drinks", ""],
];
export const SLOT_NAME = Object.fromEntries(SLOTS.map((s) => [s[0], s[1]])) as Record<Slot, string>;
export const NO_NEED: Need = { veg: true, gf: false, noPork: false, noNuts: false, halal: false };

/** Ready event formats: they fill in the counts; the cook changes guests, cuisine and needs. */
export interface Format { id: string; name: string; line: string; style: Style; counts: Partial<Record<Slot, number>>; need?: Partial<Need>; cui?: number; prefer?: string[] }
export const FORMATS: Format[] = [
  { id: "wedding", name: "Wedding buffet", line: "Starters, salads, 3 mains, sides, sweet table", style: "buffet", counts: { cold: 4, salad: 2, main: 3, vmain: 1, side: 3, dessert: 3 }, prefer: ["Buffet", "Plated Banquet & Wedding"] },
  { id: "plated", name: "Plated dinner", line: "Starter, soup, choice of 2 mains, dessert", style: "plated", counts: { cold: 1, soup: 1, main: 2, vmain: 1, side: 2, dessert: 1 }, prefer: ["Plated Banquet & Wedding", "Modern Fine Dining", "Modern Bistro"] },
  { id: "canape", name: "Canapé reception", line: "Cold, hot and sweet bites", style: "canape", counts: { cold: 8, bowl: 4, dessert: 2 }, prefer: ["Canapés", "Bowl Food & Flying Dishes"] },
  { id: "lunch", name: "Business lunch", line: "Soup, salads, 2 mains, sides", style: "buffet", counts: { soup: 1, salad: 2, main: 2, vmain: 1, side: 2, dessert: 2 }, prefer: ["Buffet", "Coffee Breaks & Conference"] },
  { id: "coffee", name: "Coffee break", line: "Savoury, sweet, drinks", style: "canape", counts: { bread: 2, dessert: 3, drink: 2 }, prefer: ["Coffee Breaks & Conference", "Afternoon Tea", "Pâtisserie Boutique"] },
  { id: "iftar", name: "Iftar buffet", line: "Soup, mezze, mains, sides, sweets", style: "buffet", counts: { soup: 1, cold: 4, main: 3, vmain: 1, side: 3, dessert: 3 }, need: { halal: true, noPork: true }, cui: 5, prefer: ["Iftar & Halal Buffet", "Middle Eastern"] },
];

// course tags (constants.ts COURSES): 0 breakfast, 1 starters, 2 salads, 3 soups, 4 mains, 5 sides, 6 sauces, 7 bases, 8 desserts, 9 bread, 10 drinks
const COURSE: Record<Slot, number> = { cold: 1, salad: 2, soup: 3, main: 4, vmain: 4, side: 5, bowl: 4, dessert: 8, bread: 9, drink: 10 };
// collections that are not dishes for a guest's plate
const SKIP_F = /^(Butchery & Yield Tests|Prep & Mise en Place|Texture-Modified Meals|Sugar & Chocolate Décor|Fermentation & Pickling|Breakfast Preserves|House Dairy & Cheese-Making|Salumi & Dry-Curing|Stocks, Fonds|Fine Dining Components|Zero-Waste|Butchery)/;
const NOT_DISH = /\b(oil|sauce|dressing|vinaigrette|for \d+|by shape|gel|tuile|crumb|soil|dust|powder|glaze|coulis|syrup|ganache|garnish|decor|décor|bases?(?! & sides)|doughs?|batter|stock|brine|cure|spice mix|seasoning|fillings?|specs?|breakdown|yield|undercoat|accompaniments|station)\b/i;
// a part of another dish ("Beef for Vitello Tonnato", "Sponge for Stacking"), not "Chateaubriand for Two"
const PART_OF = /\bfor (?!two\b|four\b|one\b|sharing\b|\d)/i;
// meat or fish in a card that the data calls vegetarian (a sub-recipe line such as "Ragù alla Bolognese" is not counted in its diet)
const MEAT_NAME = /\b(bolognese|carbonara|amatriciana|ragù|ragu|beef|veal|pork|lamb|chicken|duck|bacon|ham|sausage|tuna|salmon|prawns?|anchov(y|ies))\b/i;
const NOT_MEAT_NAME = /['"‘’“”]|chickpea|lentil|mushroom|funghi|porcini|vegan|vegetable|vegetarian|soy|tempeh|seitan|tofu|jackfruit|plant|bean|aubergine|\bfor\b|-free|sin carne/i;
const MEAT_PROD = /\b(beef|veal|pork|lamb|mutton|chicken|duck|turkey|goose|rabbit|venison|bacon|ham|pancetta|guanciale|prosciutto|chorizo|salami|sausages?|mince|anchov(y|ies)|tuna|salmon|trout|cod|hake|mackerel|sardines?|prawns?|shrimps?|crab|lobster|mussels?|clams?|squid|octopus|scallops?|fish|gelatine?|lard)\b/i;
const NOT_MEAT_PROD = /palm scallop|vegan|vegetarian|plant|soy|agar|oyster mushroom|king oyster|crab apple|duck egg|vegetable stock|fish-free|-free/i;
const STARCH = /\b(potato(es)?|rice|risotto|paella|biryani|jollof|tahdig|congee|pilaf|pilau|plov|polenta|couscous|bulgur|gnocchi|mash|fries|frites|chips|noodles?|pasta|orzo|quinoa|grains?|barley|farro|freekeh|kasha|buckwheat|dumplings?|spätzle|spaetzle|rösti|rosti)\b/i;
const HANDHELD = /\b(sandwich|burger|club|toastie|wrap|panini|hot dog|sub)\b/i;
const PORK = /\b(pork|bacon|ham|lard|lardo|pancetta|prosciutto|chorizo|salami|guanciale|speck|jam[oó]n|mortadella|nduja|coppa|sobrasada|chashu|kielbasa)\b/i;
const NOT_PORK = /\b(chicken|turkey|beef|veal|duck) (ham|bacon)|mallard/i;
const ALCOHOL = /\b(wine|beer|brandy|rum|vodka|whisk(e)?y|cognac|liqueur|sherry|marsala|calvados|grappa|sake|mirin|kirsch|gin|madeira|vermouth|cider|rakia|ouzo|tequila|amaretto|champagne|prosecco|armagnac|stout|ale|lager|shaoxing|limoncello|campari|aperol|chartreuse|pisco|absinthe|prošek|punsch|alchermes|cointreau|grand marnier|bourbon whiskey)\b/i;
const NOT_ALCOHOL = /vinegar|non-alcoholic|ginger (ale|beer)|bourbon vanilla|flavouring/i;

/** Seeded random numbers, so "Shuffle" gives a new menu and the same seed gives the same menu (tests). */
export function rng(seed: number) { let a = seed >>> 0 || 1; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export function hasPork(r: Recipe, prod: string[]) { return r.tg[1] === 1 || r.lines.some(([p]) => PORK.test(prod[p] || "") && !NOT_PORK.test(prod[p] || "")); }
export function hasAlcohol(r: Recipe, prod: string[]) { return r.lines.some(([p]) => { const n = prod[p] || ""; return ALCOHOL.test(n) && !NOT_ALCOHOL.test(n); }); }
const isGF = (r: Recipe) => !r.algs.includes(1);
// the same dish twice is two cards with one head name ("Shopska Salad"); a generic head ("Canapé") counts by its full name
let GEN: { R: Recipe[]; s: Set<string> } | null = null;
function dkey(r: Recipe, R: Recipe[]) {
  if (GEN?.R !== R) { const n = new Map<string, number>(); for (const x of R) { const k = x.t.toLowerCase(); n.set(k, (n.get(k) || 0) + 1); } GEN = { R, s: new Set([...n].filter(([, c]) => c >= 5).map(([k]) => k)) }; }
  const t = r.t.toLowerCase(); return GEN.s.has(t) ? r.name.toLowerCase() : t;
}
/** Name to show: a generic head ("Canapé · Smoked Trout, Horseradish") shows its second part. */
export function shownName(r: Recipe, R: Recipe[]): string { return dkey(r, R) === r.t.toLowerCase() ? r.t : (r.s || r.name.split(" · ")[1] || r.t); }
const isVeg = (r: Recipe) => r.diet >= 1;
/** A vegetarian card by its data that still has meat or fish by its name or its products. */
export function meatHidden(r: Recipe, prod: string[]) {
  return (MEAT_NAME.test(r.t) && !NOT_MEAT_NAME.test(r.t)) || r.lines.some(([p]) => { const n = prod[p] || ""; return MEAT_PROD.test(n) && !NOT_MEAT_PROD.test(n); });
}
const isStarch = (r: Recipe) => r.tg[1] === 11 || STARCH.test(r.t);

/** Can this card stand in this place of the menu at all (before cuisine and taste)? */
export function fits(r: Recipe, slot: Slot, b: Brief, lib: Lib) {
  if (r.mine || r.semi) return false;
  const f = lib.folders[r.f] || "";
  if (SKIP_F.test(f)) return false;
  if (r.tg[0] !== COURSE[slot]) return false;
  const canape = b.style === "canape", pg = r.pg || 0, grams = !r.pu || r.pu === "g";
  if (slot !== "drink" && (NOT_DISH.test(r.sub + " " + r.t) || PART_OF.test(r.t))) return false;
  if (slot !== "dessert" && /\bsweet\b/i.test(r.sub)) return false;
  if ((slot === "vmain" || slot === "side") && meatHidden(r, lib.prod)) return false;
  if (b.need.noNuts && r.algs.some((a) => a === 8 || a === 5)) return false;
  if ((b.need.noPork || b.need.halal) && hasPork(r, lib.prod)) return false;
  if (b.need.halal && hasAlcohol(r, lib.prod)) return false;
  switch (slot) {
    case "main": if (isVeg(r) || HANDHELD.test(r.t + " " + r.sub) || (grams && pg > 0 && pg < 110)) return false; break;
    case "vmain": if (!isVeg(r) || HANDHELD.test(r.t + " " + r.sub) || (grams && pg > 0 && pg < 110)) return false; break;
    case "side": if (!isVeg(r)) return false; break;
    case "bowl": if (grams && pg > 160) return false; break;
    case "cold": if (canape ? (grams && pg > 45) || /^Cheese Course/.test(f) : grams && (pg > 200 || (pg > 0 && pg < 40))) return false; break;
    case "soup": if (grams && pg > 450) return false; break;
    case "dessert": if (canape ? grams && pg > 70 : grams && pg > 0 && pg < 40) return false; break;
  }
  if (slot === "bowl" && !/^(Canap|Bowl Food)/.test(f) && !r.also.some((x) => /^(Canap|Bowl Food)/.test(lib.folders[x] || ""))) return false;
  return true;
}

/**
 * One menu idea. `keep` = dishes the cook locked (they stay, in their place); `seed` changes the idea.
 * Greedy with a little randomness: each dish scores for the cuisine, a main ingredient not used yet,
 * the favoured collections of the format, and the vegetarian or gluten-free choice still missing.
 */
export function suggest(b: Brief, lib: Lib, seed = 1, keep: Pick[] = [], prefer: string[] = []): Idea {
  const rand = rng(seed), notes: string[] = [];
  const picks: Pick[] = [...keep];
  const dk = (r: Recipe) => dkey(r, lib.R);
  const used = new Set(keep.map((p) => p.r.id)), names = new Set(keep.map((p) => dk(p.r)));
  const pref = new Set(prefer.map((n) => lib.folders.indexOf(n)).filter((i) => i >= 0));
  // "Chef's pick" (-2): one cuisine for the idea, weighted to cuisines that have enough mains; -1 = international mix
  let cui = b.cui;
  if (cui === -2) {
    const mains = new Map<number, number>();
    for (const r of lib.R) if (r.tg[0] === 4 && r.tg[2] >= 0 && fits(r, "main", b, lib)) mains.set(r.tg[2], (mains.get(r.tg[2]) || 0) + 1);
    const locked = keep.find((p) => p.r.tg[2] >= 0);
    if (locked) cui = locked.r.tg[2];
    else { const all = [...mains].filter(([, n]) => n >= 30); let x = rand() * all.reduce((t, [, n]) => t + Math.sqrt(n), 0); cui = all.find(([, n]) => (x -= Math.sqrt(n)) <= 0)?.[0] ?? -1; }
  }
  const order: Slot[] = ["main", "vmain", "cold", "salad", "soup", "bowl", "side", "dessert", "bread", "drink"];
  for (const slot of order) {
    const want = Math.max(0, Math.min(12, Math.round(b.counts[slot] || 0)));
    let have = picks.filter((p) => p.slot === slot).length;
    if (have >= want) continue;
    const pool = lib.R.filter((r) => !used.has(r.id) && !names.has(dk(r)) && fits(r, slot, b, lib));
    let inCui = cui >= 0 ? pool.filter((r) => r.tg[2] === cui) : pool;
    if (cui >= 0 && inCui.length < want - have) {
      const extra = pool.filter((r) => r.tg[2] === -1);
      notes.push(`Few ${SLOT_NAME[slot].toLowerCase()} in this cuisine: added dishes from other cuisines`);
      inCui = [...inCui, ...extra];
      if (inCui.length < want - have) inCui = [...inCui, ...pool.filter((r) => r.tg[2] !== cui && r.tg[2] !== -1)];
    }
    while (have < want && inCui.length) {
      const mine = picks.filter((p) => p.slot === slot).map((p) => p.r);
      const mainsSoFar = picks.filter((p) => p.slot === "main").map((p) => p.r);
      const usedMain = new Set(picks.map((p) => p.r.tg[1]));
      const needVeg = b.need.veg && want - have <= 1 && want >= 2 && !mine.some(isVeg) && slot !== "main";
      const needGF = b.need.gf && want - have <= 1 && want >= 2 && !mine.some(isGF);
      const mainGF = b.need.gf && slot === "main" && !mainsSoFar.some(isGF);
      const fishYet = mainsSoFar.some((r) => r.tg[1] === 5 || r.tg[1] === 6);
      let best: Recipe | null = null, bs = -1e9;
      for (const r of inCui) {
        let s = rand() * 2.2;
        if (r.tg[1] >= 0 && !usedMain.has(r.tg[1])) s += 1;
        if (mine.some((x) => x.tg[1] === r.tg[1] && r.tg[1] >= 0)) s -= 1.5;
        if (slot === "side" && isStarch(r) && mine.some(isStarch)) s -= 6; // one starch among the sides, the rest vegetables
        if (slot === "main" && !fishYet && mainsSoFar.length && (r.tg[1] === 5 || r.tg[1] === 6)) s += 1.2;
        if (pref.size && (pref.has(r.f) || r.also.some((x) => pref.has(x)))) s += 1.3;
        if (needVeg && isVeg(r)) s += 5; else if (needVeg) s -= 5;
        if ((needGF || mainGF) && isGF(r)) s += 4; else if (needGF) s -= 4;
        if (b.style !== "canape" && slot !== "drink" && !r.kcal) s -= 1; // showpieces and cards without data last
        if (s > bs) { bs = s; best = r; }
      }
      if (!best) break;
      picks.push({ slot, r: best }); used.add(best.id); const bk = dk(best); names.add(bk);
      inCui = inCui.filter((r) => r.id !== best!.id && dk(r) !== bk);
      have++;
    }
    if (have < want) notes.push(`Only ${have} of ${want} ${SLOT_NAME[slot].toLowerCase()} found: loosen the needs or pick another cuisine`);
  }
  if (b.need.halal) notes.push("Halal: no pork and no alcohol in the cards. Buy halal meat and check gelatine and stock labels");
  const rank = new Map(SLOTS.map((s, i) => [s[0], i]));
  picks.sort((x, y) => rank.get(x.slot)! - rank.get(y.slot)!);
  return { picks, notes: [...new Set(notes)] };
}

/** Another dish for one place, different from everything on the menu. */
export function swap(b: Brief, lib: Lib, menu: Pick[], at: number, seed: number, prefer: string[] = []): Pick | null {
  const p = menu[at]; if (!p) return null;
  const rest = menu.filter((_, i) => i !== at);
  const one: Brief = { ...b, cui: p.r.tg[2] >= 0 && b.cui === -2 ? p.r.tg[2] : b.cui, counts: { [p.slot]: rest.filter((x) => x.slot === p.slot).length + 1 } };
  // the old dish and everything on the menu stay out, so the swap never gives one of them back
  const out = new Set(menu.map((x) => x.r.id));
  const lib2: Lib = { ...lib, R: lib.R.filter((r) => !out.has(r.id) || rest.some((x) => x.slot === p.slot && x.r.id === r.id)) };
  const got = suggest(one, lib2, seed, rest.filter((x) => x.slot === p.slot), prefer).picks.find((x) => !rest.some((y) => y.r.id === x.r.id));
  return got && !menu.some((y) => y.r.id === got.r.id) ? got : null;
}
