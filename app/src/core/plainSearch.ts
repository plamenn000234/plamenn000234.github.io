// How people at home type a search. The library is named in English and in kitchen words, so "pollo al horno" and "easy air fryer chicken" found nothing.
import { fold } from "./util";

/** Spanish food words and the word on the cards; longer names stand before their parts. A Spanish word that is also an English one (pan, once) is left out. */
const ES: [string, string][] = ([
  "tortilla de patatas:spanish omelette,tortilla espanola:spanish omelette,carne picada:mince,tarta de queso:cheesecake,arroz con leche:rice pudding,patatas fritas:fries,pan de ajo:garlic bread,pan de platano:banana bread,pure de patatas:mashed potato,pechuga de pollo:chicken breast,muslos? de pollo:chicken thigh,alitas de pollo:chicken wings,judias verdes:green bean,frutos secos:nut,frutos rojos:berries,leche de coco:coconut milk,sin gluten:gluten free,al horno:roast,a la plancha:grilled,a la parrilla:grilled,al vapor:steamed",
  "pollo:chicken,pavo:turkey,ternera:beef,vaca:beef,cerdo:pork,cordero:lamb,conejo:rabbit,pato:duck,salchichas?:sausage,albondigas?:meatball,hamburguesas?:burger,filetes?:steak,chuletas?:chop,costillas?:rib,higado:liver,jamon:ham,tocino:bacon,carne:meat",
  "pescados?:fish,atun:tuna,bacalao:cod,merluza:hake,lubina:sea bass,dorada:sea bream,trucha:trout,sardinas?:sardine,anchoas?:anchovy,gambas?:prawn,langostinos?:prawn,camaron(?:es)?:prawn,mejillon(?:es)?:mussel,almejas?:clam,calamar(?:es)?:squid,pulpo:octopus,mariscos?:seafood",
  "huevos?:egg,queso:cheese,leche:milk,mantequilla:butter,nata:cream,yogur:yoghurt,requeson:ricotta",
  "arroz:rice,macarrones:macaroni,espaguetis?:spaghetti,fideos:noodle,lasana:lasagne,avena:oat,harina:flour,garbanzos?:chickpea,lentejas?:lentil,alubias?:bean,judias?:bean,frijoles?:bean,guisantes?:pea,maiz:corn",
  "patatas?:potato,papas?:potato,boniatos?:sweet potato,batatas?:sweet potato,cebollas?:onion,ajos?:garlic,tomates?:tomato,zanahorias?:carrot,calabacin(?:es)?:courgette,berenjenas?:aubergine,pimientos?:pepper,pepinos?:cucumber,lechuga:lettuce,espinacas?:spinach,brocoli:broccoli,coliflor:cauliflower,repollo:cabbage,calabaza:pumpkin,setas?:mushroom,champinon(?:es)?:mushroom,puerros?:leek,remolacha:beetroot,esparragos?:asparagus,alcachofas?:artichoke,aguacates?:avocado,verduras?:vegetable,hortalizas:vegetable",
  "manzanas?:apple,platanos?:banana,naranjas?:orange,limon(?:es)?:lemon,limas?:lime,fresas?:strawberry,arandanos?:blueberry,frambuesas?:raspberry,peras?:pear,melocoton(?:es)?:peach,pina:pineapple,uvas?:grape,fruta:fruit,almendras?:almond,nuez:walnut,nueces:walnut,avellanas?:hazelnut,cacahuetes?:peanut",
  "sopas?:soup,ensaladas?:salad,platos? de cuchara:stew,guisos?:stew,guisad[oa]s?:stew,estofados?:stew,cremas?:cream,caldos?:stock,salsas?:sauce,bocadillos?:sandwich,empanadas?:empanada,croquetas?:croquette,pasteles:cake,pastel:pie,tartas?:tart,bizcochos?:cake,galletas?:biscuit,magdalenas?:muffin,helados?:ice cream,flan:flan,postres?:dessert,natillas:custard,tortitas:pancake,panqueques:pancake,batidos?:smoothie,zumos?:juice,desayunos?:breakfast,meriendas?:snack,aperitivos?:canape",
  "picante:spicy,asad[oa]s?:roast,frit[oa]s?:fried,rellen[oa]s?:stuffed,ahumad[oa]s?:smoked,vegan[oa]s?:vegan,vegetarian[oa]s?:vegetarian,vinagre:vinegar,aceite:oil,azucar:sugar,miel:honey,sal:salt,pimenton:paprika,comino:cumin,canela:cinnamon,perejil:parsley,cilantro:coriander,albahaca:basil,aceitunas?:olive",
].join(",")).split(",").map((x) => { const i = x.lastIndexOf(":"); return [x.slice(0, i), x.slice(i + 1)] as [string, string]; });
/** The Spanish names one by one, "pan" too: here the app is in Spanish. */
const ES_NAMES = [...ES, ["pan", "bread"] as [string, string]].map(([a, b]) => [a.replace(/\(\?:es\)\?/g, "").replace(/\[oa\]/g, "o").replace(/s\?/g, ""), b, new RegExp(`^${a}$`)] as const);
/** What a Spanish product is called on the cards, from its first three letters: "poll" is chicken. */
export function esStart(t: string): string {
  if (t.length < 3) return "";
  const whole = ES_NAMES.find((x) => x[2].test(t)) || ES_NAMES.find((x) => x[0].startsWith(t)); if (whole) return whole[1];
  const en = esToEn(t); return en === t ? "" : en;
}
const ACC = ["atún", "limón", "champiñón", "brócoli", "piña", "plátano", "maíz", "calabacín", "jamón", "melocotón", "hígado", "mejillón", "camarón", "espárrago", "arándano", "azúcar"];
/** The Spanish name of a product word for its chip, or the word itself. */
export function enToEs(en: string): string {
  const n = ES_NAMES.find((x) => x[1] === en)?.[0]; return n ? ACC.find((a) => fold(a) === n) || n : en;
}
const ES_RE = ES.map(([a, b]) => [new RegExp(`(^| )${a}(?= |$)`, "g"), "$1" + b] as const);
/** The folded query in English, or the same text when no word of it is Spanish. */
export function esToEn(q: string): string {
  let t = q; for (const [re, b] of ES_RE) t = t.replace(re, b);
  return t === q ? q : t.replace(/(^| )(de|del|con|la|el|los|las|al?|y|en)(?= |$)/g, "$1").replace(/ +/g, " ").trim();
}

/** Words about the evening, the pot or the wallet: no card has them. */
const DINNER = "batch ?cook(?:ing)?|dinners?|lunch(?:es)?|almuerzos?|suppers?|weeknight|tonight|meal ?prep|meals?|cenas?|comidas?";
const POTS = "air ?fryer|slow ?cooker|crock ?pot|instant ?pot|pressure cooker|sheet ?pan|traybake|one ?pot|one ?pan|dutch oven|freidora( de aire)?|olla (lenta|rapida|express|a presion)";
const STYLE = new RegExp(`(^| )(${DINNER}|${POTS}|oven|skillet|stovetop|microwave|easy|easiest|quick|quickest|fast|simple|healthy|cheap|budget|best|perfect|homemade|leftovers?|recipes?|something|anything|lunch(es)?|ideas?|how to (make|cook)|for (two|one|kids|a crowd|the week|beginners)|kids|family|\\d+ ?min(ute|uto)?s?|with|and|the|a|of|in|for|al horno|a la plancha|horno|sarten|microondas|facil(es)?|rapid[oa]s?|san[oa]s?|saludables?|barat[oa]s?|economic[oa]s?|caser[oa]s?|sobras|recetas?|algo|almuerzos?|para (dos|uno|ninos|la semana)|esta noche|de|del|con|la|el|los|las|y|en)(?= |$)`, "g");
/** What is left of a query without those words: "air fryer chicken" is "chicken", "easy dinner" is "" (any dinner). Null when there is nothing to leave out. */
export function relax(q: string): string | null {
  const a = fold(q).replace(/[^\p{L}\p{N}%]+/gu, " ").trim(), b = a.replace(STYLE, "$1").replace(/ +/g, " ").trim();
  return b === a ? null : b;
}
/** Only words like "dinner" or "meal prep": the person wants ideas, not a card with this word in its name. */
export const wantsIdeas = (q: string) => relax(q) === "" && new RegExp(`(^| )(${DINNER})(?= |$)`).test(fold(q).replace(/[^\p{L}\p{N}]+/gu, " ").trim());
/** "sheet pan chicken" matches a ramen with a pan in its name, so a query with the pot in it is searched without the pot from the start. */
export const potWords = (q: string) => new RegExp(`(^| )(${POTS})(?= |$)`).test(fold(q).replace(/[^\p{L}\p{N}]+/gu, " ").trim());

const PAX = "pax|ppl|pers|people|persons?|guests?|covers|portions?|servings?|personas?|comensales|invitados|raciones|cubiertos";
const PAX_RE = [new RegExp(`(^| )(?:for |para )?(\\d{1,4}) ?(?:${PAX})(?= |$)`, "i"), /(^| )(?:for|para) (\d{1,4})$/i];
/** "beef stew for 80 guests": the words without the number, and 80 (0 when no number of guests is named). */
export function guests(q: string): { q: string; n: number } {
  for (const re of PAX_RE) { const m = re.exec(q), n = m ? Number(m[2]) : 0; if (m && n >= 1 && n <= 5000) return { q: q.replace(re, "$1").replace(/\s+/g, " ").trim(), n }; }
  return { q, n: 0 };
}
/** The time a search asks for: "20 minute dinner" is 20, "quick pasta" and "cena rápida" up to 35, 0 = it says nothing about time. */
export function maxMin(q: string): number {
  const t = fold(q), m = /(?:^| )(\d{1,3}) ?-?min(?:ute|uto)?s?(?= |$)/.exec(t); if (m) return Number(m[1]);
  return /(^| )(quick|quickest|quickly|fast|rapid[oa]s?)(?= |$)/.test(t) ? 35 : 0;
}
/** What the list says when it could not keep every word: a search for minutes, or words no card has. */
export const looseNote = (q: string) => (maxMin(q) ? "The tech cards give no total time. This is what we have for" : "No recipe has all of these words. This is what we have for");
