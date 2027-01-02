// A recipe from a web page (the worker reads it, POST /recipe) becomes a card of My recipes. Those cards count in grams, so
// "2 cups flour" and "3 eggs" are weighed with the spoons, cups and pieces of our own home dishes. What can't be weighed
// keeps its amount in the name, so nothing of the page is lost, and the cook sees every line before saving.
import { libName, type Mine } from "./catalog";
import type { HomeData } from "./home";
import { guessAlgs } from "./allergenWords";
import type { Draft } from "./importer";
import { fold } from "./util";

export interface WebRecipe { name: string; y: string; ing: string[]; steps: string[]; by: string; url: string }
/** n = name, g = grams or null, sure = the weight stands on the page (not worked out from cups or pieces). */
export interface Weighed { n: string; g: number | null; sure: boolean }
export type Weigher = (line: string) => Weighed;
export interface WebDraft extends Draft { lines: (Weighed & { was: string })[] }

const FR: Record<string, string> = { "½": "1/2", "¼": "1/4", "¾": "3/4", "⅓": "1/3", "⅔": "2/3", "⅛": "1/8", "⅜": "3/8", "⅝": "5/8", "⅞": "7/8" };
const NUM = "(?:\\d+\\s+\\d\\/\\d|\\d+\\/\\d+|\\d+(?:[.,]\\d+)?)", TO = "\\s*(?:-|–|—|to|or|a|o)\\s*";
const WT = "(?:kg|kilos?|kilograms?|kilogramos?|gr?s?|grams?|gramos?|ml|millilit(?:er|re)s?|mililitros?|cl|dl|l|lit(?:er|re)s?|litros?|lbs?|pounds?|libras?|oz|ounces?|onzas?)\\b\\.?";
const VOL: [RegExp, number][] = [
  [/^(?:tablespoons?|tbsps?|tbs|cucharadas?(?: soperas?)?|cdas?)\b\.?/i, 15], [/^(?:teaspoons?|tsps?|cucharaditas?|cdtas?)\b\.?/i, 5], [/^(?:cups?|tazas?)\b\.?/i, 240],
  [/^(?:fl\.? ?oz|fluid ounces?)\b\.?/i, 30], [/^(?:pints?|pt)\b\.?/i, 473], [/^(?:quarts?|qt)\b\.?/i, 946],
];
const PIECE: [RegExp, string][] = [
  [/^(?:cloves?|dientes?)\b/i, "clove"], [/^(?:cans?|tins?|latas?|jars?|botes?)\b/i, "can"], [/^(?:bunch(?:es)?|manojos?)\b/i, "bunch"], [/^(?:slices?|rebanadas?|lonchas?)\b/i, "slice"],
  [/^(?:leaf|leaves|hojas?)\b/i, "leaf"], [/^(?:sprigs?|ramitas?)\b/i, "sprig"], [/^(?:sticks?|stalks?|ribs?|ramas?)\b/i, "stick"], [/^(?:pinch(?:es)?|pizcas?)\b/i, "pinch"],
  [/^(?:(?:inch|cm|thumb)(?:es)?[- ](?:sized )?(?:pieces?|knobs?)(?: of)?|handfuls?|puñados?|packages?|packets?|packs?|paquetes?|sheets?|heads?|cabezas?|pieces?|piezas?|knobs?|dash(?:es)?|drops?|scoops?|fillets?|cubes?)\b/i, ""],
];
const SIZE: [RegExp, string][] = [[/^(?:extra[- ])?large\b|^grandes?\b/i, "large"], [/^small\b|^pequeñ[oa]s?\b/i, "small"], [/^medium(?:[- ]sized)?\b|^median[oa]s?\b/i, "pc"]];
/** Grams of one millilitre, for what our dishes never measure with a spoon. */
const DENS: [RegExp, number][] = [
  [/\b(?:water|agua|stock|broth|caldo|milk|leche|wine|vino|juice|zumo|vinegar|vinagre|beer|cerveza|coffee|tea|buttermilk|cream|nata|passata|puree|sauce|salsa|yogh?urt|yogur)\b/, 1], [/\b(?:honey|miel|syrup|sirope|molasses|treacle)\b/, 1.4],
  [/\b(?:oil|aceite)\b/, 0.91], [/\b(?:butter|mantequilla|margarine|lard|peanut butter|tahini|mayonnaise|mayonesa)\b/, 0.95], [/\b(?:powdered|icing|confectioners'?) sugar\b|azucar glas/, 0.5], [/\b(?:sugar|azucar)\b/, 0.84], [/\b(?:cornstarch|cornflour|maicena|starch)\b/, 0.53],
  [/\b(?:flour|harina)\b/, 0.53], [/\b(?:cocoa|cacao)\b/, 0.42], [/\b(?:oats?|avena)\b/, 0.38], [/\b(?:breadcrumbs?|panko|pan rallado)\b/, 0.4], [/\b(?:rice|arroz|lentils?|lentejas|beans?|chickpeas?|quinoa|couscous|bulgur|barley|chocolate chips?)\b/, 0.78],
  [/\b(?:parmesan|cheddar|mozzarella|cheese|queso)\b/, 0.42], [/\b(?:nuts?|walnuts?|pecans?|almonds?|hazelnuts?|cashews?|peanuts?|raisins?|nueces|almendras)\b/, 0.5], [/\b(?:peas|corn|guisantes|maiz|berries|blueberries|raspberries)\b/, 0.6],
  [/\b(?:onions?|cebollas?|carrots?|celery|peppers?|zucchini|mushrooms?|broccoli|cauliflower|tomato(?:es)?|potato(?:es)?)\b/, 0.58], [/\b(?:spinach|arugula|kale|basil|parsley|cilantro|mint|dill|lettuce|espinacas?)\b/, 0.12],
];

const num = (s: string) => {
  const m = /^(?:(\d+)\s+)?(\d+)\/(\d+)$/.exec(s.trim()); if (m) return (Number(m[1]) || 0) + Number(m[2]) / (Number(m[3]) || 1);
  return parseFloat(/^[1-9]\d{0,2},\d{3}$/.test(s) ? s.replace(",", "") : s.replace(",", "."));
};
function grams(n: number, unit: string) {
  const u = unit.toLowerCase().replace(/\.$/, "");
  const k = /^k/.test(u) ? 1000 : /^(?:lb|pound|libra)/.test(u) ? 453.6 : /^(?:oz|ounce|onza)/.test(u) ? 28.35 : u === "cl" ? 10 : u === "dl" ? 100 : /^l(?:it|$)/.test(u) ? 1000 : 1;
  return n * k;
}
const round = (g: number) => (g < 10 ? Math.round(g * 10) / 10 : Math.round(g));
const sing = (w: string) => w.replace(/(?<=[a-z]{3})oes$/, "o").replace(/ves$/, "f").replace(/(?<=[a-z]{2})ones$/, "on").replace(/(?<=[a-z]{2}[^s])s$/, "");
const words = (s: string) => fold(s).replace(/\(.*?\)|,.*$/g, " ").replace(/[^a-z' ]+/g, " ").split(/\s+/).filter(Boolean).map(sing);
/** Pieces our dishes never count, in grams: tried first, so ten cherry tomatoes are not a kilo. */
const EACH: [RegExp, number][] = [
  [/\b(?:cherry|grape) tomato(?:es)?$|tomates? cherry$/, 12], [/\begg yolks?$|^yemas?\b/, 18], [/\begg whites?$|^claras?\b/, 33], [/\b(?:bell )?pepper$|\bbell peppers?$/, 150], [/\bchicken breasts?$|pechugas? de pollo$/, 180],
  [/\bcelery (?:stalks?|sticks?|ribs?)$/, 40], [/\b(?:corn )?tortillas?$/, 30], [/\bshallots?$|^chalotas?/, 30],
];
const PREP = /\b(?:finely|roughly|coarsely|freshly|thinly|chopped|diced|sliced|minced|peeled|grated|crushed|cubed|halved|quartered|beaten|cut|picado|picada|troceado|rallado)\b.*$/i;
const tidy = (s: string) => { const t = s.replace(/\s+/g, " ").replace(/\s+([,.;)])/g, "$1").replace(/^[\s,.;:/)*-]+|[\s,;:(-]+$/g, "").replace(/^(?:of|de|del)\s+/i, "").trim(); return t && t[0].toUpperCase() + t.slice(1); };

/** Reads the weights of one spoon, clove, tin or piece from the home dishes, under the English and the Spanish name. */
export function weigher(data: HomeData): Weigher {
  const all = new Map<string, Map<string, number[]>>();
  for (const h of [...Object.values(data.r), ...Object.values(data.sd)]) for (const [g, q, u, , , en, es] of h.i) {
    if (!g || !q || u === "ml" || u === "g") continue;
    const [kind, v] = u === "tbsp" ? ["ml", g / q / 15] : u === "tsp" ? ["ml", g / q / 5] : [u || "pc", g / q];
    for (const n of [en, es]) { const k = words(n).join(" "); if (!k) continue; let m = all.get(k); if (!m) all.set(k, (m = new Map())); const a = m.get(kind); if (a) a.push(v); else m.set(kind, [v]); }
  }
  const mid = (a: number[]) => a.sort((x, y) => x - y)[a.length >> 1];
  const keys = [...all].map(([k, m]) => ({ k: ` ${k} `, w: Object.fromEntries([...m].map(([u, a]) => [u, mid(a)])) as Record<string, number> })).sort((a, b) => b.k.length - a.k.length);
  /** end: the product must be the last word, or "2 chicken stock cubes" would weigh two chickens */
  const find = (name: string, kinds: string[], end: boolean) => { const t = ` ${words(name.replace(PREP, "") || name).join(" ")} `; return keys.find((x) => kinds.some((u) => x.w[u]) && (end ? t.endsWith(x.k) : t.includes(x.k)))?.w; };

  const piece = (name: string, u: string): number | null => {
    if (u === "pinch") return 0.5;
    if (u === "stick" && /\b(?:butter|margarine|mantequilla)\b/i.test(name)) return 113;
    if (u === "can") return find(name, ["can"], false)?.can ?? (/tomato|tomate|coconut milk|leche de coco/i.test(name) ? 400 : /beans?\b|chickpeas?|lentils?|alubias|garbanzos/i.test(name) ? 240 : null);
    if (!["pc", "large", "small"].includes(u)) return find(name, [u], false)?.[u] ?? null;
    const own = EACH.find(([re]) => re.test(fold(name.replace(/,.*$/, "").replace(PREP, "") || name).trim()))?.[1], w = own ? { pc: own } as Record<string, number> : find(name, ["pc", "large", "small"], true); if (!w) return null;
    if (own && own < 50) return own; // yolks and cherry tomatoes come in one size
    const pc = w.pc ?? (w.large ? w.large / 1.3 : w.small / 0.7); return u === "pc" ? pc : u === "large" ? w.large ?? pc * 1.3 : w.small ?? pc * 0.7;
  };
  const volume = (name: string, ml: number) => { const f = fold(name), w = find(name, ["ml"], false)?.ml; const d = (ml < 60 ? w : undefined) ?? DENS.find(([re]) => re.test(f))?.[1] ?? w; return d ? d * ml : null; };

  return (line) => {
    const s = line.replace(/\b(heaped|heaping|level|rounded|scant|generous)\s+(?=t(?:bs|sp|ea|able)|cup)/gi, "").replace(/\u2044/g, "/").replace(/(\d)?\s*([½¼¾⅓⅔⅛⅜⅝⅞])/g, (_, d: string, f: string) => (d ? d + " " : "") + FR[f] + " ").replace(/^[\s•*▢☐-]+/, "").replace(/\s+/g, " ").trim().replace(/^(?:an?|one|una?)\s+(?=\p{L})/iu, "1 ").replace(/^(?:half an?|media?)\s+/i, "1/2 ");
    const done = (name: string, g: number | null, sure: boolean): Weighed => ({ n: tidy(name), g: g && g > 0 ? round(g) : null, sure });
    // the same weight once more in other units: "400g/14oz", "(8 oz)"
    const rest = (t: string) => t.replace(new RegExp(`^\\s*(?:\\/|\\(|or\\b|about\\b)?\\s*${NUM}\\s*-?${WT}(?:\\s*${NUM}\\s*-?${WT})?\\)?`, "i"), "").replace(/^\s*(?:cans?|tins?|jars?|packages?|packets?|packs?|bags?|latas?|botes?|paquetes?)\b/i, "");
    let m = new RegExp(`^(${NUM})(?:${TO}(${NUM}))?\\s*-?(${WT})(?=[\\s/(,]|$)`, "i").exec(s);
    if (m) { const a = num(m[1]), b = m[2] ? num(m[2]) : a; return done(rest(s.slice(m[0].length)), grams((a + b) / 2, m[3]), true); }
    m = new RegExp(`^(${NUM})\\s*(?:x|×|\\()?\\s*(${NUM})\\s*-?(${WT})\\)?(?=[\\s/,]|$)`, "i").exec(s);
    if (m) return done(rest(s.slice(m[0].length)), num(m[1]) * grams(num(m[2]), m[3]), true);
    m = new RegExp(`^(${NUM})(?:${TO}(${NUM}))?(?=\\s|$)`, "i").exec(s); if (!m) return done(s, null, true);
    const n = m[2] ? (num(m[1]) + num(m[2])) / 2 : num(m[1]); let t = s.slice(m[0].length).trim();
    const inside = new RegExp(`\\((?:about|approx\\.?|around|unos)?\\s*(${NUM})\\s*-?(${WT})[^)]*\\)`, "i").exec(t);
    let unit = "", size = "pc", kind = "pc", ml = 0;
    for (const [re, k] of SIZE) { const x = re.exec(t); if (x) { size = kind = k; unit = x[0]; t = t.slice(x[0].length).trim(); break; } }
    const after = kind === "pc" && /^([^,(]*\S)\s+(grandes?|pequeñ[oa]s?|median[oa]s?)(?=$|[,(])/iu.exec(t); if (after) { t = after[1] + t.slice(after[0].length); size = kind = /^g/i.test(after[2]) ? "large" : /^p/i.test(after[2]) ? "small" : "pc"; unit = after[2]; }
    for (const [re, k] of VOL) { const x = re.exec(t); if (x) { ml = k; unit = x[0]; t = t.slice(x[0].length).trim(); break; } }
    if (!ml) for (const [re, k] of PIECE) { const x = re.exec(t); if (x) { kind = k || "?"; unit = x[0]; t = t.slice(x[0].length).trim(); break; } }
    if (inside) return done(t.replace(inside[0], " "), grams(num(inside[1]), inside[2]), true);
    const cl = kind === size && /^(garlic|ajo)\s+cloves?\b/i.exec(t); if (cl) { kind = "clove"; t = cl[1] + t.slice(cl[0].length); }
    const name = tidy(t); if (!name) return done(s, null, true);
    const one = ml ? volume(name, ml * n) : kind === "?" ? null : piece(name, kind);
    if (one) return { n: name, g: round(ml ? one : one * n), sure: false };
    return { n: `${name} (${[m[0].trim(), unit].filter(Boolean).join(" ")})`, g: null, sure: true };
  };
}

/** "Serves 6-8" is 6, "1 loaf" is 1; a page that says nothing gets 4. */
export function portions(y: string): number { const n = parseInt(/\d+/.exec(y)?.[0] || "", 10); return n > 0 && n <= 1000 ? n : 4; }

export function toDraft(r: WebRecipe, w: Weigher): WebDraft {
  const lines = r.ing.filter((x) => !/^[^\d]*:$/.test(x.trim())).map((was) => ({ was, ...w(was) })).filter((x) => x.n);
  const m: Omit<Mine, "id"> = { name: r.name, N: portions(r.y), pg: 0, kcal: 0, diet: 0, algs: guessAlgs(lines.map((x) => libName(x.n) ?? x.n)), ing: lines.map((x) => [x.n, x.g ?? ""]), steps: r.steps, st: "", src: r.url };
  return { ...m, guessed: true, warn: [], lines };
}
