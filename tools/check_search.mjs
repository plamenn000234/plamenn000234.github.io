// The site's search answers the way people type: node tools/check_search.mjs <built site folder>. Runs in CI after the site build.
import fs from "fs";
const dir = process.argv[2] || "site", src = fs.readFileSync(new URL("./pass/find.js", import.meta.url), "utf8");
const boxes = {};
function box(lang) {
  if (boxes[lang]) return boxes[lang];
  globalThis.window = {}; globalThis.document = { documentElement: { lang } }; (0, eval)(src);
  const F = window.tqFind, [idx, xs] = F.load(JSON.parse(fs.readFileSync(`${dir}/${lang === "es" ? "q-es.json" : "q.json"}`, "utf8")));
  return (boxes[lang] = (q) => F(q, idx, xs, 6, 30));
}
// [language, typed, a name or address that must be among the first six pages or the first five cards]
const ASK = [
  ["en", "lasagna", /lasagne/i], ["en", "ground beef", /minced? /i], ["en", "eggplant", /aubergine/i], ["en", "zuchini", /courgette/i], ["en", "shrimp", /prawn|shrimp/i],
  ["en", "tiramusu", /tiramis/i], ["en", "spagetti carbonara", /carbonara/i], ["en", "air fryer chicken", /chicken/i], ["en", "ham", /^ham\b/i],
  ["en", "convert cups to grams", /unit-converter/], ["en", "salmon temperature", /doneness/], ["en", "how long does chicken keep", /how-long-it-keeps/], ["en", "how much rice per person", /rice-per-person/],
  ["en", "menu for 100 people", /-100-guests/], ["en", "christmas", /holidays\/christmas/], ["en", "allergen", /allergen-matrix/], ["en", "calculator", /tools\//],
  ["en", "privacy", /privacy/], ["en", "contact", /about|services/], ["en", "mealime", /mealime/], ["en", "how much meat per person", /per-person/], ["en", "danger zone", /cooling/], ["es", "hongos", /seta|champi/i], ["es", "pollo al horno", /pollo/i],
  ["es", "camarones", /camaron|gamba/i], ["es", "navidad", /holidays\/christmas/], ["es", "cuanto dura el pollo", /cuanto-dura/], ["es", "convertir tazas a gramos", /conversor/],
  ["de", "Hähnchen", /chicken/i], ["de", "Tomatensuppe", /tomato/i], ["de", "Rechner", /werkzeuge/], ["de", "Kerntemperatur", /kerntemperatur/], ["de", "Weihnachten", /christmas/i],
  ["en", "what to cook tonight", /^\/meal-prep\/$/], ["en", "shopping list", /^\/meal-prep\/$/], ["en", "budget meals", /cheaper/i], ["es", "cenas baratas", /barato/i], ["es", "nata", /nata/i], ["en", "download app", /^\/app\/$/], ["en", "oven temperature conversion", /unit-converter/], ["en", "macarons", /macaron/i],
  ["es", "lista de la compra", /^\/es\/meal-prep\/$/], ["es", "cuanto arroz por persona", /rice-per-person/], ["es", "que cocinar hoy", /^\/es\/meal-prep\/$/], ["de", "Einkaufsliste", /^\/meal-prep\/$/], ["de", "Reis pro Person", /rice-per-person/],
];
// a word that is the beginning of another one: [typed, what must not come]
const NOT = [["easter", /eastern/i], ["app", /apple/i], ["macarons", /macaroni/i], ["chicken soup", /italian sunday|how long/i], ["rice", /pric/i], ["oats", /goat/i]];
let bad = 0;
// every address the index gives has its page (find.js builds most of them from the name)
for (const f of ["q.json", "q-es.json"]) {
  const j = JSON.parse(fs.readFileSync(`${dir}/${f}`, "utf8")); globalThis.window = {}; globalThis.document = { documentElement: { lang: "en" } }; (0, eval)(src); window.tqFind.table(j);
  const lost = j.r.filter((x) => !fs.existsSync(`${dir}${j.p}${x[2]}/index.html`));
  if (lost.length) { bad++; console.log(`FAIL ${f}: ${lost.length} addresses without a page, ${lost.slice(0, 3).map((x) => x[2])}`); }
}
for (const [lang, q, want] of ASK) {
  const z = box(lang)(q), got = [...z.ex, ...z.hit.slice(0, 5)];
  if (!got.some((x) => want.test(x[0]) || want.test(x[2]))) { bad++; console.log(`FAIL ${lang} "${q}": wanted ${want}, got ${got.map((x) => x[0]).join(" | ") || "nothing"}`); }
}
for (const [q, no] of NOT) { const z = box("en")(q), x = [...z.ex, ...z.hit].find((x) => no.test(x[0])); if (x) { bad++; console.log(`FAIL "${q}" finds ${x[0]}`); } }
if (box("en")("xyzzy qwrtp").tot) { bad++; console.log("FAIL a nonsense query finds something"); }
console.log(bad ? `${bad} searches failed` : `search: ${ASK.length + NOT.length + 1} queries answer`); process.exit(bad ? 1 : 0);
