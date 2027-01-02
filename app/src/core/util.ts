// Small pure helpers, ported 1:1 from the 2.x app.
export const fold = (s: unknown) => String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
  .replace(/ı/g, "i").replace(/ø/g, "o").replace(/æ/g, "ae").replace(/œ/g, "oe").replace(/ß/g, "ss");
export const key = (s: unknown) => fold(String(s)).replace(/\s+/g, " ").trim();

// A generic first part ("Canapé · Beef Tartare · Brioche…") would make 120 list rows read "Canapé": the dish leads, the kind moves to the line below.
const KIND = /^(Canapé|Moulded Bonbon|Lunch Box)$/;
export function splitName(n: string): [string, string] {
  const p = n.split(" · ");
  if (p.length > 2 && KIND.test(p[0])) return [p[1], [p[0], ...p.slice(2)].join(" · ")];
  if (p.length === 2 && KIND.test(p[0])) return [p[1], p[0]];
  const i = n.indexOf(" · ");
  return i < 0 ? [n, ""] : [n.slice(0, i), n.slice(i + 3)];
}
/** Eggs are counted in pieces in a kitchen: "(≈ 8 pcs)" beside the grams. Whole egg 50 g, yolk 18 g, white 32 g without
 *  shell (the same weights the order list uses). Pasteurised / liquid / dried egg is bought by weight: no count. */
export function eggPcs(name: string, g: number) {
  const n = name.toLowerCase();
  if (!isFinite(g) || g <= 0 || /pasteuri|liquid|carton|powder|dried|quail|duck|noodle|pasta|tagliatelle|pappardelle|wash|glaze/.test(n)) return "";
  const per = /^egg yolks?\b/.test(n) ? 18 : /^egg whites?\b/.test(n) ? 32 : /^(whole )?eggs?\b(?! (yolk|white))/.test(n) ? 50 : 0;
  if (!per) return "";
  const k = g / per; return k < 0.75 ? "" : ` (≈ ${k < 10 ? Math.round(k * 2) / 2 : Math.round(k)} pcs)`;
}
/** Small amounts in spoons for a home kitchen: " (≈ ½ tsp)" beside the grams, when a scale cannot weigh them well.
 *  Grams per level 5 ml teaspoon. Curing salts, gelling agents and yeast stay in grams: a spoon is not exact enough. */
const TSP: [RegExp, number][] = [
  [/nitrite|curing|prague|\bcure\b|agar|xanthan|gellan|alginate|pectin|gelatin|transglut|citric|lecithin|yeast|stabili|colou?r|extract of|truffle|essence/i, 0],
  [/\b(?:fresh|leaves|sprigs?|bunch|whole|sticks?|pods?|bay|stars?|cloves? garlic|garlic cloves?|capers?|olives|flakes? of|nuts?|seeds? for)\b(?!.*(?:ground|powder))/i, 0],
  [/(?:flaky|flake|maldon|coarse) (?:sea )?salt|salt flakes/i, 4], [/\bsalt\b(?!ed)/i, 6],
  [/baking powder|baking soda|bicarbonate/i, 4.6], [/icing sugar|powdered sugar/i, 2.6], [/sugar/i, 4.2], [/honey|treacle|molasses|syrup/i, 7],
  [/\boil\b/i, 4.5], [/vinegar|soy sauce|tamari|fish sauce|worcester|lemon juice|lime juice|mirin|tabasco|hot sauce|\bwater\b|vanilla extract|sherry|brandy|rum\b/i, 5],
  [/tomato pur[eé]e|tomato paste|mustard(?! (?:seed|powder))|miso|harissa|paste/i, 5.5], [/cornflour|cornstarch|potato starch|cocoa/i, 2.7], [/\bflour\b/i, 2.6],
  [/\bdried (?:oregano|thyme|basil|mint|dill|parsley|marjoram|sage|rosemary|tarragon|herbs?|savory)|(?:oregano|thyme|basil|mint|marjoram|savory|herbs?),? dried|herbes de provence/i, 1],
  [/ground|powder|paprika|cumin|cinnamon|turmeric|pepper(?:corns?)?,? (?:black|white)|(?:black|white|cayenne) pepper|nutmeg|allspice|curry|garam|chilli flakes|coriander seeds?|cardamom|sumac|za.?atar|ras el hanout|five[- ]spice|seasoning|\bspice/i, 2.4],
];
export function spoons(name: string, g: number) {
  const per = TSP.find(([re]) => re.test(name))?.[1]; if (!per || !isFinite(g) || g <= 0) return "";
  const t = g / per; if (t > 9.2) return ""; // over 3 tablespoons: weigh it
  if (t < 0.18) return " (a pinch)";
  const fr = (x: number) => { const q = Math.max(1, Math.round(x * 4)), w = Math.floor(q / 4); return (w || "") + ["", "¼", "½", "¾"][q % 4]; };
  return t < 2.8 ? ` (≈ ${fr(t)} tsp)` : ` (≈ ${fr(Math.round((t / 3) * 2) / 2)} tbsp)`;
}
/** Vegetables and fruit in pieces for a home kitchen: " (≈ 2)", " (≈ 3 cloves)". Grams of one medium piece, trimmed. */
const PIECE: [RegExp, number, string?][] = [
  [/^garlic( cloves?)?$/, 5, "clove"], [/^celery( (stalks?|sticks?))?$/, 40, "stick"], [/^(red |white |yellow )?onions?$/, 120], [/^(banana )?shallots?$/, 35], [/^spring onions?$/, 15], [/^leeks?$/, 150], [/^carrots?$/, 80], [/^parsnips?$/, 120],
  [/^((floury|waxy) )?potato(es)?$/, 150], [/^sweet potato(es)?$/, 260], [/^(ripe )?tomato(es)?$/, 110], [/^(red|green|yellow) peppers?$/, 150], [/^courgettes?$/, 200], [/^aubergines?$/, 270], [/^cucumbers?$/, 250], [/^((green|dessert) )?apples?$/, 165], [/^(bramley|cooking) apples?$/, 200], [/^pears?$/, 170], [/^(ripe )?bananas?$/, 115], [/^avocados?$/, 150], [/^mango(es)?$/, 250], [/^beetroots?$/, 150], [/^fennel( bulbs?)?$/, 230], [/^red chill(i|ies)$/, 15],
];
const CUT = /,? \(?(ripe|floury|waxy|peeled|fresh|raw|medium|firm|diced|finely diced|fine dice|chopped|finely chopped|sliced|finely sliced|thinly sliced|minced|crushed|grated|brunoise|julienne|rough cut|roughly chopped|halved|quartered|unpeeled|trimmed|net)\)?$/;
export function vegPcs(name: string, g: number) {
  let n = name.toLowerCase(); for (let i = 0; i < 3; i++) n = n.replace(CUT, "");
  const x = PIECE.find(([re]) => re.test(n)); if (!x || !isFinite(g) || g <= 0) return "";
  const k = g / x[1]; if (k < 0.2 || k > 24) return "";
  const q = x[2] || k >= 4 ? Math.max(1, Math.round(k)) : Math.max(0.25, k < 0.4 ? 0.25 : Math.round(k * 2) / 2), w = Math.floor(q), t = (w || "") + (q - w === 0.5 ? "½" : q - w === 0.25 ? "¼" : "");
  return ` (≈ ${t}${x[2] ? " " + x[2] + (q > 1 ? "s" : "") : ""})`;
}
/** "1 portion", "10 portions". */
export const por = (n: number) => `${n} portion${n === 1 ? "" : "s"}`;
/** Kitchen rounding: 0.1 g below 10 g, whole grams to 500 g, 5 g steps to 1 kg, then kg with 2 decimals. */
import { usWeight } from "./region";
import { dec } from "./dec";
/** The name of a part of a card for reading: many cards keep it in capitals ("GOULASH" is shown as "Goulash"). */
export const part = (s: string) => { const h = s && headOf(s, true); return h && h === h.toUpperCase() ? s[0] + s.slice(1).toLowerCase() : s || ""; };
/** The same for a batch of another size: "Assembly · 10 portions" and "Tomato sauce → 760 g" tell the full batch, so the amount goes. */
export const headOf = (s: string, scaled: boolean) => (scaled ? (s || "").replace(/\s*[·→]\s*≈?\s*\d[\d.,]*(?:\s?[\p{L}/]+(?:\s\d\/\d)?){0,3}$/u, "") : s);
export const partOf = (s: string, scaled: boolean) => part(headOf(s, scaled));
// Words after a number that are not things to count: times, sizes, weights, small words.
const NOT_PCS = "min|mins|minutes|hours?|days?|weeks|months|seconds|sec|times|sides|layers|stages|parts|turns|folds|passes|batches|additions|cm|mm|g|kg|ml|l|L|cl|dl|degrees|rounds|coats|pulses|steps|spoons|tbsp|tsp|equal|more|thin|per|bars?|is|as|guests|persons|changes|strokes|holes|declared|and|or|to|into|for|from|in|at|on|with|the|of|x|major|allergens";
const PCS = new RegExp(`(?<![\\d–.,×x°/≈~-]|[×x≈~] )\\b([4-9]|[1-9]\\d{1,2}) (?!(?:${NOT_PCS})\\b)((?:(?!(?:${NOT_PCS})\\b)[a-z-]+ ){0,2}?(?!(?:${NOT_PCS})\\b)[a-z-]{2,}[a-rt-z]s)\\b(?! (?:per|each|a|on each)\\b)`, "g");
/** Pieces a step tells for the full batch, counted for p portions: "Shape 20 patties" on a card for 10 gives 60 for 30.
 *  Only whole multiples of the batch are taken: "3 slices on each plate" stays 3 for everybody. */
export function stepPieces(s: string, N: number, p: number): [number, string][] {
  if (p === N || !(N >= 4)) return [];
  const out: [number, string][] = [];
  for (const m of s.matchAll(PCS)) { const k = +m[1] / N, q = Math.round(k * p); if (k >= 1 && Number.isInteger(k) && q > 0 && m[2] !== "portions" && !out.some((o) => o[1] === m[2])) out.push([q, m[2]]); }
  return out;
}
/** Whole amounts of an ingredient a step repeats ("Pour 700 g boiling water"), for f batches: [2100, "Water"]. */
export function stepWeights(s: string, ings: [string, unknown, ...unknown[]][], f: number): [number, string][] {
  if (Math.abs(f - 1) < 1e-6 || /\bper (?:portion|guest|person|plate|kg|l|litre|piece)\b|each plate|plates only|^to serve|^plate|\bserve \d/i.test(s)) return [];
  const out: [number, string][] = [];
  for (const m of s.matchAll(/(?<![\d–.,×x≈-]|[×x≈] )\b(\d[\d.,]*) ?(g|kg|ml|l|L)\b(?: of)?(?: the)?((?: [a-z-]+){1,3})/g)) {
    const q = parseFloat(m[1].replace(/,/g, "")) * (m[2] === "kg" || m[2].toLowerCase() === "l" ? 1000 : 1);
    if (/^ (?:each|a|per|on|in|at|for|and|or|balls?|pieces?|portions?)\b/.test(m[3])) continue;
    const x = ings.find((x) => x[1] === q && m[3].split(/ (?:with|and|or|in|per)\b/)[0].split(" ").some((w) => w.length > 2 && fold(x[0]).split(/[^a-z]+/)[0] === fold(w)));
    if (x && !out.some((o) => o[1] === x[0])) out.push([q * f, x[0]]);
  }
  return out;
}
/** Does the small note of a part tell amounts of the full batch ("Raw 1800 g → ≈ 1300 g", "30 patties × 70 g raw")? */
export const batchNote = (s: string) => /^(batch|yield|raw|dry|dough|≈|[\d.,]+ (?!%|cm|mm|h\b|min|°))|→|yield|reduces? to/i.test(s) && /\d/.test(s) && !/\bper\b/i.test(s);
export function fmtG(g: number) {
  if (!isFinite(g) || g <= 0) return "–";
  const us = usWeight(g); if (us) return fmtG0(g) + " (" + us + ")";
  return fmtG0(g);
}
/** Grams only, also in the US. */
export function fmtG0(g: number) {
  if (g >= 1000) return dec((Math.round(g / 10) / 100).toLocaleString("en")) + " kg";
  if (g >= 500) return Math.round(g / 5) * 5 + " g";
  if (g >= 10) return Math.round(g) + " g";
  return dec(String(Math.round(g * 10) / 10)) + " g";
}
export function roundQty(q: number, u: string) {
  if (q <= 0) return 0;
  if (u === "pcs") return Math.ceil(q - 1e-9);
  // under 1 kg / 1 L the list shows grams / ml: 1 g steps below 100 g, then 5 g steps
  if ((u === "kg" || u === "L") && q < 1) return q < 0.1 ? Math.ceil(q * 1000 - 1e-6) / 1000 : Math.ceil(q * 200 - 1e-6) / 200;
  if (q >= 5) return Math.ceil(q * 2 - 1e-9) / 2;
  if (q >= 0.5) return Math.ceil(q * 10 - 1e-9) / 10;
  return Math.ceil(q * 100 - 1e-9) / 100;
}
/** An order quantity with its unit, for people: under 1 kg / 1 L in g / ml ("0.01 kg" hid whether it was 6 or 14 g). */
export function fmtQU(q: number, u: string): [string, string] {
  if ((u === "kg" || u === "L") && q > 0 && q < 1) return [String(Math.round(q * 1000)), u === "kg" ? "g" : "ml"];
  return [fmtQ(q), u];
}
/** Portions to cook: whole, rounded up (41.3 -> 42). */
export const wholeP = (p: number) => Math.max(0, Math.ceil(p - 1e-6));
export function fmtQ(q: number) {
  if (!q) return "–";
  return dec(q < 1 ? q.toFixed(2).replace(/0+$/, "").replace(/\.$/, "") : (Math.round(q * 10) / 10).toString());
}
/** First number in a table cell; a range "60–65" gives its middle. */
export const num = (s: unknown) => {
  const m = String(s).replace(",", ".").match(/\d+(\.\d+)?/g);
  if (!m) return NaN;
  return m.length > 1 && /[–-]/.test(String(s)) ? (parseFloat(m[0]) + parseFloat(m[1])) / 2 : parseFloat(m[0]);
};
export const f1 = (v: number) => (isFinite(v) ? dec((Math.round(v * 10) / 10).toLocaleString("en")) : "–");
/** Three digits that count: 0.125, 2.84, 48, 1,250. For conversions, where one decimal turned 125 g into "0.1 kg". */
export const f3 = (v: number) => (isFinite(v) ? dec(Number(v >= 1000 ? Math.round(v) : v.toPrecision(3)).toLocaleString("en", { maximumFractionDigits: 3 })) : "–");
export const f0 = (v: number) => (isFinite(v) ? dec(Math.round(v).toLocaleString("en")) : "–");
export function fmtT(s: number) {
  s = Math.max(0, Math.ceil(s));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
  return (h ? h + ":" + String(m).padStart(2, "0") : m) + ":" + String(x).padStart(2, "0");
}
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/** Times in recipe steps ("simmer 20 min", "2–3 h", "1½ hours", "1 h 30 min", "2 horas y media"), for tap-to-start timers. */
const TN = String.raw`\d+(?:[.,]\d+)?[½¼¾]?|[½¼¾]`, TH = "hours?|hrs?|horas?|h", TM = "minutes?|minutos?|mins?", TS = "seconds?|segundos?|secs?|s";
const TM_RE = new RegExp(String.raw`(?<![\d.,½¼¾])(${TN})(\s*(?:–|-|to|a|o|or)\s*(?:${TN}))?\s*(?:(${TH})(?![\p{L}\d])(?:(?:\s+(?:and|y))?\s+(?:(\d+)\s*(?:${TM})|(media))(?![\p{L}\d]))?|(${TM})(?![\p{L}\d])|(?:${TS})(?![\p{L}\d]))`, "gu");
const FRAC: Record<string, number> = { "½": 0.5, "¼": 0.25, "¾": 0.75 };
const tnum = (n: string) => (parseFloat(n.replace(",", ".")) || 0) + (FRAC[n.slice(-1)] || 0);
/** Splits text into plain parts and timer parts. */
export function timeParts(s: string): Array<{ t: string; sec?: number }> {
  const out: Array<{ t: string; sec?: number }> = [];
  let last = 0;
  for (const m of s.matchAll(TM_RE)) {
    const sec = Math.round(tnum(m[1]) * (m[3] ? 3600 : m[6] ? 60 : 1)) + (m[2] ? 0 : Number(m[4]) || (m[5] ? 30 : 0)) * 60; // a range counts from its shorter end
    if (!sec || sec > 172800) continue;
    if (m.index! > last) out.push({ t: s.slice(last, m.index) });
    out.push({ t: m[0], sec });
    last = m.index! + m[0].length;
  }
  if (last < s.length) out.push({ t: s.slice(last) });
  return out;
}
/** Shelf life from a storage note: the chilled (or ambient, then frozen) storage temperature and how long it keeps.
 *  Cooling targets ("63 °C to 10 °C within 2 h"), hot holding and reheating are not shelf life, so they are skipped. */
export function shelf(st: unknown) {
  const s = String(st || "");
  const r: { temp: string; ms: number | null; txt: string } = { temp: "", ms: null, txt: "" };
  const H = 36e5;
  const DUR = /(\d+(?:[.,]\d+)?)(?:\s*[–-]\s*\d+)?\s*(h|hrs?|hours?|days?|d|weeks?|wk|months?)\b/gi;
  const TEMP = /(?:[≤<]\s*)?[−-]?\d+(?:\s*[–-]\s*[−-]?\d+)?\s*°\s*C/g;
  const ms = (n: number, u: string) => { u = u.toLowerCase(); return u[0] === "h" ? n * H : u[0] === "d" ? n * 24 * H : u[0] === "w" ? n * 7 * 24 * H : n * 30 * 24 * H; };
  const val = (t: string) => { const m = t.replace(/−/g, "-").match(/-?\d+/g) || []; return m.map(Number); };
  // a duration that is a deadline for an action, not storage time
  const isDeadline = (pre: string) => /(within|in|max\.?|for|up to|≤|after)\s*$/i.test(pre) &&
    /(cool\w*|chill\w*|blast\w*|reheat\w*|serv\w*|plated|platter|station|garnish\w*|finish\w*|hot|≥\s*6\d\s*°\s*C|bake\w*|fry\w*|mincing|opening|room temp\w*|thaw\w*)[^.;]{0,30}$/i.test(pre);
  const clauses = s.split(/(?<=[.;])\s+|\s*;\s*/);
  type Hit = { kind: number; temp: string; n: number; u: string; txt: string };
  const hits: Hit[] = [];
  let carry = "";  // "Hold 0–5 °C; use within 48 h": the temperature of the clause before
  for (const c of clauses) {
    if (/\b(reheat|refresh|re-?crisp|regenerat)/i.test(c) && !/\d\s*(h|days?)\b[^.]*°\s*C|°\s*C[^.]*\d\s*(h|days?)\b/i.test(c.replace(/reheat[^,;.]*/gi, ""))) continue;
    const temps = [...c.matchAll(TEMP)];
    const durs = [...c.matchAll(DUR)].filter((d) => !isDeadline(c.slice(0, d.index!)));
    const cold = temps.find((t) => { const v = val(t[0]); return Math.max(...v) <= 8 && Math.min(...v) >= -3; });
    if (!durs.length) { carry = cold ? cold[0] : ""; continue; }
    if (!temps.length && carry && !/room|ambient|frozen|freez/i.test(c)) temps.push(Object.assign([carry], { index: -1 }) as unknown as RegExpExecArray);
    carry = "";
    // pick the storage temperature of this clause: chilled first, then frozen, ignore hot ones
    let best: { t: string; kind: number; at: number } | null = null;
    for (const t of temps) {
      const v = val(t[0]); const hi = Math.max(...v), lo = Math.min(...v);
      const kind = hi <= 8 && lo >= -3 ? 0 : lo <= -15 ? 2 : hi >= 50 ? 9 : 1;
      if (kind === 9) continue;
      if (!best || kind < best.kind) best = { t: t[0], kind, at: t.index! };
    }
    const hot = /hot|≥\s*6\d\s*°|63\s*°/i.test(c) && (!best || best.kind > 1);
    if (hot) continue;
    let kind = best ? best.kind : /ambient|dry store|room temp|cool,? dry|airtight|cupboard/i.test(c) ? 1 : /frozen|freez/i.test(c) ? 2 : 1;
    if (!best && /frozen|freez/i.test(c)) kind = 2;
    // the duration nearest after the temperature, else the first in the clause
    const d = (best && durs.find((x) => x.index! > best!.at)) || durs[0];
    hits.push({ kind, temp: best ? best.t : "", n: parseFloat(d[1].replace(",", ".")), u: d[2], txt: d[0] });
  }
  hits.sort((a, b) => a.kind - b.kind);
  const h = hits[0];
  if (h) { r.temp = h.temp.replace(/\s+/g, " "); r.ms = ms(h.n, h.u); r.txt = h.txt; return r; }
  if (/same day|day of|serve (at once|immediately|fresh)|to order|do not store|best fresh|fresh|à la minute|hot hold|hold hot|≥\s*6\d\s*°/i.test(s)) { r.ms = 0; r.txt = "same day"; }
  const t = s.match(TEMP); if (t && Math.max(...val(t[0])) < 50) r.temp = t[0].replace(/\s+/g, " ");
  return r;
}

/** URL-safe base64 of UTF-8 text, for data packed into a link. */
export const b64u = (s: string) => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
export const unb64u = (s: string) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)));
/** This app's own address without the hash, for links that open a screen of it. */
export const appBase = () => location.href.replace(/[#?].*$/, "");
/** The number of the day where the cook is: what changes once a day must not change in the middle of an American evening. */
export const localDay = (d = new Date()) => Math.floor((d.getTime() - d.getTimezoneOffset() * 6e4) / 864e5);
/** "2027-03-28": the day `n` days from today, by the calendar (the day the clocks change has 23 or 25 hours). */
export function dayKeyIn(n = 0) { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; }
const TR: Record<string, string> = { "œ": "oe", "Œ": "Oe", "æ": "ae", "Æ": "Ae", "ø": "o", "Ø": "O", "ß": "ss", "đ": "d", "Đ": "D", "ł": "l", "Ł": "L", "þ": "th", "ð": "d", "ı": "i" };
/** A name as an address on toquebook.app: the same as slug() in tools/build_site.py. */
export const slug = (n: string) => n.replace(/[œŒæÆøØßđĐłŁþðı]/g, (c) => TR[c]).normalize("NFKD").replace(/[^\x00-\x7f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 70) || "recipe";
