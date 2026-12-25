// Which ink drawing (img/dish) stands beside a dish. The title decides first, then the course and the main ingredient
// of the card, then the words after the title: a chocolate crémeux gets a plated dessert, not a head of lettuce.
export interface ArtFacts { t: string; s: string; folder: string; tg: [course: number, main: number, cuisine: number]; semi?: boolean; meat: number; fish: number }
type Rule = [pic: string, re: RegExp];
const R = (pic: string, words: string): Rule => [pic, new RegExp("\\b(?:" + words + ")\\b", "i")];
const pick = (rules: Rule[], s: string) => { for (const [p, re] of rules) if (re.test(s)) return p; return ""; };

const DRINK = [
  R("coffee", "coffee|espresso|latte|cappuccino|macchiato|mocha|cortado|flat white|affogato|cocoa|hot chocolate|cold brew"), R("teapot", "teas?|chai|matcha|infusion|tisane|sencha|hojicha|genmaicha|karkade"),
  R("sake", "sake|umeshu|shochu"), R("beer", "(?<!ginger )(?:beer|ale)|shandy|michelada|radler|stout"), R("punch", "punch|sangria|mulled|gluhwein|glogg|wassail|bowle|borgona"), R("wine", "wine"),
  R("jug", "lemonades?|limonada|juice|smoothie|lassi|ayran|kompot|compote|agua|horchata|cooler|iced|cordial|shrub|squash|kvass|kombucha|water|refresco|frescas?"), R("celebrate", "champagne|prosecco|mimosa|bellini|kir royale"),
];
const ICE = R("ice", "ice creams?|gelato|sorbets?|sorbetto|semifreddo|granita|popsicles?|kulfi|sundae|frozen yog\\w+|dondurma|sherbet|parfait glace|kakigori|paletas?");
const SWEET = [
  ICE, R("cheese", "cheese (?:plate|board|course|trolley|selection|platter)"), R("toast", "pancakes?|crepes?|waffles?|blinis?|french toast"), R("tiered", "wedding cakes?|tiered"), R("cake", "(?<!rice )cakes?|gateaux?|tortes?|roulade|brownies?|baklava|strudel|doughnuts?|donuts?|buns?|krapfen|berliner"), R("eclair", "eclairs?|macarons?|profiteroles?|choux|religieuses?|paris[- ]brest|croquembouche|cream puffs?|saint[- ]honore"),
  R("mochi", "mochi|daifuku|dorayaki|dango|manju|wagashi|yokan"),
  R("choco", "bonbons?|pralines?|truffles?|tempered|chocolate (?:bar|bark|decor|curls?|slab|shards?|cigars?)|gianduja|rochers?"),
  R("platedsweet", "tarts?|tartes?|tartlets?|crostata|torta della nonna|galette|panna cotta|mousses?|cremeux|creme brulee|brulee|bavarois|pots? de creme|puddings?|souffles?|fondants?|coulant|lava|clafoutis|crumble|cobbler|trifle|posset|syllabub|flan|creme caramel|blancmange|poached|zabaglione|sabayon|pavlova|cheesecake|tiramisu|parfait|espuma|foam"),
  R("candy", "caramels?|toffees?|fudge|nougat|marshmallows?|gumm(?:y|ies)|pates? de fruits?|brittle|cand(?:y|ies|ied)|lokum|turkish delight|lollipops?|honeycomb|pulled sugar|isomalt|turron|halva|brigadeiros?"),
  R("dates", "dates?|maamoul"), R("croissant", "croissants?|danish"), R("jar", "jams?|marmalade|preserves?|curd"), R("sun", "fruit salad|watermelon|fruit platter|fresh fruits?|fruit skewers?"),
];
const BREAD = [
  R("croissant", "croissants?|pains? au (?:chocolat|raisins?)|danish|viennoiserie|kouign[- ]amann|cruffins?|cornett[io]"), R("baguette", "baguettes?|ficelles?|epi|bara brith baguette"), R("pretzel", "pretzels?|laugen\\w*|breze\\w*"),
  R("khachapuri", "khachapuri|adjaruli|pide"), R("pizza", "pizzas?|pinsa|pizzette"), R("empanada", "empanadas?|samosas?|pasties|pasty|borek|byurek|turnovers?|calzone|pirozhki|fatayer|sambousek"), ICE, R("eclair", "eclairs?|choux|profiteroles?|macarons?"),
  R("teastand", "scones?|madeleines?|financiers?|finger|shortbread|biscuits?|cookies?|sables?|biscotti|cantucci|muffins?|cupcakes?|petits? fours?"), R("cake", "cakes?|brownies?|stollen|panettone|babka|kugelhopf|gugelhupf|tortes?|sponge|tarts?|pie|donuts?|doughnuts?|berliner|krapfen"),
  R("seedloaf", "rye|roggen\\w*|wholemeal|whole ?wheat|whole ?grain|multi ?grain|multi ?seed|seeded|seeds?|pumpernickel|vollkorn\\w*|spelt|rugbrod|crispbread|crackers?"), R("boule", "sourdough|boule|miche|levain|pain de campagne|country loaf|starter|poolish|biga|tangzhong|preferment"),
  R("toast", "toasts?|brioche|crostini|croutons?|bruschetta"),
];
const SOUP = [R("noodle", "ramen|pho|laksa|noodles?|udon|soba|tom yum|mohinga"), R("hotpot", "hot ?pot|shabu[- ]shabu|sukiyaki|fondue chinoise|steamboat"), R("crawfish", "bouillabaisse|cioppino|gumbo|bisque|chowder"), R("bones", "consomme|bouillon|bone broth|fumet")];
const SAUCE = [
  R("quenelle", "espuma|foam|air"),   R("pickle", "pickled?|pickles|ferment\\w*|kimchi|sauerkraut|brine|escabeche|giardiniera|achar"), R("jar", "jams?|marmalade|preserves?|chutneys?|relish|ketchup|confit|compotes?|curd|mostarda|membrillo|lekvar|lutenitsa|ajvar|syrup|mustard"),
  R("hummus", "hummus|dips?|tzatziki|labneh|baba ghano\\w*|ganoush|muhammara|taramasalata|skordalia|mutabal|raita|borani\\w*"), R("chickpea", "guacamole|avocado"), R("chili", "chill?i|sambal|harissa|sriracha|gochujang|adjika|zhoug|schug|piri[- ]piri|hot sauce|nduja|aji|mole|diavola|arrabbiata"),
  R("herb", "pesto|herbs?|chimichurri|salsa verde|gremolata|persillade|chermoula|green sauce"), R("marinade", "marinades?|rubs?|teriyaki glaze|yakitori tare"), R("olive", "oil|vinaigrette|dressing|aioli|tapenade|mayonnaise|emulsion|vinegar"), R("cheese", "cheese|mornay|gorgonzola|fonduta"), R("choco", "chocolate|cocoa"),
];
const BASE = [
  R("bones", "stocks?|fonds?|broth|dashi|fumet|demi[- ]?glace|jus|consomme|bouillon|glace de viande"), ...SAUCE, R("puree", "purees?|mash|cream of"), R("boule", "doughs?|pastry|sourdough|starter|levain|batter"), R("bread", "bread|crumbs?|panko"),
  R("quenelle", "gels?|foam|espuma|spheres?|caviar|powder|crisps?|tuiles?|crumble|soil|sand|air"), R("board", "yield|breakdown|butchery|trim|fabrication"),
];
/** Dishes known by their name, on any course: the first line that fits wins. */
const DISH = [
  R("burger", "burgers?|sliders?|smash(?:ed)? patty"), R("taco", "tacos?|burritos?|quesadillas?|nachos?|enchiladas?|tostadas?|fajitas?|tamales?|chilaquiles|arepas?|pupusas?"),
  R("khachapuri", "khachapuri|adjaruli|pide"), R("pizza", "pizzas?|pizzette|pinsa|lahmacun|flammkuchen|tarte flambee|manakish|manaeesh"), R("empanada", "empanadas?|empanadillas?|samosas?|pasties|pasty|borek|byurek|burek|turnovers?|calzone|pirozhki|fatayer|sambousek|croquetas?|croquettes?|arancini|spring rolls?|pakoras?|bhajis?|fritters?"),
  R("steamer", "baos?|dim sum|siu mai|shu mai|shumai|har gow|steamed buns?|xiao ?long ?bao|char siu bao|cheung fun|gua bao|steamed(?!.*\\b(?:fish|salmon|trout|bass|cod|halibut|turbot|bream|snapper|sole)\\b)"), R("dumpling", "dumplings?|pierogi|pelmeni|gyoza|wontons?|manti|mantu|vareniki|khinkali|jiaozi|momos?|knodel|knedl\\w*|maultaschen|varenyky|kroppkakor|kopytka|tortellini|ravioli|agnolotti|cappelletti"),
  R("nigiri", "sushi|nigiri|maki|sashimi|temaki|uramaki|gunkan|onigiri|chirashi|tataki"), R("gravlax", "ceviche|tiraditos?|gravlax|gravad lax|crudo|carpaccio|tartare?|cured (?:salmon|trout|fish)|smoked (?:salmon|trout|eel)|poke|aguachile|kinilaw|kibbeh nayyeh"),
  R("oyster", "oysters?|scallops?|clams?|vongole|half shell"), R("sardines", "sardines?|sardinas?|anchov(?:y|ies)|boquerones|mackerel|sprats?|herrings?|matjes|smelt"),
  R("crawfish", "crawfish|crayfish|lobsters?|langoustines?|crabs?|mussels?|moules|prawns?|shrimps?|gambas|scampi|bouillabaisse|cioppino|seafood|cataplana|octopus|pulpo|squid|calamari|cuttlefish"),
  R("tahdig", "tahdig|tahchin|zereshk polo|kateh"), R("wok", "stir[- ]fr\\w+|pad thai|pad kra\\w*|chow mein|lo mein|chop suey|yakisoba|yaki udon|wok|kung pao|fried rice|nasi goreng|mie goreng|char kway teow|japchae"),
  R("rice", "risotto|risotti|pilafs?|pilau|paella|biryani|rice|pulao|jollof|congee|jambalaya|bibimbap|donburi|katsudon|gyudon|arroz|kedgeree|plov|nasi"), R("noodle", "noodles?|ramen|udon|soba|laksa|pho"),
  R("pasta", "pasta|tagliolini|taglierini|bucatini|trofie|orecchiette|pici|paccheri|ziti|farfalle|conchiglie|fusilli|cannelloni|spaghetti|spaghettoni|penne|tagliatelle|linguine|lasagn\\w+|gnocchi|orzo|macaroni|mac and cheese|mac & cheese|fettuccine|pappardelle|rigatoni|carbonara|bolognese|cavatelli|garganelli|spatzle|kasespatzle|pastitsio|fideua"),
  R("robata", "robata\\w*|yakitori|kushiyaki|kushi"), R("skewer", "skewers?|kebabs?|kababs?|souvlaki|satay|brochettes?|shish|shashlik|anticuchos?|suya|espetada|arrosticini|kabobs?"),
  R("cevapi", "cevap\\w*|kebapche\\w*|pljeskavica|gyros?|shawarma|doner|pita|banh mi|koft[ae]s?|kofte|keftedes?|merguez|kibbeh|kufte"),
  R("tagine", "tagines?|tajines?|couscous|mechoui|harira"), R("gyuvech", "gyuve\\w*|guvec\\w*|gjuvec|kavarma|kapama|clay ?pot|satarash|giouvetsi|stifado|chanakhi"), R("potjie", "potjie\\w*|bredie|feijoada|cholent"),
  R("handi", "curry|curries|masala|dal|daal|dhal|korma|vindaloo|tikka|paneer|rogan|makhani|rendang|jalfrezi|bhuna|saag|palak|chana|rajma|sambar|massaman|panang|nihari"),
  R("gyuvech", "(?:cabbage|vine leaf) rolls?|(?<!beyti |sardalya )sarm[ai]l?e?|(?<!midye )dolmas?|dolmades|stews?|goulash|gulyas|ragout|ragu|casseroles?|braised|carbonnade|bourguignon|osso ?buco|blanquette|fricassee|cocotte|navarin|chil(?:i|li) con carne|paprikash|stroganoff|pot[- ]au[- ]feu|hotpot"),
  R("smoker", "brisket|pulled (?:pork|beef|lamb|chicken|duck)|smoked (?:pork|beef|lamb|chicken|duck|ribs)|barbecue|bbq|burnt ends|spare ?ribs|ribs|pastrami"), R("pretzel", "sausages?|bratwurst|\\w*wurst|salsiccia|hot ?dogs?|chorizo|andouille|boerewors|kielbasa|frankfurters|weisswurst"),
  R("ham", "hams?|jamon|prosciutto|bresaola|salumi|coppa|capocollo|pancetta|guanciale|speck|charcuterie|lonza|salami|lomo|pastirma|sujuk"), R("terrine", "terrines?|pates?|rillettes|galantine|ballotine|wellington|en croute|meatloaf|pork pie|brawn|head cheese|aspic|foie gras|mousseline|parfait"),
  R("aubergine", "aubergines?|eggplants?|moussaka|imam bayildi|parmigiana|melanzane|caponata|karniyarik|zacusca"), R("porcini", "mushrooms?|porcini|chanterelles?|morels?|champignons?|funghi|king oyster|shiitake|maitake"),
  R("toast", "toasts?|toasties?|croque[- ]?\\w*|bruschetta|crostini|crostone|smorrebrod|tartines?|rarebit|grilled cheese|melts?|pancakes?|waffles?|crepes?|blinis?"),
  R("hummus", "hummus|dips?|tzatziki|labneh|baba ghano\\w*|ganoush|muhammara|taramasalata|fava|ful medames|skordalia"), R("burrata", "burrata|caprese|mozzarella"), R("fondue", "fondue"), R("raclette", "raclette"),
  R("chickpea", "falafel|chickpeas?|avocado|guacamole|beans?|lentils?|frijoles|fasol\\w*|tofu|tempeh?|edamame|cassoulet"), R("benedict", "benedict|eggs? (?:florentine|royale)"),
  R("chicken", "(?:fried|crispy|buttermilk|popcorn|southern|korean) chicken|chicken wings?|wings|nuggets?|karaage|katsu|schnitzel|tonkatsu|milanese|escalopes?|cordon bleu|kiev|tenders"),
  R("egg", "omelettes?|omelets?|tortilla espanola|shakshuka|menemen|frittata|scrambled|eggs?|huevos|oeufs|uova|quiche|chawanmushi|tamago\\w*"),
  R("picnic", "sandwich\\w*|club|panini|paninis|wraps?|bocadillos?|hoagie|po'? ?boy|reuben|muffuletta|subs?|(?<!(?:cabbage|leaf|veal|beef|pork|chicken) )rolls?|bagels?|piadina|focaccia|lunch box|grab"),
  R("canape", "canapes?|amuse|vol[- ]au[- ]vents?|tartlets?|cones?|blini canape"), R("tapas", "tapas|pintxos?|mezze|meze|olives?(?! oil)|patatas bravas"),
  R("puree", "purees?|mash(?:ed)?|polenta|iddsi|pureed|mamaliga|skirlie"), R("pickle", "pickled?|kimchi|sauerkraut|fermented"),
  R("grill", "grilled|chargrilled|char-?grill|a la plancha|asado|parrillada|bulgogi|galbi|barbacoa"), R("roast", "roast(?:ed)? (?:beef|lamb|pork|rack|leg|loin|sirloin|veal|venison|goose|saddle|suckling)|rack of|leg of|porchetta|prime rib|saddle|gigot|suckling|shoulder of|wellington"),
  R("cheese", "cheeses?|halloumi|feta|camembert|brie|saganaki|sirene|ricotta|gouda|cheddar|manchego|gratin|dauphinoise"), R("bowlfood", "granola|porridge|muesli|bircher|oats|oatmeal|quinoa|bulgur|freekeh|bowls?|buddha"),
];
const SALAD = DISH.filter(([p]) => /^(?:gravlax|burrata|aubergine|chickpea|noodle|crawfish|nigiri|porcini|pasta)$/.test(p));
const POULTRY = /\b(?:chicken|poulet|pollo|duck|canard|turkey|goose|quails?|poussin|guinea fowl|pheasants?|partridges?|capon|squab|pigeon|poultry|hen)\b/i;
const FISHY = /\b(?:fish|salmon|trout|bass|branzino|bream|dorado|cod|bacalao|halibut|turbot|sole|plaice|hake|tuna|snapper|monkfish|eel|carp|zander|pike|perch|haddock|pollock|swordfish|skate|sturgeon|arctic char|mullet|barramundi|unagi)\b/i;
const MEATY = /\b(?:beef|veal|pork|lamb|mutton|goat|venison|steaks?|sirloin|rib-?eye|entrecote|tenderloin|filet|tournedos|cutlets?|chops?|boar|hare|rabbit|elk|reindeer|kid|bacon|tongue|liver|oxtail|short rib|cheeks?|shank|loin)\b/i;
const ROAST = /\b(?:lamb|mutton|goat|venison|boar|elk|reindeer|loin|rack|shank|shoulder|leg|roast)\b/i;
// main ingredient of the card -> drawing: beef, pork, lamb, poultry, game, fish, seafood, eggs, cheese, vegetables, mushrooms, pasta and grains, legumes
const MAIN = ["meat", "meat", "roast", "pheasant", "roast", "fish", "crawfish", "egg", "cheese", "vegplate", "porcini", "bowlfood", "chickpea"];
const meatOf = (s: string) => (POULTRY.test(s) ? "pheasant" : FISHY.test(s) ? "fish" : MEATY.test(s) ? (ROAST.test(s) ? "roast" : "meat") : "");

export function dishArt(f: ArtFacts): string {
  if (f.semi) return "semi";
  const [course, main] = f.tg, { t, folder } = f;
  // after the name: the first words that are not a number of a menu say what the dish is, the rest are garnishes
  const said = f.s.split(" · ").find((x) => x && !/^\d/.test(x)) || "";
  // "fish cakes with tartare sauce" is fish cakes
  const head = t.split(/ (?:with|on|w\/) |, /)[0];
  const by = (rules: Rule[]) => pick(rules, head) || pick(rules, t) || pick(rules, said);
  // a roast bird filed under drinks is still a bird
  const drink = (course === 10 && !meatOf(head)) || /Drinks|Cocktail|Beverages/.test(folder);
  if (drink) return by(DRINK) || (/Punches/.test(folder) ? "punch" : /Hot Beverages/.test(folder) ? "jug" : "glass");
  if (course === 8 && pick(DISH, head) === "dumpling" && !/\b(?:sweet|dessert|fruit|berr\w+|plum|apricot|cherry|chocolate)\b/i.test(t + " " + f.s)) return "dumpling";
  if (course === 8 || /Dessert|Bonbons|P[âa]tisserie|Celebration|Sugar/.test(folder)) {
    const own = pick(SWEET, head) || pick(SWEET, t); if (own) return own;
    if (/Bonbons|Sugar/.test(folder)) return "choco";
    if (/Asian P/.test(folder)) return "mochi";
    if (/Plated Dessert/.test(folder)) return "platedsweet";
    if (/Celebration/.test(folder)) return "tiered";
    return pick(SWEET, said) || "cake";
  }
  if (course === 9) return by(BREAD) || "bread";
  if (course === 3) return by(SOUP) || "soup";
  if (course === 6 || /^(Sauces|Marinades)$/.test(folder)) return by(SAUCE) || (folder === "Marinades" ? "marinade" : "sauce");
  if (/Fermentation/.test(folder)) return "pickle";
  if (course === 7) return pick(BASE, head) || pick(BASE, t) || pick(DISH, t) || meatOf(t) || pick(BASE, said) || "semi";
  if (/Texture-Modified/.test(folder)) return "puree";
  if (/Butchery/.test(folder)) return "board";
  if (/Sushi/.test(folder)) return pick(DISH, t) || "nigiri";
  if (course === 2) return by(SALAD) || "leaf";
  const named = pick(DISH, head) || (course === 0 ? "" : meatOf(head)) || pick(DISH, t); if (named) return named;
  if (/Preserves/.test(folder)) return "jar";
  if (course === 0) return pick(BREAD, t) || pick(DISH, said) || (main >= 0 && main !== 9 ? MAIN[main] : /\b(?:potato(?:es)?|hash|vegetables?|veggie|plate|squeak)\b/i.test(t) ? "pan" : "teastand");
  if (course < 0) {
    // the cook's own cards carry no course: read it from the words
    if (/\b(?:soups?|chorba|shorba|borscht|minestrone|gazpacho|tarator|veloute|broth)\b/i.test(t)) return "soup";
    if (/\b(?:salads?|slaw|tabbouleh)\b/i.test(t)) return "leaf";
    const p = pick([...SWEET, ...BREAD, ...SAUCE, ...DRINK], t); if (p) return p;
    return f.fish >= f.meat && f.fish > 15 ? "fish" : f.meat > 15 ? "meat" : "pot";
  }
  // a foreign name: the English words after it say what it is; the main ingredient decides about meat and fish
  const lead = said.split(" with ")[0], known = pick(DISH, lead) || meatOf(lead) || pick(DISH, said) || meatOf(said); if (known) return known;
  return main >= 0 && main !== 9 ? MAIN[main] : meatOf(f.s) || (f.fish > 15 ? "fish" : f.meat > 15 ? "meat" : course === 5 ? "pan" : "vegplate");
}
