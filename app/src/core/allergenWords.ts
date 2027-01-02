// Allergens guessed from the names of ingredients (EU 14): for recipes a cook brings in, in English, Spanish, Russian and Bulgarian.
// The cook checks the guess before saving, so a doubtful word counts. Names are compared without accents and in small letters ("sesamo", "иогурт").
import { fold } from "./util";

/** What only sounds like an allergen, or is another one: taken out or replaced before the words are looked up. */
const NOT: [RegExp, string][] = [
  [/\b(soy|soya|almond|cashew|hazelnut|walnut|macadamia|pistachio|peanut|oat|coconut|rice|vegan|plant|plant-based|dairy-free) (?:milk|butter|creamer|cream|cheese|yogh?urt)\b(?!,? ?milk)/g, "$1"],
  [/\b(?:cocoa|cacao|shea|body) butter|butter ?(?:beans?|nut|cup|head|nuts)\w*|butterfl\w+|cream of (?:tartar|coconut)|coconut cream|creamed coconut/g, ""],
  [/\bvegan[ao]?s?\b\W*(?:parmesan|mayo\w*|cheese|feta|cream|butter)|(?:parmesano|mayonesa|mantequilla|queso|nata|parmesan|mayonnaise)\W* (?:vegan[ao]?|vegetal)\b/g, ""], [/\bwafer paper|\bginger (?:ale|beer)|\bcerveza de jengibre|\bmaltodextrin\w*|\bcustard powder|\bnatillas en polvo|\brye whisk\w+|\bwhisky de centeno|\b(?:apple )?cider vinegar|\bvinagre de sidra|\bchicken oysters?|\bpalm scallops?/g, ""],
  [/\bbean curd/g, "tofu"], [/\bsoy sauce, light|\b(?:salsa de )?soja clara/g, "soy sauce"], [/\bwhite (?:part|of) /g, ""], [/\begg ?plants?|\boyster mushrooms?|\boyster (?:leaf|leaves|plant)|\bfish mint|\bbread ?fruit|\bbeer ?root|\bcrab ?apples?/g, ""],
  [/\b(rice|corn|maize|masa|chickpea|gram|besan|potato|tapioca|coconut|buckwheat|chestnut|quinoa|sorghum|millet|teff|cassava|tigernut|almond|hazelnut|soy|soya|peanut|lupin|mochiko) (?:plain )?flour/g, "$1"],
  [/\b(?:corn|potato|rice) ?(?:starch|flour)|\bcornflour|\brice (?:noodles?|vermicelli|crackers?|cakes?|paper|sticks?)|\b(?:corn|blue corn|maize) tortillas?(?: chips?)?|\btortilla chips|\bglass noodles?|\bbuckwheat\b/g, ""],
  [/\bfloury\b/g, ""], [/\b\w+[- ]free\b/g, ""], // celery-free stock
  // Spanish
  [/\bpasta (?:\w+ )?de (?!trigo|huevo)|\bpan de (?:oro|plata)\b/g, ""], [/\b(?:harina de )?trigo sarraceno|\bfruta del pan|\bsetas de ostra|\bbrotes de soja|\bcodillo/g, ""],
  [/\bharinas? (?:\w+ )?de (maiz|arroz|garbanzos?|almendras?|avellanas?|coco|patata|tapioca|yuca|castanas?|soja|quinoa|mijo|altramuz)\b/g, "$1"],
  [/\b(?:leche|nata|mantequilla|crema|queso|yogur) de (coco|avena|soja|almendras?|arroz|cacahuetes?|anacardos?|avellanas?|castanas?|balsamico|cas+is|cacao|karite|tahini)\b/g, "$1"], [/\bcrema de (?:orujo|calabaza|verduras?)\b/g, ""],
  [/\b(?:leche|nata|mantequilla|queso|yogur) vegetal\b/g, ""], [/\bmanteca de cacao|\bnuez moscada|\bnueces (?:de la india|de ginkgo|moscadas?)|\bcalabaza cacahuete|\b(?:fideos?|galletas?|tortitas?) (?:\w+ )?de (?:arroz|azucar|colores)|\btortillas? de maiz|\bpan de azucar/g, ""],
  [/\bsin (?:gluten|lactosa|lacteos|huevo|apio|frutos secos)\b/g, ""],
  // Russian and Bulgarian
  [/(кокосов|рисов|растител|ореов)\S* (?:молоко|мляко|сливки|сметана)/g, ""], [/(миндал|бадем|соев|овсян|овес)\S* (?:молоко|мляко|сливки)/g, "$1"],
  [/(?:рисов|кукурузн|картофел|гречнев|нутов|оризов|царевичн|картофен)\S* (?:мука|брашно)|мускатн\S*|индиско орехче|без глютен\S*/g, ""],
];
const SAYS_NO_GLUTEN = /\bgluten[- ]free|\bgf\b|\bsin gluten|без глютен/;

const WORDS: [allergen: number, re: RegExp][] = [
  [1, /\b(?:flour|wheat|bread|buns?\b|rolls?\b|bagel|muffin|pizza|danish|granola|feuilletine|black pudding|(?:spring roll|wonton|gyoza) (?:wrapper|skin)|soy sauce|oyster sauce|hoisin|teriyaki|ponzu|gochujang|doubanjiang|doenjang|kecap|shaoxing|chinkiang|ditalini|paccheri|crepes?\b|pancakes?|pasta|spaghetti|macaroni|penne|rigatoni|fusilli|linguine|tagliatelle|fettuccine|pappardelle|lasagn|cannelloni|orzo|gnocchi|ravioli|tortellini|vermicelli|noodle|ramen|udon|soba|couscous|cous cous|bulgu?r|semolina|semola|freekeh|farro|barley|rye\b|oats?\b|oatmeal|spelt|brioche|baguette|ciabatta|focaccia|croissants?|naan|pita\b|pitta|flatbread|lavash|crumbs|croutons?|panko|pastry|filo|phyllo|kadaif|choux|profiterole|tortilla|wraps?\b|crackers?|biscuits?|cookies?|wafers?|rusks?|matzo|pretzel|sponge|lady ?fingers?|savoiardi|speculoos|digestives?\b|beer|ale\b|lager|stout|porter\b|malt(?:ed)?\b|seitan|roux|dumpling|gyoza|wonton)/],
  [2, /\b(?:prawn|shrimp|crab|lobster|langoustine|crayfish|scampi|krill|belacan|shrimp paste)/],
  [3, /\b(?:eggs?\b|yolk|mayonnaise|mayo\b|meringue|aioli|hollandaise|bearnaise|custard|sponge|lady ?fingers?|savoiardi|brioche|crepes?\b)/],
  [4, /\b(?:fish|salmon|tuna|cod\b|anchov|sardine|trout|mackerel|haddock|hake|sole\b|plaice|turbot|brill\b|monkfish|mullet|snapper|grouper|pollock|herring|kingfish|sprats?|whitebait|eel\b|swordfish|sea ?bass|bass\b|bream|halibut|barramundi|tilapia|catfish|carp\b|pike\b|perch|bonito|katsuobushi|dashi|caviar|roe\b|bottarga|surimi|skate\b|worcester|kimchi)/],
  [5, /\b(?:peanut|groundnut|satay)/], [6, /\b(?:soy|soya|soybeans?|tofu|miso|edamame|tempeh|tamari\b|natto|teriyaki|ponzu|hoisin|doubanjiang|doenjang|gochujang|kecap|chocolate|couverture)/],
  [7, /\b(?:milk|butter|cream|cheese|yogh?urt|parmesan|parmigiano|grana\b|pecorino|sirene\b|kashkaval|kefalotyri|kajmak|caciocavallo|stracciatella|pesto|brioche|crepes?\b|mozzarella|burrata|ricotta|mascarpone|feta|halloumi|paneer|gouda|cheddar|gruyere|emmental|comte|brie\b|camembert|gorgonzola|roquefort|stilton|manchego|provolone|fontina|raclette|labneh|ghee|creme|kefir|whey|curds?\b|skyr|quark|custard|bechamel|dulce de leche|white chocolate|milk chocolate)/],
  [8, /\b(?:almond|hazelnut|walnut|pecan|cashew|pistachio|macadamia|brazil nut|praline|marzipan|frangipane|amaretti|nougat|gianduja|nutella|mixed nuts)/],
  [9, /\b(?:celery|celeriac|stock|broth|bouillon|demi-?glace|jus\b|bisque)/], [10, /\b(?:mustard|mostarda|mayonnaise|mayo\b|curry powder)/], [11, /\b(?:sesame|tahini|halva|za'?atar|furikake|shichimi|hoisin)/],
  [12, /\b(?:wine|sherry|port\b|madeira|marsala|vermouth|shaoxing|champagne|prosecco|cava\b|dried apricot|balsamic|mostarda|cider\b)/], [13, /\blupin/],
  [14, /\b(?:mussel|clam|oyster|scallop|squid|calamari|octopus|cuttlefish|snail|whelk|cockle|abalone|winkle|escargot)/],
  // Spanish
  [1, /\b(?:harinas?|trigo|pan(?:es)?|panecillos?|panko|espaguetis?|macarrones|tallarines|noquis|cruasan(?:es)?|chapatas?|tortitas|salsa de (?:soja|ostras)|obleas|morcilla inglesa|canelones|fideos?|lasana|cuscus|cebada|centeno|avena|espelta|hojaldre|masa (?:quebrada|filo|kadaif|brisa)|galletas?|bizcochos?|barquillos?|picatostes|cerveza|malta)\b/],
  [2, /\b(?:gambas?|gambones|langostinos?|quisquillas?|cangrejos?|centollos?|buey(?:es)? de mar|bogavantes?|cigalas?|langostas?|camaron(?:es)?|carabineros?)\b/],
  [3, /\b(?:huevos?|yemas?|claras?|mayonesa|merengues?|merenguitos?|alioli|natillas|crema pastelera)\b/],
  [4, /\b(?:pescados?|salmon|atun|bacalao|anchoas?|boquerones|sardinas?|sardinitas|trucha|caballa|jurel|merluza|pescadilla|lubina|dorada|rape|rodaballo|lenguado|fletan|eglefino|salmonetes?|pargo|mero|bonito|reo|anguila|fumet|huevas|carpa|arenques?|pez (?:espada|limon))\b/],
  [5, /\b(?:cacahuetes?|mani)\b/], [6, /\b(?:soja|cobertura (?:negra|blanca|con leche))\b/],
  [7, /\b(?:leche|mantequilla|nata|quesos?|yogur(?:es)?|parmesano|requeson|cuajada|chocolate (?:blanco|con leche)|suero|helados?|natillas|crema (?:agria|fresca|pastelera|diplomatica|inglesa|de leche|irlandesa|batida|para montar))\b/],
  [8, /\b(?:almendras?|peladillas|avellanas?|nueces|nuez|anacardos?|pistachos?|pacanas?|mazapan|turron|praline)\b/],
  [9, /\b(?:apio|apionabo|caldos?|fondos?|fumet|jugo de (?:ternera|cordero|caza|carne|asado))\b/], [10, /\b(?:mostaza|mayonesa|curr[iy] (?:\w+ )?en polvo)\b/], [11, /\b(?:sesamo|ajonjoli)\b/], [12, /\b(?:vinos?|jerez|oporto|vermut|cava|sidra|champan|balsamico|orejones)\b/], [13, /\b(?:altramuz|altramuces)\b/],
  [14, /\b(?:mejillon(?:es)?|almejas?|ostras?|vieiras?|zamburinas?|calamar(?:es)?|pulpo|sepia|chipiron(?:es)?|berberechos?|navajas|caracoles)\b/],
  // Russian and Bulgarian, after fold(): й is и, ё is е
  [1, /(?<!\p{L})(?:мука|брашно|пшени|хлеб|хляб|батон|багет|лаваш|питка|манка|манна|грис|макарон|спагет|лапша|юфка|ячмен|ечемик|рожь|ржан|ръж|овсян|овес|булгур|кускус|пиво|бира(?!\p{L})|сухар|галет|печенье|бисквит|тесто)/u],
  [2, /(?<!\p{L})(?:креветк|скарид|краб|раци(?!\p{L})|омар|лангуст)/u], [3, /(?<!\p{L})(?:яиц|желт(?:ок|к)|жълтъ|белтъ|маионез)/u],
  [4, /(?<!\p{L})(?:рыб|риба|лосос|семг|сьомг|тунец|тунц|треск|анчоус|аншоа|сардин|форел|пъстърв|скумбри|лаврак|дорад|ципур|хек|палтус|судак|икра)/u], [5, /(?<!\p{L})(?:арахис|фъстъ)/u], [6, /(?<!\p{L})(?:соя|соев|тофу|мисо)/u],
  [7, /(?<!\p{L})(?:молок|мляко|сливк|сливочн|краве масло|масло сливочн|сметан|сыр(?!о)|сирене|кашкавал|иогурт|кисело|кефир|творог|извара|пармезан|моцарел|маскарпоне)/u],
  [8, /(?<!\p{L})(?:миндал|бадем|фундук|лешни|орех|кешью|кашу|фисташ|шамфъстък|марципан)/u], [9, /(?<!\p{L})(?:сельдере|целина)/u], [10, /(?<!\p{L})горчиц/u], [11, /(?<!\p{L})(?:кунжут|сусам|тахин)/u],
  [12, /(?<!\p{L})(?:вино(?!град)|херес|портвеин|кураг)/u], [14, /(?<!\p{L})(?:мидии|мидия|устриц|стриди|кальмар|калмар|осьминог|октопод|гребешк)/u],
];

export function guessAlgs(names: string[]): number[] {
  const s = new Set<number>();
  for (const raw of names) {
    let n = fold(raw); const free = SAYS_NO_GLUTEN.test(n);
    for (const [re, to] of NOT) n = n.replace(re, to);
    for (const [a, re] of WORDS) if (!(a === 1 && free) && re.test(n)) s.add(a);
  }
  return [...s].sort((a, b) => a - b);
}
