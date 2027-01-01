// How much of a product one step takes: "half of the garlic" now and "the rest of the garlic" later are two weights, and the
// chicken of step 4 is the chicken that was cut in step 1, not another 600 g. Read from the English text of the steps. Pure.
/** `f` = the share of the whole, null = the text does not say how much; `from` = the step it was weighed in already, -1 = it is weighed here. */
export interface Part { f: number | null; from: number }
type Share = number | "rest" | "some" | null;
const FR: [RegExp, Share][] = [
  [/^(three quarters|¾|3\/4)$/, 0.75], [/^(two thirds|⅔|2\/3)$/, 2 / 3], [/^(half|½|1\/2)$/, 0.5], [/^(a third|⅓|1\/3)$/, 1 / 3], [/^(a quarter|¼|1\/4)$/, 0.25],
  [/^(rest|last|remaining|remainder|other half)$/, "rest"], [/^(some|most|little|few|pinch|bit|splash|spoonful|handful|knob|part)$/, "some"]];
const KIND: [RegExp, string][] = [[/\b(parmesan|cheddar|gruyere|mozzarella|feta|pecorino|emmental|halloumi|gouda|manchego|red leicester)\b/i, "cheese"], [/\b(cod|hake|haddock|salmon|trout|sea bass|pollock|mackerel|tuna)\b/i, "fish"]];
const stem = (w: string) => (w.length < 4 ? w : w.replace(/ves$/, "f").replace(/ies$/, "y").replace(/(?<=o|sh|ch|ss|x)es$/, "").replace(/(?<!s|u)s$/, ""));
const STOP = /^(in|into|with|on|onto|over|to|for|until|then|from|at|by|it|them|when|while|so|is|are|has|have|under|through|[.;:()])$/;
const VAGUE = new Set("fresh ground whole chopped sliced diced peeled dried plain large small medium white black green red yellow brown light dark extra virgin boneless skinless unsalted salted smoked sweet hot cold full fat free low powder flakes seeds leaves fillet fillets can tinned cooked raw frozen".split(" ").map((w) => w));
/** Words and stops of a text; "two thirds" and "a quarter" are one word ("Quarter the mushrooms" is not a share). */
const cut = (s: string) => s.toLowerCase().replace(/[{}]/g, "").replace(/\bfor (children|a mild)[^.]*/g, "").replace(/\b(three|two)[ -](quarters|thirds)\b/g, "$1_$2").replace(/\b(?:a|one) (quarter|third)\b/g, "a_$1").replace(/\bother half\b/g, "other_half").match(/\d+\/\d+|[\p{L}\p{N}_½¼¾⅓⅔]+|[.,;:()]/gu) || [];
/** One step is read for each of its products: its words are kept while the same card is on. */
const seen = new Map<string, [string[], string[]]>();
const read = (text: string) => { let r = seen.get(text); if (!r) { if (seen.size > 60) seen.clear(); const t = cut(text); seen.set(text, (r = [t, t.map(stem)])); } return r; };
const fr = (w: string): Share => { const x = w.replace(/_/g, " "); for (const [re, v] of FR) if (re.test(x)) return v; return null; };
/** The share said in front of the word at `j`; `list` = a comma or "and" stands between, so the share may belong to another product. */
function before(t: string[], j: number, loose: boolean): { s: Share; list: boolean } {
  let list = false;
  for (let k = j - 1; k >= 0 && k > j - 14; k--) {
    const w = t[k], s = fr(w);
    // a tech card: "half a boiled egg" is for one plate, "half-cook the rice" is no share; only "half the", "2/3 of the" are
    if (s !== null) return { s: loose || typeof s !== "number" || t[k + 1] === "of" || t[k + 1] === "the" ? s : null, list };
    if (w === "," || w === "and") { list = true; continue; }
    if (/^(the|its|their|your)$/.test(w)) { const p = t[k - 1] === "of" ? k - 2 : k - 1, q = p >= 0 ? fr(t[p]) : null; return { s: q, list }; }
    if (STOP.test(w) || (w !== "of" && /^\d/.test(w))) return { s: null, list };
  }
  return { s: null, list };
}
/** What a step says of a product: a share, "the rest", "some", or null when it names it without a share. `named` = it is named at all. */
export function shareOf(text: string, name: string, loose = true): { s: Share; list: boolean; /** first it is named without a share */ plain: boolean; named: boolean; both: boolean } {
  const [t, T] = read(text), base = name.toLowerCase().split(/[,(]| or /)[0].split(/[^\p{L}\p{N}]+/u).filter(Boolean), good = base.filter((w) => w.length > 2 && !VAGUE.has(w)).map(stem), all = base.map(stem);
  const run = T.flatMap((_, j) => (all.length > 1 && all.every((w, k) => T[j + k] === w) ? [j] : []));
  let at = run.length ? run : [good[good.length - 1], good[0], all[all.length - 1]].map((w) => T.flatMap((x, j) => (x === w ? [j] : []))).map((a, n) => (n === 1 ? a.filter((j) => !T[j + 1] || all.includes(T[j + 1]) || /^(,|and|or)$/.test(T[j + 1]) || STOP.test(T[j + 1])) : a)).find((a) => a.length) || []; // "the peanut sauce" is not the peanut butter
  for (const [re, w] of KIND) if (!at.length && re.test(name)) at = T.flatMap((x, j) => (x === w ? [j] : []));
  const got = at.map((j) => before(t, j, loose)), said = got.filter((x) => x.s !== null);
  // "Scatter half the cheese over the pasta and the rest on top": all of it goes in here
  const tail = /\b(the rest|the other half|the remainder)\b(?! of\b)/i.test(text), nums = said.filter((x) => typeof x.s === "number"), both = (tail && nums.length > 0) || (nums.length > 0 && said.some((x) => x.s === "rest"));
  const one = said.find((x) => x.s === "some" && (said.length === got.length)) || (nums.length > 1 ? { s: nums.reduce((a, x) => a + (x.s as number), 0), list: nums.some((x) => x.list) } : said.find((x) => x.s !== "some"));
  return { s: one?.s ?? null, list: !!one?.list, plain: got.length > 0 && got[0].s === null, named: at.length > 0, both };
}
/** `lists` = "half the garlic and ginger" is half of both (the home dishes are written so; in the tech cards only the first is sure).
 *  For one product and the steps that use it, in their order: what each step takes. */
export function partsOf(name: string, steps: { at: number; text: string }[], lists = true): Part[] {
  const S = steps.map((x) => shareOf(x.text, name, lists)), many = steps.length > 1;
  // a share read through a list counts only for a product the steps really divide
  const share = (k: number): Share => ((S[k].list || S[k].plain) && !many) || (S[k].list && !lists && S[k].s !== "rest") ? null : S[k].s, out: Part[] = [];
  let left = 1, sure = true, cutUp = -1, last = -1;
  for (let k = 0; k < steps.length; k++) {
    let s = share(k); const later = S.slice(k + 1).some((x) => x.s !== null), put = (f: number | null, from = -1) => { out.push({ f, from }); if (from < 0) last = steps[k].at; };
    if (S[k].both) s = left < 1 && left > 0.02 ? "rest" : later ? "some" : 1;
    if (sure && left < 0.02 && !S[k].named) { put(null, last); continue; }
    if (!S[k].named && many && /\b(half|rest|thirds?|a quarter|three quarters|some|most|remaining)\b|[½¼¾⅓⅔]/i.test(steps[k].text)) s = "some";
    if (s === "some" && sure && left < 0.02 && cutUp < 0) { put(null, last); continue; }
    if (s === "some") { sure = false; put(null); continue; }
    if (!sure) { put(null); continue; }
    if (s === null) {
      if (left < 0.02) { put(null, last); continue; }
      if (left < 1) { if (k === steps.length - 1 && S[k].named) put(left); else { sure = false; put(null); } continue; } // the last step that names it takes what is left
      // named whole and divided only later: it is washed, grated or chopped here
      put(1); left = 0; cutUp = later ? steps[k].at : -1; continue;
    }
    if (left < 0.02) { if (cutUp < 0) { put(null, last); continue; } left = 1; cutUp = -1; }
    if (s === "rest") { put(left); left = 0; continue; }
    if (s > left + 0.02) { sure = false; put(null); continue; }
    put(s); left = Math.max(0, left - s);
  }
  return out;
}
