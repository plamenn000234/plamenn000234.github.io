// Facts read from a tech card's own text (analysis 10.12 items 8, 16, 17, 18): time, equipment, station per component,
// other versions of the dish and the Learn lessons behind it. Derived at runtime, so all 8,500 cards get them with no data change.
import type { Recipe, Detail } from "./catalog";
import { fold } from "./util";

const NUM = String.raw`(\d+(?:[.,]\d+)?)`, RNG = String.raw`(?:\s*(?:–|-|to)\s*` + NUM + ")?";
const DUR = new RegExp(NUM + RNG + String.raw`\s*(min(?:ute)?s?|h|hrs?|hours?|days?)\b`, "gi");
// storage and safety limits are not working time
const NOT_TIME = /(keeps?|store[sd]?|use within|shelf life|hold(?:s|ing)?(?: hot)?|label|use[- ]by|within|no longer than|up to|at least \d+ ?(?:min|s)\b at|discard)[^.;]*/gi;
const WAIT = /\b(rest|marinat|chill|refrigerat|prove|proof|rise|overnight|brine|cure|set\b|sets|setting|cool|infuse|steep|soak|freeze|ferment|age|mature|drain|dry|hang|macerat|leave|stand|sous[- ]vide|bath|braise|simmer|bake|roast|oven|slow[- ]cook|confit|smok|steam|poach|regenerat|stew)/i;

/** Total and hands-on time in minutes, an estimate from the times written in the method. */
export function cardTime(d: Detail | null) {
  let total = 0, wait = 0;
  for (const c of d?.c || []) for (const s0 of c[3]) {
    if (/^to serve/i.test(s0)) continue;
    const s = s0.replace(NOT_TIME, ""); let m = 0;
    for (const x of s.matchAll(DUR)) {
      const v = Number((x[2] || x[1]).replace(",", ".")), u = x[3].toLowerCase();
      m += u[0] === "m" ? v : u[0] === "h" ? v * 60 : v * 1440;
    }
    if (/overnight/i.test(s) && m < 480) m = 720;
    m = Math.min(m, 96 * 60); total += m; if (WAIT.test(s) || m >= 120) wait += m; // nobody stands at one step for 2 h
  }
  return { total: Math.round(total), active: Math.round(total - wait) };
}
/** The minutes as they are: for a timer or a wait, where minText's rounding to 5 would show 15 min and ring at 13. */
export const exactMin = (m: number) => (m < 60 ? m + " min" : Math.floor(m / 60) + " h" + (m % 60 ? " " + (m % 60) + " min" : ""));
export function minText(m: number) {
  if (m < 60) return Math.max(5, Math.round(m / 5) * 5) + " min";
  if (m >= 48 * 60) return Math.round(m / 1440) + " days";
  const n = Math.round(m / 5) * 5, h = Math.floor(n / 60), r = n % 60; return h + " h" + (r ? " " + r + " min" : "");
}

const KIT: [string, RegExp][] = [
  ["Combi oven", /\bcombi\b|steam oven|combi-steam/i], ["Oven", /\boven\b|\broast\b|\bbake\b|°C fan/i], ["Water bath (sous-vide)", /sous[- ]vide|(?<!over an? (?:hot |simmering )?)water bath|circulator|bath temperature|vacuum(?! food)[^.]*\b[4-9]\d ?°C/i],
  ["Vacuum packer", /\bvacuum(?! (?:food|flask))/i], ["Blast chiller", /blast[- ]chill/i], ["Deep fryer", /deep[- ]?fr|\bfryer\b|(?<!shallow[- ])(?<!stir-)\bfry\b(?![^.;]{0,30}(?:per side|\bpan\b|cm oil|onions?\b))[^.;]{0,40}?\b1[6-9]\d(?:[–-]1[6-9]\d)? ?°C(?![^.;]{0,20}per side)/i],
  ["Grill / plancha", /\bgrill|plancha|chargrill|griddle|salamander/i], ["Smoker", /\bsmoker\b|\bsmoke (?:it|for|over|at|the|to|until|\d)|smoked? over|(?:cold|hot)[- ]smok(?:e|ing)|smoking (?:wood|chips|gun|tray)|\bsmoke[,;] /i],
  ["Blender", /\bblend|liquidis|vitamix|thermomix/i], ["Food processor", /food processor|robot coupe|pulse in/i],
  ["Stand mixer", /stand mixer|\bmixer\b|whisk attachment|paddle|dough hook|\b(?:mix|beat|whip|whisk|knead|cream)\b[^.;]{0,70}\bon (?:low|medium|high) speed/i], ["Ice-cream machine", /churn|ice[- ]cream machine|pacojet/i],
  ["Dehydrator", /dehydrat/i], ["Siphon", /siphon|n2o|cream whipper/i], ["Pasta machine", /pasta machine|(?:sheet|roll)[^.;]{0,30}\bsetting|roller/i],
  ["Mincer", /\bmincer\b|meat grinder|through the (?:mincer|grinder)/i], ["Pressure cooker", /pressure cook/i],
  ["Wok", /\bwok\b/i], ["Tandoor", /tandoor/i], ["Fine sieve", /chinois|fine sieve|muslin|superbag/i],
];
export function equipment(d: Detail | null) {
  // "To serve: 30 g beside grilled fish" names another dish, not the tools of this one
  const t = (d?.c || []).map((c) => c[3].map((s) => (/^to serve/i.test(s) ? s.replace(/\b(grilled|roast(ed)?|baked|smoked|tandoori)\b/gi, "") : s)).join(" ")).join(" ");
  const out = KIT.filter(([, re]) => re.test(t)).map(([n]) => n);
  return out.includes("Combi oven") ? out.filter((x) => x !== "Oven") : out;
}

// station from the component's name first, then its steps (brigade names kept simple)
const ST: [string, RegExp][] = [
  ["Sauce", /sauce|jus|glaze|gravy|stock|fond|velout|beurre|emulsion|reduction|demi|glace|dressing|vinaigrette|mayonnaise|aioli|hollandaise|béarnaise/i],
  ["Pastry", /pastry|(?<!pasta |noodle |dumpling |pizza )dough|sponge|meringue|cream(?!y)|ganache|custard|tuile|crumble|biscuit|cake|tart\b|choux|caramel|sorbet|gelato|ice cream|mousse|praline|chocolate|macaron|syrup/i],
  ["Fish", /\bfish|salmon|cod|tuna|bass|bream|trout|halibut|turbot|prawn|shrimp|scallop|mussel|clam|oyster|lobster|crab|squid|octopus/i],
  ["Garde manger", /salad|tartare|ceviche|carpaccio|terrine|pâté|pate|cured|gravlax|pickle|slaw|crudo|canap|cold|garnish|herb oil/i],
  ["Meat & grill", /grill|steak|skewer|kebab|chop|burger|plancha|bbq|barbecue|chargrill|roast|rack|loin|breast|leg|shoulder|confit|braise/i],
  ["Fryer", /fried|fritter|tempura|crisp|chips|fries|croquette|pakora|bhaji/i],
  ["Veg & starch", /veg|potato|purée|puree|rice|risotto|pasta|noodle|gnocchi|polenta|couscous|grain|beans|lentil|mash|gratin|greens|mushroom/i],
  ["Bakery", /bread|bun|roll|focaccia|brioche|loaf|flatbread|naan|pizza|baguette/i],
  ["Bar", /cocktail|syrup for|bitters|shrub|cordial|punch/i],
];
export function station(name: string, steps: string[], tg: [number, number, number]) {
  const [course, main] = tg;
  if (course === 8) return "Pastry"; if (course === 10) return "Bar"; if (course === 9) return "Bakery";
  if (/^(to )?serv|plat(e|ing)|assembl|finish|garnish$|^bowl$|^to finish/i.test(name.trim())) return "Pass";
  for (const [s, re] of ST) if (re.test(name)) return s;
  const t = steps.join(" ");
  if (/deep[- ]?fr|\bfryer\b/i.test(t)) return "Fryer";
  if (/\bgrill|plancha|chargrill/i.test(t)) return "Meat & grill";
  if (course === 2) return "Garde manger"; if (course === 3) return "Soup & sauce"; if (course === 6 || course === 7) return "Sauce"; if (course === 5) return "Veg & starch";
  if (course === 4 || course === 1) return main === 5 || main === 6 ? "Fish" : main >= 0 && main <= 4 ? "Meat & grill" : main >= 7 ? "Veg & starch" : "";
  return "";
}

/** Other cards of the same dish: the same head name before " · ", or the same name with a different kitchen tag. */
const head = (r: Recipe) => fold(r.name.split(" · ")[0]).replace(/\s*\([^)]*\)/g, "").replace(/[^a-z0-9 ]/g, "").trim();
let heads: Map<string, Recipe[]> | null = null, headsN = 0;
export function versions(r: Recipe, R: Recipe[]): Recipe[] {
  if (!heads || headsN !== R.length) { heads = new Map(); headsN = R.length; for (const x of R) { if (x.mine) continue; const h = head(x); if (h.length < 4) continue; const a = heads.get(h); if (a) a.push(x); else heads.set(h, [x]); } }
  return (heads.get(head(r)) || []).filter((x) => x.id !== r.id).slice(0, 6);
}

// Learn lesson <-> tech card: one pattern per lesson over the dish's head name (before " · "), so a garnish in the subtitle does not count.
// The third pattern, when given, must match the name or subsection too. Method text counts only for techniques that name themselves.
const LES: [string, RegExp, RegExp?][] = [
  ["sous-vide", /sous[- ]vide/i], ["brining", /\bbrine[ds]?\b(?! cheese)|brining/i, /turkey|chicken|pork|pastrami|brine|beef|duck/i],
  ["curing", /curing salt|gravlax|bresaola|pancetta|(?<!chocolate )salami|lardo|home[- ]cured|house[- ]cured|cured (?:ham|salmon|duck|egg|meat|pork|beef|fish|trout|mackerel)|coppa|guanciale|pastrami|corned beef|\bcure\b/i],
  ["smoking", /\bsmok(?:ed|ing|ehouse)\b|cold[- ]smoke|hot[- ]smoke/i], ["terrines", /terrine|pâté|\bpate\b|rillettes|galantine|ballotine/i],
  ["stocks", /\bstock\b|^fond |fumet|consomm|\bbroth\b|^dashi/i], ["roux", /béchamel|bechamel|velouté sauce|sauce velouté|\broux\b|espagnole|mornay/i],
  ["emulsions", /mayonnaise|hollandaise|béarnaise|bearnaise|aioli|beurre blanc|vinaigrette|emulsion|toum/i],
  ["reductions", /\bjus\b|demi-glace|glace de viande|bordelaise|sauce (?:au vin|robert|chasseur|diane)|red wine sauce|port sauce/i],
  ["filled-pasta", /ravioli|tortell(?:i|ini|oni)\b|agnolotti|cappellacci|cappelletti|anolini/i],
  ["pasta-dough", /fresh pasta|pasta dough|tagliatelle|ravioli|tortellini|agnolotti|pappardelle|tortelloni|cappelletti|pici|orecchiette/i],
  ["risotto", /risotto|arancini/i], ["laminated", /croissant|puff pastry|pain au chocolat|pain aux raisins|danish pastr|laminat|kouign/i],
  ["ice-cream", /gelato|ice cream|sorbet|semifreddo|kulfi|granita/i],
  ["creams", /crème pâtissière|creme patissiere|crème anglaise|creme anglaise|custard|bavarois|crème diplomate|crème brûlée|creme brulee|pots? de crème/i],
  ["sugar-choc", /\btempered\b|ganache|pralin|nougat|caramel(?!i[sz])|bonbon|chocolate truffle|\btuiles?\b|brittle/i],
  ["tarts-pastry", /\btart\b|tartlet|tarte (?!flamb)|pâte sucrée|pate sucree|sablé breton|shortcrust|pâte brisée/i],
  ["preferments", /^(?!.*\b(?:on|with|in) (?:a )?(?:toasted |grilled )?sourdough)(?=.*(?:sourdough|levain|poolish|\bbiga\b))/i], ["enriched-doughs", /brioche|challah|panettone|stollen|babka|cinnamon roll|pandoro|kulich/i],
  ["flatbreads-pizza", /pizza|flatbread|\bnaan\b|\bpita\b|focaccia|\broti\b|tortillas?\b|paratha|lavash|chapati|piadina/i],
  ["lacto", /kimchi|sauerkraut|lacto|fermented (?:hot sauce|chilli|chili|vegetables|cabbage)|kombucha|kvass|tepache/i],
  ["quick-pickles", /pickle|pickled|achar|giardiniera|kabees|escabeche/i], ["marinades", /marinade/i],
  ["hydrocolloids", /\bagar\b|gellan|xanthan|fluid gel|\bgel\b|pectin|jelly sheet/i], ["spherification", /spherif|alginate/i],
  ["foams-siphon", /espuma|\bfoam\b|siphon/i], ["dehydration", /dehydrat|crisps? sheet|fruit leather|^(?!.*\bwith\b).*\bpowder\b/i],
  ["fish-raw-bar", /ceviche|crudo|sashimi|\bpoke\b|tiradito|aguachile|tartare of (?:tuna|salmon|sea)|(?:tuna|salmon) tartare|carpaccio of (?:tuna|salmon|scallop)/i],
  ["fish-cooking", /(?:pan[- ]fried|roast(?:ed)?|steamed|poached|grilled|seared|baked) (?:fillet of )?(?:cod|salmon|sea bass|bream|halibut|turbot|hake|trout|mackerel|monkfish|sole|plaice|pollock)/i],
  ["steak-salting", /ribeye|rib-eye|sirloin|striploin|t-bone|tomahawk|onglet|bavette|hanger steak|rump steak|steak frites|beef steak|fillet steak|côte de b(?:oeuf|œuf)/i],
  ["poultry-breakdown", /whole (?:roast )?chicken|spatchcock|supr[eê]me de volaille|chicken supr[eê]me|supr[eê]me of chicken|chicken ballotine/i],
  ["mince-sausage", /sausage|burger patt|kofta|kofte|meatball|koobideh|chevapi|ćevapi|crépinette|salsiccia|boerewors/i],
  ["eggs", /omelette|scrambled eggs|poached eggs?|frittata|soufflé|souffle|eggs benedict|oeufs?|œufs?|shakshuka|tortilla española/i],
  ["batch-cocktails", /batch|punch|pitcher|bottled/i, /cocktail|punch|spritz|negroni|martini|drink|bar/i],
  ["coffee-tea", /espresso|\blatte\b|cappuccino|\bchai\b|\btea\b(?! loaf| cake| sandwich| bread| smoked)|matcha|cold brew|coffee\b(?! cake)/i],
  ["noodles-dumplings", /\b(?:noodles?|ramen|udon|soba|yakisoba|pad thai|chow mein|lo mein|gyoza|mandu|jiaozi|wontons?|siu mai|har gow|dumplings?|bao)\b/i, /asian|japan|chin|korea|thai|viet|noodle|gyoza|mandu|jiaozi|wonton|bao\b/i],
  ["barbecue", /brisket|pulled pork|burnt ends|spare ribs|baby back|short ribs/i, /smok|bbq|barbecue|dry[- ]rub/i],
  ["mushrooms", /mushroom|duxelles|porcini|chanterelle|\bmorels?\b/i], ["petits-fours", /petits? fours?|financier|madeleine|macaron(?!i)|pâte de fruit/i],
  ["sandwiches", /sandwich|\bwrap\b|bánh mì|\bsando\b|tramezzini/i], ["fruit-prep", /fruit salad|fruit skewer|fruit platter|poached pears?/i],
  ["salad-leaves", /leaf salad|green salad|caesar salad|mixed leaves/i], ["zero-proof", /alcohol-free|zero-proof|\bzero\b|\bshrub\b|mocktail/i],
  ["iddsi", /iddsi|level [3-7]\b|puréed diet|minced & moist|soft & bite-sized/i], ["hold-regen", /cook-chill|regenerat|banquet/i],
];
const SELF = new Set(["sous-vide", "spherification", "hydrocolloids", "foams-siphon", "iddsi", "brining"]);
const headName = (r: Recipe) => r.name.split(" · ")[0].split(", ")[0];
/** Up to 2 lesson ids that teach the technique of this card. */
export function lessonsFor(r: Recipe, d: Detail | null) {
  const h = headName(r), hay = r.name + " · " + r.sub, meth = (d?.c || []).map((c) => c[3].join(" ")).join(" ");
  const out: string[] = [];
  for (const [id, re, need] of LES) {
    if (need && !need.test(hay)) continue;
    if (re.test(h) || (SELF.has(id) && re.test(meth))) out.push(id);
    if (out.length >= 2) break;
  }
  return out;
}
