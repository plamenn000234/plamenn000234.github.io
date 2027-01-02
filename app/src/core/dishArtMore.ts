// A second look at the drawings that many cards share: the same kind of dish, told apart by its own words, so that a list of sixty stews does not show
// sixty times one pot. Also puts right what the first look misses ("Steak & Ale Pie" is a pie, "Roast Cod" is not a joint of meat).
// first look: [drawing, words in the name or in the line after it]; the first line that fits wins.
type Look = [pic: string, words: string, nameOnly?: 1];
const MEATLESS = "celeriac|portobello|mushroom|lion'?s mane|breadfruit|tofu|cauliflower|seitan|plant|aubergine|cabbage";
const LOOKS: Record<string, Look[]> = {
  fishfillet: [["papillote", "papillote|parchment|cartoccio|in foil"], ["fishsteak", "swordfish|tuna steaks?|grilled|braaied|charcoal|griye|on the coals|steaks?|collar|blackened"], ["steamedfish", "steamed(?! (?:veg|potato|rice|new))|ginger|poached|bugulama|pak choi|miso|soy|nage"],
    ["fishsauce", "beurre|sauce|saffron|champagne|cream|butter|vermouth|velouted?|caviar|roe|hollandaise|veloute|cider|morels"]],
  wholefish: [["papillote", "papillote|parchment|cartoccio|in foil|patarashca"], ["steamedfish", "steamed|qing zheng"], ["fishsteak", "mahi-mahi"], ["fishfillet", "fillet"], ["grilledfish", "grill\\w*|schara|skara|barbecue\\w*|brasa|zarandeado|talla|josper|robata|khorovats|stick|bakar"]],
  pasta: [["ravioli", "ravioli|filled pasta"], ["pennebake", "baked (?:pasta|penne)|al forno|ncasciata"], ["pestopasta", "pesto|spinach|peas|broccoli|verdes|trofie|courgette|herb salad|pasta salad"], ["spaghettiplain", "carbonara|cacio|gricia|aglio|aglione|limone|lemon|burro|butter|bottarga|tartufo|tajarin|alfredo|zozzona|anchovy|crab|granchio"],
    ["tagliatelle", "ragu|ragout|bolognese|tagliatelle|pappardelle|fettuccine|boar|oxtail|beef|veal|lamb|genovese|norcina|porcini|sausage|boiled meat|nduja"]],
  beefstew: [["lambstew", "lamb|irish|mutton|barley|cabbage|celery|leeks?|lonac|lapskaus|hotpot|peas?|pot-au-feu"], ["casserole", "red wine|wine|bourguignon|venison|boar|ale|stout|mushrooms?|pearl onions|civet|casserole|pot"]],
  potroast: [["rouladen", "rouladen|involtini|rolled"], ["meatpuree", "cheeks?|short ribs?|joues|carrillad\\w*|carrilleras|shin|feather blade|brisket|paleron"], ["porkloin", "pork loin|veal loin"], ["casserole", "wine|barolo|stew|kokkinisto"]],
  roast: [["yorkshire", "mini yorkshire"], ["fishfillet", "cod|coley|hake"], ["salmon", "salmon"], ["wholefish", "turbot|john dory|brill"], ["poachedpear", "pear"], ["beetsalad", "beetroot"], ["roastpotatoes", "roast potatoes", 1], ["pheasant", "grouse|pheasant|partridge"], ["sandwich", "ciabatta|roll|sandwich|on rye", 1],
    ["tagine", "tagine"], ["chops", "rack"], ["porkloin", "pork|arista|lombo|kasseler|schweinsbraten|maiale|leitao|pernil|hornado|cochito|lechona"], ["roastbeef", "beef|veal|moose|chuck|sirloin|teletina|noix"]],
  filletplate: [["rouladen", "rolled|paupiettes|bombette|kruchenyky|popeci"], ["casserole", "sorpotel|menudo"], ["porkbelly", "cracklings"], ["porkloin", "pork|porc|porco"], ["meatpuree", "medallions?|puree|mash|sous-vide|slow-cooked|cream sauce"]],
  steakplate: [["meatpie", "pies?|pudding|wellington", 1], ["fishsteak", "swordfish|halibut|tuna|salmon|cod|fish"], ["chickenleg", "chicken (?:leg|thigh|steak|breast)"], ["vegplate", MEATLESS, 1], ["roastbeef", "roast sirloin|roast rib"], ["rouladen", "rolled|arrollado"], ["venison", "venison"],
    ["boneinsteak", "t-bone|tomahawk|bone-in|fiorentina|tagliata|sliced|dry-aged|aged|porterhouse|picanha|flat iron|for two|smoked"], ["steakfrites", "frites|fries|chips|eggs?|bearnaise|bitoque|pobre|entrecote|minute|poivre|rump|sirloin|ribeye"]],
  chickenbreast: [["curryrice", "chettinad|xacuti|kolhapuri|changezi|rezala|cafreal|curry", 1], ["risotto", "risotto"], ["rice", "rice tray|pelau"], ["friedchicken", "fritto|salt & pepper|chicken 65|schnitzel|parma"], ["chickentagine", "tagine"], ["chickentomato", "tomato\\w*|peppers?|olives?|cacciator\\w*|basquaise|diavola|romana|marengo|guisado|afritada|karahi|chasseur|chorizo"],
    ["glazedchicken", "glazed|gochujang|sesame|honey|soy|jerk|adobo|inasal|brasa|grilled|ginger|lemongrass|mattone|cafreal|chilli chicken"]],
  chickenleg: [["glazedchicken", "yang|bakar|percik|glazed|harissa|piri|competition|nuong|zambeziana"]],
  roastchicken: [["carvedduck", "duck|goose"]],
  duckbreast: [["carvedduck", "whole|carved|roast duck(?! breast)|crispy duck", 1]],
  curryrice: [["riceandbeans", "rice (?:and|&) (?:beans|peas)"]],
  roastveg: [["risotto", "risotto"], ["turnipcake", "turnip (?:\\(daikon\\) )?cake"], ["jar", "marmalade|jam", 1], ["onionrings", "onion rings|shallot rings|crispy shallots?"], ["sandwich", "sandwich"], ["candy", "brittle"], ["glazedonions", "onions?(?! ash)|oignons|shallots?", 1], ["pumpkinwedges", "pumpkin|squash|kabocha|zucca"],
    ["grilledveg", "grilled|griglia\\w*|griddled|barbecue\\w*|mediterranean|leeks|courgettes?"]],
  puree: [["mouldedmeal", "pureed", 1], ["mincedmeal", "minced & moist|soft & bite-sized", 1], ["greenpuree", "peas?|broccoli|watercress|spinach", 1], ["beetpuree", "beetroot", 1], ["whitepuree", "celeriac|cauliflower|parsnip|artichoke|fennel|pomme", 1], ["pumpkinwedges", "roast pumpkin"]],
  jar: [["burrata", "stracciatella"], ["salmon", "salmon|sea trout"], ["porkbelly", "pork belly"], ["curd", "curds?", 1], ["candiedpeel", "zest", 1], ["fruitcoulis", "coulis|nappage", 1], ["cordial", "soaking syrup", 1], ["ketchup", "ketchup|dipping sauces?|hot honey|garum", 1], ["chutney", "chutney|relish|confit d'oignons|jam|sladko|glyko|charoset|haroset|compote|rougail|pebre|satini"]],
  pickle: [["pinkonions", "onions?|shallots?|cebollas|cipolline|ginger|gari", 1], ["kimchi", "kimchi|kraut|sauerkraut|napa|fermented cabbage|curtido|suan cai|zha cai"]],
  sandwich: [["fries", "french fries"], ["fingersandwiches", "(?<!fish )finger sandwich|tea sandwich|crustless|ribbon|cucumber|smorgastarta|canape|cream cheese"], ["clubsandwich", "club|blt|toast\\w*|triple|sando|panini|grilled|reuben|cheddar|brie|monte cristo|truffle|egg sandwich"],
    ["steaksandwich", "steak|beef|cheesesteak|pork|tripe|schnitzel"]],
  skewer: [["fruitplate", "fruit"], ["satay", "satay|sate|peanut|moo ping|suya|sekuwa|banana ketchup|lilit|dakkochi|nem nuong|mshikaki"]],
  flatbread: [["naan", "naan|kulcha|barbari|tandoor\\w*|khubz|pita|(?:tandoori|roomali|missi) roti|lachha|paratha|canai|parotta|yoghurt bread|sheermal"], ["puri", "poori|(?<!shotis )puris?|bhatura|luchi|puffed|torta frita"]],
  buns: [["springrolls", "summer rolls"], ["eggsandwich", "bacon & egg"], ["yorkshire", "yorkshire pudding|popover"], ["brioche", "brioche|milk rolls|pains au lait|buttery|pandesal|queijo|cheese buns?|steamed|mantou|dinner rolls|teacakes|maritozzi"]],
  cake: [["teastand", "cake pops"], ["chocolatecake", "chocolate|cocoa|stout|porter|tenerina|brownie"], ["nutcake", "walnuts?|hazelnuts?|nuts?|pecan|karydopita|coffee cake|malakova|reforma|vasina|esterhazy|carrot"], ["almondcake", "almonds?|toscakaka|bienenstich|ricotta|sugar cake|polenta|nantais|savoie|streusel\\w*|breton|basque|boterkoek|yoghurt"]],
  layercake: [["chocolatecake", "sacher\\w*|chocolate|garash|caprese|fudge|devil"], ["nutcake", "walnuts?|hazelnut|almonds?|esterhazy|flodni|nut"]],
  cookies: [["chocchip", "chocolate (?:chip|chunk)", 1], ["almondcake", "financiers", 1], ["sponge", "biscuit (?:sacher|joconde|noisette|coco|chocolat|financier)", 1], ["fruitplate", "fountain", 1], ["madeleines", "madeleines?"], ["chocbiscuits", "cocoa (?:sable|sandwich|biscuit)|chocolate (?:diamond|sandwich|biscuit|sable)|chocolat|afghan|cookies and cream|sacher"], ["shortbread", "shortbread(?:s| fingers)?|ladyfingers|sables? (?:diamant|breton)|langues|savoiardi", 1], ["almondcake", "financier"]],
  jug: [["kefir", "kefir|ayran|airyan|doogh|chaas|buttermilk|yoghurt|soy milk|milk drink|melon seed milk|horchata|doujiang|borhani"], ["cordial", "syrup|orgeat|cordial|shrub|falernum|oleo|aperitivo"], ["waterjug", "water|cucumber|infused|agua fresca|lemonade|limonana", 1]],
  sausages: [["sausagemash", "mash", 1], ["sausagecoil", "merguez|boerewors|coil", 1], ["k-breakfast", "breakfast", 1], ["blackpudding", "black pudding|blood|morcilla|boudin noir|blutwurst|kaszanka|karvavitsa|mustamakkara"]],
  pate: [["granolapot", "yoghurt parfait|granola"], ["rillettes", "rillettes|potted|pots|spread|kavourmas|shrimps|mackerel pate|trout pate"]],
  roastpotatoes: [["fondantpotatoes", "fondant|pave|cylinders|chateau|turned"], ["bakedpotato", "baked potato|loaded potato\\w*|jacket|twice-baked", 1]],
  ice: [["popsicle", "stecco|pops"], ["ice", "brioche|tartufo|parfait|semifreddo"], ["gelatotub", "gelato|base|stracciatella|ripple|semifreddo|pacojet|churned|alla"]],
  candy: [["chocbox", "moulded bonbons?", 1], ["patedefruit", "pates? de fruits?", 1], ["fudge", "fudge", 1], ["marshmallows", "marshmallows?|guimauve", 1], ["brittle", "brittle", 1], ["lollipops", "lollipops?", 1], ["chocmousse", "chocolate pots?"], ["candiedpeel", "candied|peel|orangettes?"]],
  meatsoup: [["meatsoupbowl", "beef|oxtail|shank|bone|noodles?|veal|marrow|brisket|boiled"]],
  clearsoup: [["misosoup", "miso|dashi", 1], ["consommecup", "consommes?|(?:bone|chicken|beef|vegetable|mushroom) broth|bouillon", 1], ["meatsoupbowl", "beef (?:noodle|and|&)|marrow|dumplings in broth"]],
  ricepudding: [["milkrice", "rice (?:milk )?pudding|riz au lait|rizogalo|arroz con leche|arroz doce|milchreis|sutlac|risgryn\\w*"]],
  dip: [["dip", "sticks|satini"], ["yoghurtdip", "yogh?urt|labneh|tzatziki|cacik|raita|mast|borani|sour cream|skordalia|ranch"]],
  mousseglass: [["tart", "tart", 1], ["chocmousse", "chocolate|cocoa|chocolat|cioccolato|choc"]],
  dressing: [["ravigote", "ravigote|ranch|herb|dill"], ["herboil", "oil(?! powder)"]],
  sauce: [["ravigote", "tartare?|hovmastarsas|green|sorrel|herb|dill|caper"], ["ketchup", "chipotle|satsebeli|tkemali|ketchup|narsharab|chilli sauce"]],
  glaze: [["jusboat", "jus|gravy", 1], ["reduction", "reduction|demi-glace|glace", 1], ["chocsauce", "chocolate|cocoa", 1]],
  platedsweet: [["chocbox", "dipped"], ["chocsphere", "chocolate|sphere"], ["quenellesweet", "quenelle|ice cream|sorbet|rhubarb|menu"]],
  petitgateau: [["chocsphere", "sphere|melting"]],
  escalope: [["steakfrites", "minute steak"]],
  board: [["coldcuts", "cold cuts|sliced roast|cold roast"]],
  carpaccio: [["coldcuts", "tonnato|cold roast|pastrami|bresaola|tongue"]],
  semi: [["chocsauce", "ganache|chocolate glaze"]],
  saladbowl: [["chickensalad", "chicken|turkey", 1], ["citrussalad", "oranges?|grapefruit|pomelo", 1], ["warmsalad", "goat'?s cheese|chevre|blue cheese|gorgonzola|figs?|duck", 1]],
  pestle: [["pestojar", "pesto", 1], ["chimichurri", "chimichurri|gremolata|salsa verde|chermoula|zhoug", 1], ["currypaste", "(?:curry|chilli|pepper) paste", 1]],
  noodle: [["curryramen", "laksa|curry", 1], ["pho", "pho", 1]],
  greens: [["creamedspinach", "creamed spinach|spinach a la creme", 1], ["okrapot", "okra", 1]],
  fritters: [["pakora", "pakoras?|bhajis?", 1], ["pattyfritters", "patties|tikki|sweetcorn|courgette", 1]],
  prawns: [["prawncocktail", "cocktail", 1], ["crispyprawns", "panko\\S*|crispy|coconut shrimp|breaded", 1], ["garlicprawns", "garlic|ajillo", 1]],
  toast: [["croque", "croques?", 1], ["rarebit", "rarebit", 1], ["openrye", "smorrebrod|rye", 1]],
  stirfry: [["wokveg", "vegetables?|greens", 1]],
  rice: [["tomatorice", "tomato|jollof", 1], ["sushirice", "steamed|sushi rice|white rice", 1]],
  risotto: [["seafoodrisotto", "seafood|prawns?|shrimp|mussels|scampi|lobster", 1], ["greenrisotto", "peas?|asparagus|courgettes?|broad beans?|spinach", 1]],
  pilaf: [["biryani", "biryani", 1], ["tomatorice", "jollof|jambalaya", 1]],
  ketchup: [["fruitcoulis", "coulis", 1], ["cordial", "cordial|syrup|shrub", 1], ["chillioil", "chilli oil|smoked paprika oil", 1], ["herboil", "oil", 1]],
  custardpot: [["whitesauce", "bechamel|white sauce|mornay|beurre blanc", 1]],
  burger: [["chickenburger", "chicken|turkey", 1], ["sliders", "sliders?|mini burgers?", 1]],
  filopie: [["pastilla", "pastilla", 1], ["pithivier", "pithivier", 1]],
  spicemix: [["spicejars", "masala|spice (?:blend|mix)|seasoning", 1]],
  smoothie: [["milkshake", "milkshake", 1]],
  salmon: [["sidesalmon", "side of salmon|plank", 1]],
};
const RE: Record<string, [string, RegExp, boolean][]> = {};
/** the drawing for a card: `pic` is the first look, `t` the name and `said` the words after it, both without accents */
export function closer(pic: string, t: string, said: string): string {
  const l = LOOKS[pic]; if (!l) return pic;
  const rules = (RE[pic] ||= l.map(([p, w, n]) => [p, new RegExp("(?<![\\w-])(?:" + w + ")(?![\\w])", "i"), !!n]));
  for (const [p, re] of rules) if (re.test(t)) return p;
  for (const [p, re, n] of rules) if (!n && re.test(said)) return p;
  return pic;
}
export const CLOSER = [...new Set(Object.values(LOOKS).flatMap((l) => l.map((x) => x[0])))];
