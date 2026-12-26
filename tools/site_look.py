"""New look "Steel and paper" (deep design analysis 10.12.2026, variant A chosen by Plamen): the site in the same
system as app 3.0. Neutral steel ground (no cream, 13.12), paper tickets with a serial and a torn edge, condensed headings (Archivo cut to
width 72, OFL, files in tools/site-data/fonts), ruled lists instead of a white box per row, allergens as an outlined strip
with the EU number, engravings without discs in the dark theme, one container width.

LOOK_CSS goes last in s.css. dish_pic() is the picture of a card page; dish_kind() is the app's dishType (app/src/core/catalog.ts) in Python, so a card page shows
the dish (Beef Wellington: the meat engraving), not its collection's picture (a champagne bottle for Festive & Holidays)."""
import base64
import os
import re
import unicodedata

FONTS = ("LICENSE-archivo.txt",)  # Archivo is the wordmark only; text and headings use IBM Plex Sans from app/public/fonts
# nine letters, 2 KB, inside the CSS: the logo needs no request and does not change shape while a page loads.
# Made from app/public/fonts/archivo-cond-latin-wght.woff2: pyftsubset <file> --text=Toquebook --flavor=woff2 --layout-features=kern
_MARK = "data:font/woff2;base64," + base64.b64encode(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "site-data/fonts/archivo-cond-wordmark.woff2"), "rb").read()).decode()


def fold(s):
    s = unicodedata.normalize("NFD", str(s).lower())
    s = "".join(c for c in s if not ("̀" <= c <= "ͯ"))
    return s.replace("ı", "i").replace("ø", "o").replace("æ", "ae").replace("œ", "oe").replace("ß", "ss")


_SWEET = re.compile(r"(\b(cake|tart|tarte|mousse|ice cream|gelato|sorbet|cookies?|biscuits?|pudding|panna cotta|tiramisu|brownies?|meringue|macarons?|cheesecake|baklava|praline|ganache|caramel|truffles?|eclairs?|profiteroles?|churros|donuts?|doughnuts?|halva|fudge|parfait|creme brulee|crepes?|compote|jam|tres leches|dacquoise|sponge)\b)|torte\b|kaka\b")


def dish_kind(title, folder, lines, products, diet):
    """The engraving for one card: same rules and order as dishType in the app. title = the dish part of the name."""
    t = " " + fold(title) + " "
    sec = [0.0] * 8
    for pi, g in lines or []:
        p = products[pi]
        if p[2] != "pcs": sec[p[1]] += g or 0
    W = lambda r: re.search(r"\b(" + r + ")", t, re.I) is not None
    f = folder
    if f in ("Drinks", "Bar & Lounge") or re.search(r"Cocktail|Punch|Mocktail|Bar Spec", f) or W("cocktail|smoothie|lemonade|spritz|mocktail|punch|juice|negroni|martini|mojito|sangria|liqueur"):
        return "coffee" if W("coffee|espresso|latte|chai|tea|cocoa|chocolate|lassi|ayran") else "glass"
    if f == "Desserts": return "ice" if W("ice cream|gelato|sorbet|semifreddo|granita|affogato|popsicle|kulfi") else "cake"
    if f == "Soups" or W("soup|chorba|veloute|bisque|shorba|ramen|pho|chowder|gazpacho|consomme|minestrone|borscht|tarator"): return "soup"
    if W("burger|slider"): return "burger"
    if W("taco|burrito|quesadilla|nacho|enchilada|tostada|fajita"): return "taco"
    if W("risotto|pilaf|paella|biryani|fried rice|rice|pulao|jollof|congee|arancini"): return "rice"
    if W("noodle|udon|soba|pad thai|chow mein|lo mein|japchae"): return "noodle"
    if W("pizza|calzone|pinsa|pide|lahmacun"): return "pizza"
    if W("pasta|tagliolini|taglierini|bucatini|trofie|orecchiette|pici|paccheri|ziti|farfalle|conchiglie|fusilli|cannelloni|spaghetti|penne|tagliatelle|linguine|lasagn|ravioli|tortellini|gnocchi|risotto|noodle|orzo|macaroni|fettuccine|pappardelle|rigatoni|carbonara"): return "pasta"
    if W("skewer|kebab|souvlaki|yakitori|satay|brochette|shish"): return "skewer"
    if W("canape|crostini|bruschetta|tapas|pintxo|mezze"): return "tapas"
    if f in ("Sauces", "Marinades", "Fermentation & Pickling"): return "jar"
    if sec[1] >= sec[0] and sec[1] > 15: return "fish"
    if sec[0] > 15: return "meat"
    if W("sauce|dressing|marinade|vinaigrette|pesto|salsa|chutney|relish|aioli|mayonnaise|jus|gravy|coulis|stock|pickle|pickled|ferment|kimchi|sauerkraut|brine|rub"): return "jar"
    if _SWEET.search(t): return "cake"
    if f == "Bakery & Bread" or W("bread|focaccia|brioche|baguette|loaf|sourdough|dough|buns?|rolls?|pita|naan|flatbread|croissant|bagel|muffin|scone|pretzel|banitsa|pie|tortilla|pizza|toast|sandwich|crostini|bruschetta"): return "bread"
    if f == "Breakfast" or W("uova|huevos|oeufs|omelette|omelet|benedict|shakshuka|frittata|scrambled|eggs?|pancake|waffle|porridge|granola|oats"): return "egg"
    if W("cheese|burrata|halloumi|feta|camembert|brie|fondue|raclette|mozzarella|labneh"): return "cheese"
    if f == "Salads" or W("salad|slaw|tabbouleh|ceviche|carpaccio"): return "leaf"
    if W("curry|stew|tagine|ragout|ragu|goulash|chili|casserole|braise|kapama|moussaka|dal|daal"): return "pot"
    if diet == 0 and W("goose|turkey|capon|duck|chicken|poussin|guinea fowl|pheasant|quail|lamb|beef|pork|veal|venison|steak|ham|ribs|brisket|shank|loin|wellington|roast"): return "meat"
    return "leaf"


# The site has 107 engravings; dish_kind() uses 17 of them and calls everything it cannot place a lettuce. dish_pic() asks the
# name first (the title, then its English descriptor), then the kind, then the collection. A row: picture, words, kinds it may
# replace ("" = any). Words match whole, with an optional plural.
_PLAIN = "leaf pot jar cheese bread egg cake tapas"
_MAIN = "leaf pot meat fish cheese egg bread tapas"
_PICS = [(p, re.compile(r"(?<![a-z])(?:" + w + r")(?:e?s)?(?![a-z])"), set(k.split())) for p, w, k in (
    ("bread", r"yorkshire puddings?", ""),
    ("cake", r"(?:banana|cream|chess|sweet potato|pecan|key lime|apple|cherry|pumpkin|lemon|berry|blackberry|walnut|mississippi mud|shoofly|buttermilk)[a-z &]* pie|swiss roll", ""),
    ("pasta", r"mac (?:&|and|n) cheese", ""),
    ("sauce", r"^sauce .*|.*\b(?:sauce|jus|gravy|mayonnaise|vinaigrette|dressing|beurre blanc|coulis|aioli|emulsion|ketchup|mustard|hollandaise|bearnaise|bechamel|nage|demi[- ]glace|remoulade|creme anglaise)$", ""),
    ("jar", r".*\b(?:relish|chutney|salsa|paste|jam|marmalade|pesto|curd|sambal)$", "leaf jar cake pot"),
    ("quenelle", r".*\b(?:gel|foam|espuma|air|tuiles?|crisps?|crumb|soil|pearls?|fluid gel|shards?)$", "leaf jar pot cake cheese bread fish meat"),
    ("olive", r".*\boil$", "leaf jar pot"), ("herb", r".*\b(?:salt|spice mix|spice blend|spices?|seasoning|powder|dust|rub|crust)$", "leaf jar pot"),
    ("leaf", r".*\b(?:salad|slaw)$", "meat fish cheese egg bread cake jar"),
    ("knife", r"yield test|breakdown|butchery|boning|filleting|portioning", ""),
    ("smoker", r"pulled (pork|beef|lamb|chicken|turkey)|burnt ends|smoked brisket|texas brisket|spare ?ribs?|baby back ribs?|st\.? louis ribs?|bbq ribs?|smoked (pork|beef|lamb|chicken|turkey)[a-z ]*", _MAIN),
    ("croissant", r"[a-z]*croissant|cornett[oi]|pains? au chocolat|pains? aux raisins|danish(?: pastry| pinwheel|$)|cruffin|kouign[- ]amann|viennoiserie", ""),
    ("pretzel", r"[a-z]*pretzel|brezeln?|laugen[a-z]*|[a-z]*wurst|w[u]rst[a-z]*|bratw[a-z]+|frankfurter", ""),
    ("eclair", r"eclair|profiterole|(?<!aux )[a-z]*choux[a-z ]*|paris[- ]brest|religieuse|macaron|croquembouche|craquelin|chouquette", ""),
    ("mochi", r"mochi|daifuku|dango|yokan|dorayaki|anko", ""),
    ("tiered", r"wedding cake|tiered cake|celebration cake|buttercream[a-z ]*|fondant (?:finish|cover[a-z]*)|sugarpaste", "leaf cake"),
    ("steamer", r"bao|baozi|siu mai|shumai|har gow|siopao|xiao ?long ?bao|steamed buns?|dim sum|cheung fun|mantou", ""),
    ("dumpling", r"dumpling|gyoza|pierogi|pelmeni|manti|wonton|momo|khinkali|vareniki|varenyky|jiaozi|kolduny|mandu|shish barak|maultaschen|kreplach|knodel|[a-z]*knodel|kropp?kak[a-z]+|kluski|klosse", _MAIN + " skewer soup"),
    ("empanada", r"empanad[a-z]+|samosa|pasty|pasties|turnover|sambous[a-z]+|sambusak|fatayer|curry puff|cheburek[a-z]*|briouat[a-z]*|pastel|pasteis|salten[a-z]+|jamaican patt(?:y|ies)", _MAIN),
    ("khachapuri", r"khachapuri|adjaruli|imeruli|pides?i?", ""),
    ("nigiri", r"sushi|nigiri|[a-z]*maki|sashimi|temaki|chirashi", ""),
    ("tagine", r"tagine|tajine", ""),
    ("tahdig", r"tahdig|tahchin", ""),
    ("terrine", r"terrine|pate en croute|pate(?!s? de fruit|s? a |s? sucree|s? sablee|s? feuill|s? brisee| levee)|galantine|ballotine|rillettes?|wellington|meat ?loaf|pithivier|brawn|[a-z &]+ pie", _MAIN),
    ("fondue", r"fondue", ""), ("raclette", r"raclette|tartiflette", ""),
    ("hotpot", r"hot ?pot|shabu[- ]shabu|sukiyaki|steamboat", ""),
    ("benedict", r"benedict|florentine eggs|eggs florentine|eggs royale|poached eggs?|turkish eggs|cilbir", ""),
    ("hummus", r"hummus|hommus|baba ghanoush|baba ganoush|moutabal|mutabbal|muhammara|labneh|tzatziki|fava|skordalia|taramasalata|tirokafteri|dip", _PLAIN),
    ("soup", r"soup|soupa|sopa|supa|supe|[a-z]*suppe|[a-z]*suppen|soupe|zuppa|corba|corbasi|ciorba|chorba|[a-z]*leves|solyanka|borscht?|rasam|laksa|tom yum|tom kha|[a-z]*jjigae|chowder|bisque|veloute|consomme|gazpacho|salmorejo|ajoblanco|harira|broth|brodo|caldo|caldo verde|zupa|zurek|shchi|tarator|avgolemono|fasolada", _MAIN + " glass skewer pasta"),
    ("noodle", r"noodle|yaki ?soba|ramen|udon|soba|pancit|mie goreng|mee|bihon|chow mein|lo mein|hor fun|chow fun|pho|bun cha|somen|japchae|lamian|glass noodles?|vermicelli", _MAIN),
    ("rice", r"pilaf|pilav|pilavi|pilau|pulao|plov|arroz|nasi|onigiri|donburi|bibimbap|kichdi|khichdi|kedgeree|jollof|biryani|congee|fried rice|rice|risotto|paella|dolmas?|dolmades?|dolmadakia|sarmale?|sarmi", _MAIN),
    ("pasta", r"pasta|[a-z]*makaronada|pastitsio|maccheroni|bigoli|cavatelli|strozzapreti|malloreddus|fregola|spatzle|kasespatzle|lasagn[ae]|cannelloni|agnolotti|cappelletti|tortelli|casarecce|mafaldine|lumache|vongole|puttanesca|cacio e pepe|schinkenfleckerl|giouvetsi|yiouvetsi", _MAIN + " jar"),
    ("wok", r"stir[- ]fr(?:y|ied)[a-z ]*|wok[a-z -]*|kung pao|mapo tofu|chop suey|szechuan|sichuan|teriyaki", _MAIN),
    ("skewer", r"skewer|skewered|anticucho|espetad[a-z]*|brochette|spiedini|shashlik|shishlik|sate|satay|kabab|kebabi", _MAIN),
    ("cevapi", r"cevap[a-z]+|kebapche[a-z]*|kebapcheta|mici|mititei|kofta|kofte[a-z]*|kufte[a-z]*|kefta|doner|gyros?|shawarma|kebab halabi", _MAIN + " skewer"),
    ("toast", r"toast|french toast|pain perdu[a-z ]*|rarebit|croque[- ][a-z]+|toastie|pan con tomate|pa amb tomaquet", ""),
    ("picnic", r"sandwich|sandwiches|panini|panino|club sandwich[a-z ]*|cubano|ciabatta|baguette|focaccia sandwich|wrap|sub|hoagie|bagel|banh mi|tramezzin[oi]|po'? ?boy|reuben|smorrebrod|lunch box|torta ahogada|bocadillo|bifana|francesinha", "leaf pot meat fish cheese egg tapas jar"),
    ("room", r"pancake|crepe|blini|bliny|oladyi|syrniki|waffle|porridge|granola|muesli|bircher|oats|oatmeal|overnight oats|crumpet|hotcake|farls?|congee breakfast", "leaf egg bread cake cheese meat fish"),
    ("egg", r"omelette|omelet|frittata|scrambled eggs?|scramble|shakshuka|menemen|deviled eggs?|devilled eggs?|scotch egg|boiled eggs?|fried eggs?|huevos[a-z ]*|oeufs?[a-z ]*|uova[a-z ]*|kuku[a-z ]*|tortilla espanola|egg", _MAIN),
    ("handi", r"curry|masala|korma|vindaloo|madras|rogan josh|dal|daal|dhal|makhani|jalfrezi|saag|palak|paneer|karahi|sambar|rendang|massaman|bhuna|dopiaza|balti|kari", _MAIN),
    ("gravlax", r"ceviche|tiradito|aguachile|crudo|carpaccio|tartare?|poke|gravlax|gravad[a-z ]*|smoked salmon|cured salmon|salmon gravadlax|smoked trout|lox", _MAIN),
    ("oyster", r"oysters?(?! mushroom| sauce)|clams?|mussels?|moules[a-z ]*|vongole|scallops?", _MAIN),
    ("sardines", r"sardin[a-z]+|sardinhas?|anchov(?:y|ies)|boquerones|acciughe|mackerel|herring|sill|sprats?|whitebait", _MAIN),
    ("crawfish", r"lobster|crayfish|crawfish|langoustines?|gumbo|crab boil|seafood boil|prawns?|shrimps?|gambas|bouillabaisse|zarzuela[a-z ]*|cioppino", _MAIN),
    ("bones", r"stock|fond|fumet|dashi|glace de viande|bouillon|court[- ]bouillon", ""),
    ("pickle", r"pickle|pickled|kimchi|sauerkraut|ferment|fermented|lacto-[a-z-]*|encurtid[a-z]*|escabeche|tsukemono|giardiniera|turshia|torshi|achaar|achar|cornichon|chowchow|curtido|quick[- ]pickle", "leaf jar"),
    ("marinade", r"marinade|brine|glaze|cure|rub", "jar leaf"),
    ("olive", r"tapenade|olives?|horiatiki|greek salad|feta|saganaki", "leaf jar pot"),
    ("herb", r"dukkah|za'?atar|garam masala|furikake|gremolata|persillade|picada[a-z ]*|bouquet garni", "leaf jar pot"),
    ("puree", r"puree|mash|mashed[a-z ]*|mousseline|aligot|purees?|pure|skordalia", "leaf pot"),
    ("quenelle", r"spherification|caviar|tartare", "leaf jar pot"),
    ("aubergine", r"aubergine|eggplant|melanzane|patlican|berenjena[a-z]*|imam bay[a-z]+|brinjal|moussaka|parmigiana|badrijani[a-z ]*", "leaf pot cheese tapas meat"),
    ("porcini", r"mushroom|porcini|funghi|ceps?|cepes?|chanterelle|morel|girolles?|champignons?|setas|lion's mane|shiitake|king oyster", "leaf pot tapas bread egg cake"),
    ("burrata", r"burrata|mozzarella|caprese|stracciatella", "leaf cheese jar"),
    ("cheese", r"cheese|halloumi|camembert|brie|sirene|cheddar|gouda", "leaf"),
    ("chicken", r"fried chicken|chicken wings?|wings|karaage|nuggets?|chicken tenders?|goujons?|schnitzel|tonkatsu|katsu|kiev|escalopes?|cotoletta|cutlets?|fritters?|bhaji|pakora|tempura|croquettes?|croquetas?|kroketten|arancini", _MAIN),
    ("gyuvech", r"stew|goulash|gulyas|porkolt|ragout|ragu|casserole|cassoulet|bourguignon|blanquette|navarin|daube|carbonnade|kapama|gyuvech|guvec|stifado|kavarma|fricassee|adobo|estofado|chilli con carne|chili con carne|chilli|chili|braised [a-z ]*|braise|hash|tzimmes|feijoada|pozole|cholent|coq au vin|osso ?buco|yahni[a-z]*|kokkinisto|rag[u]", "meat fish pot"),
    ("pheasant", r"chicken|poulet|pollo|kotopoulo|tavuk|turkey|duck|goose|quail|pheasant|partridge|guinea fowl|poussin|capon|pigeon|squab|grouse|confit|coronet|tori[a-z ]*|gai|ayam|hahnchen|huhn|csirke|pile|pui", "meat"),
    ("roast", r"roast|roasted[a-z ]*|rack of [a-z]+|lamb rack|leg of [a-z]+|lamb leg|lamb shoulder|porchetta|pork belly|prime rib|loin|crown|gammon|lechon|abbacchio|arni[a-z ]*|kleftiko|schweinebraten|[a-z]*braten", "meat"),
    ("ham", r"ham|jamon|prosciutto|bresaola|coppa|speck|pancetta|serrano|iberico|guanciale|lonza|culatello|charcuterie|salami|salumi|chorizo|bacon|nduja|soppressata|biltong|pastirma", "meat leaf"),
    ("ice", r"ice cream|gelato|sorbet|semifreddo|granita|kulfi|parfait|popsicle|sundae|frozen yogh?urt|sorbetto", _PLAIN),
    ("platedsweet", r"entremet|petit gateau|petits gateaux|souffle|panna cotta|mousse|creme brulee|creme caramel|flan|pavlova|eton mess|trifle|tiramisu|fondant|coulant|blancmange|bavarois|cremeux|poached pears?|poached fruit|custard|pudding|crumble|cobbler|charlotte|verrine|sabayon|zabaglione|clafoutis|ile flottante|meringue|namelaka|dessert|compote|rice pudding|sutlac|muhallebi|malabi|mahalabia|kheer|halwa|payasam", "leaf cake cheese"),
    ("cake", r"brownie|blondie|traybake|[a-z ]*cake|gateau", "leaf cake"),
    ("teastand", r"cookie|biscuit|speculaas|shortbread|macaroon|[a-z]*kekse?|kipferl|lebkuchen|gingerbread|scone|petits? fours?|madeleine|financier|friand|cantucci|biscotti|amaretti|ma'?amoul|kourabiedes|melomakarona|kaab el ghazal|florentine|snaps|sable|koulourakia|ghriba|alfajor(?:es)?|polvoron(?:es)?|cupcake|muffin|ladyfinger|savoiardi|canelle", "leaf cake bread meat"),
    ("choco", r"chocolate (?:bar|decor|curls?|shards?|garnish)|tempered chocolate|sugar work|sugar decor|isomalt|modelling chocolate|ganache", "leaf cake"),
    ("candy", r"truffles?(?= chocolate)|chocolate truffles?|[a-z ]*bonbons?|praline|toffee|fudge|caramels?|nougat|turron|marshmallow|pate de fruit|lokum|turkish delight|brigadeiros?|dragee|rocher|mendiants?|brittle|lollipops?|marzipan|halva|gummies|barfi|burfi|ladoo|laddu", "leaf cake"),
    ("cake", r"cake|[a-z]*torte|torta|[a-z]*kuchen|gateau|tarte?|tartlet|strudel|baklava|kunefe|kanafeh|knafeh|kadaif|galaktoboureko|portokalopita|karidopita|revani|basbousa|stollen|panettone|pandoro|babka|brownie|blondie|roulade|swiss roll|genoise|dacquoise|frangipane|streusel|kringle|lamington|pastel de nata|cassata|cannoli|zeppole|sfogliatell[ae]|crostata|kozunak|loukoumades|churro|doughnut|donut|beignet|sweet pastry|puff pastry|filo pastry|pate sucree|bakewell", "leaf"),
    ("churn", r".*\b(?:yogh?urt|ricotta|butter|creme fraiche|kefir|buttermilk|cottage cheese|quark|cream cheese|mascarpone|beurre [a-z]+)$", "leaf cheese jar"),
    ("taco", r"taco|burrito|quesadilla|nacho|enchilada|tostada|fajita|tamale[s]?|arepa|pupusa|sope|tlayuda|elote[a-z ]*|esquites|chilaquiles|guacamole|pico de gallo", _MAIN),
    ("bread", r"bread|loaf|loaves|[a-z]*brot|brotchen|roti|naan|chapati|paratha|puri|poori|focaccia|ladenia|lagana|pita|lavash|bun|roll|brioche|ciabatta|cracker|grissini|crispbread|knackebrod|flatbread|pogacha|gevrek|simit|acma|pogaca|borek|boregi|burek|banitsa|byrek|tiropita|spanakopita|[a-z]*pita|gozleme|manakish|manaqish|farinata|socca|johnny ?cakes?|cornbread|bammy|festival|doubles", "leaf"),
    ("chickpea", r"falafel|chickpea|chick pea|revithia|revithosalata|channa|chana|quinoa|buddha|poke|grain bowl|bulgur|freekeh|couscous|tofu|tempeh|edamame", "leaf pot"),
    ("potjie", r"lentil|lentejas|linsen|beans?(?! sprout)|lobio|fasolia|gigantes|fagioli|frijoles|pulses?|peas|polenta|mamaliga|grits|ugali|pap|kacamak|foul|ful medames|feijao|stewed[a-z ]*|okra|bamya|ratatouille|caponata|peperonata|briam|imam|lecso|succotash|collard[a-z ]*|callaloo", "leaf pot"),
    ("leaf", r"salad|salade|salat|salata|salatasi|salatas|[a-z]*salat|[a-z]*salata|insalata|ensalada|slaw|coleslaw|tabbouleh|tabouli|fattoush|caesar|som tam|raita|sallad|[a-z]*sallad|lettuce|rocket|watercress|kachumber|cabbage|kale|spinach|chard|greens|lahanosalata|gem hearts?|chicory|endives?|radicchio|savoy|pak choi|bok choy|gai lan", "leaf"),
    ("vegplate", r"carrots?|potato(?:es)?|patatas?|patates|patate|papas?|(?<!aux )pommes?[a-z ]*|kartoffel[a-z]*|rosti|vegetables?|veg|courgettes?|zucchini|squash|pumpkin|cauliflower|broccoli|tenderstem|asparagus|beetroots?|beets?|celeriac|parsnips?|turnips?|swede|salsify|leeks?|onions?|shallots?|tomato(?:es)?|peppers?|fennel|artichokes?|corn|sweetcorn|yams?|plantains?|cassava|tostones|daikon|radish(?:es)?|sprouts|jerusalem artichokes?|chips|fries|wedges|gratin|dauphinois[e]?|boulangere|crudites?|garlic|kolokithoanthoi[a-z ]*|briam", "leaf pot"),
    ("potjie", r"stew|stewed|yahni[a-z]*|braised[a-z ]*|barley|buckwheat|kasha|bulgur", "leaf"),
    ("cake", r"[a-z]*sponge|syrup-soaked[a-z ]*|swirls?|pinwheels?|spoon sweet|semolina|kataifi|dough balls|sweet[a-z ]* pastr(?:y|ies)|pastr(?:y|ies)|[a-z ]*sweet|jell(?:y|ies)|jelly roll|sugar[a-z ]*|bars?|honey cake|krumble|icing|frosting|glacage|glaze|chantilly|creme|crema|cream", "leaf"),
    ("sun", r"melon|watermelon|fruit salad|fruit platter|fruits?|mango|pineapple|berries|papaya|citrus", "leaf"),
)]
_DRINKS = [(p, re.compile(r"(?<![a-z])(?:" + w + r")(?:e?s)?(?![a-z])")) for p, w in (
    ("beer", r"beer|michelada|shandy|ale|cider"), ("wine", r"mulled wine|gluhwein|wine|sangria|glogg|vin brule"),
    ("coffee", r"hot chocolate|cioccolata calda[a-z ]*|cocoa|coffee|espresso(?! martini)|latte|cappuccino|cold brew|affogato|salep"),
    ("jug", r"iced tea|lemonade|cooler|agua fresca|agua de [a-z]+|juice|smoothie|water|cordial|shikanji|lassi|ayran|kompot|horchata|limonana|sharbat|jallab|squash|shrub|kvass|frappe|milkshake|shake"),
    ("teapot", r"tea|chai|tisane|infusion|toddy|matcha|rooibos"), ("punch", r"punch|bowl|ponche|eggnog"))]
_HEAD = re.compile(r"(?: with | in | on | for | · |,|\(|: | from | over | under )")
_ENGLISH = re.compile(r"\b(?:with|and|roast|roasted|grilled|seared|smoked|braised|baked|poached|glazed|cured|stuffed|whole|pan|slow|crispy?|beef|pork|lamb|veal|venison|chicken|duck|turkey|goose|rabbit|quail|salmon|cod|tuna|bass|sole|turbot|halibut|hake|trout|dory|mackerel|monkfish|plaice|grouper|snapper|eel|lobster|langoustines?|scallops?|oysters?|crab|prawns?|squid|octopus|fish|fillet|loin|steak|shoulder|belly|sausages?|bowl|station|platter|menu|kids|staff|live|yield|warm|salad|pie|soup|cake|sauce)\b|&")
_FOOD_AT_BAR = re.compile(r"soup|salad|quiche|toast|burger|sandwich|fries|wings|chicken|beef|pork|lamb|duck|salmon|tuna|prawn|fish|cheese|olives|nuts|cake|tart|bread|focaccia|bruschetta|croquette|arancini|slider|board|platter|risotto|pasta|egg|calamari|skewer|hummus|dip|taco|nacho")
_FISH = re.compile(r"\b(?:fish|salmon|cod|tuna|sole|bass|turbot|halibut|hake|trout|eel|roe|squid|octopus|crab|saltfish|bacalao|bacalhau)\b")
_MEAT = re.compile(r"\b(?:beef|pork|lamb|veal|venison|mutton|goat|steak|sausages?|liver|tripe|oxtail)\b")
# a collection's engraving stands for a dish only when it shows a way of cooking or serving, not one dish of that cuisine
_BROAD = {"wok", "potjie", "handi", "semi", "canteen", "bowlfood", "room", "tray", "teastand", "platedsweet", "tiered", "choco", "candy", "mochi", "ice", "cake", "eclair", "croissant",
          "bread", "boule", "seedloaf", "jar", "sauce", "marinade", "bones", "pickle", "kids", "quenelle", "vegplate", "dietplate", "puree", "picnic", "punch", "shaker", "jug", "teapot", "canape", "tapas",
          "churn", "cheese", "terrine", "ham", "knife", "smoker", "grill", "leaf", "soup", "pasta", "noodle", "steamer", "nigiri", "robata", "hotpot", "herb"}


def dish_pic(title, desc, folder, lines, products, diet, icons):
    """The engraving of a card page on the site. icons: collection -> its engraving."""
    k = dish_kind(title, folder, lines, products, diet)
    t, d = fold(title).replace("’", "'"), fold(desc).replace("’", "'")
    if k in ("coffee", "glass") or folder == "Zero-Proof & Hot Beverages":
        if not re.search("Drinks|Cocktail|Beverages", folder) and _FOOD_AT_BAR.search(t):
            k = dish_kind(re.sub("(?i)cocktail|punch", "", title), "", lines, products, diet)
        else:
            for s in (t, d):
                for p, r in _DRINKS:
                    if r.search(s): return p
            return "shaker" if folder in ("Batch Cocktails & Event Punches", "Bar & Lounge") else "jug" if k == "leaf" else k
    if folder == "Salads" and k in ("meat", "fish", "jar") or k in ("cheese", "egg") and re.search(r"\b(?:salad|slaw)\b", t): return "leaf"
    head = lambda x: _HEAD.split(x, maxsplit=1)[0].strip()
    # the descriptor translates a foreign title ("Fårikål · Norwegian Lamb & Cabbage Stew"); after an English one it lists garnishes
    says = [head(t)] + ([t] if k == "leaf" else []) + ([head(d), d.split(" · ")[0]] if k == "leaf" or k in ("meat", "fish", "pot", "jar") and not _ENGLISH.search(t) else [])
    for s in says:
        for p, r, kinds in _PICS:
            if (not kinds or k in kinds) and r.search(s): return p
    if k != "leaf": return k
    if diet == 0 and _FISH.search(t + " | " + head(d)): return "fish"
    if diet == 0 and _MEAT.search(t + " | " + head(d)): return "meat"
    for s in (head(t), head(d)):
        for p, r in _DRINKS:
            if re.search(r"\b(?:tea|coffee|drink|cocktail|punch|cooler|lemonade|infusion|latte|beer|cordial|espresso)$", s) and r.search(s): return p
    pic = icons.get(folder, "cloche")
    return pic if pic in _BROAD else "cloche"


def radio_chips(name, pairs, any_label):
    """A filter as one row of chips (radio buttons) instead of a native select: every choice visible, one tap.
    form.elements[name].value reads and sets it like a select, so the search script needs no change."""
    opts = [("", any_label)] + list(pairs)
    return "".join(f'<label><input type="radio" name="{name}" value="{v}"{" checked" if v == "" else ""}>{n}</label>' for v, n in opts)


LOOK_CSS = r"""
/* wordmark: Archivo condensed, the same letters as the app, icon and store graphics */
@font-face{font-family:"Toque Mark";src:url(MARK_FONT) format("woff2");font-weight:500 800;font-display:swap}
:root{--head:Plex,Inter,system-ui,sans-serif;--mark:"Toque Mark",Plex,system-ui,sans-serif;--bg:#EBEDEF;--surface:#F6F7F8;--ink:#1A1C1F;--ink2:#363A40;--muted:#5A5F66;--line:#CCD1D6;--acc:#B23A0A;--accs:#FDEEE5;--r:12px;
--ticket:#FFFFFF;--t-rule:#B9BEC4;--alg:#A3231B;--graph:#1A1C1F;--eng-f:none}
@media (prefers-color-scheme:dark){:root{--bg:#131210;--surface:#1C1B18;--ink:#EEEAE2;--ink2:#CFCAC0;--muted:#9A958B;--line:#36332D;--acc:#FF7A33;--accs:#3A2014;
--ticket:#E8E9EA;--alg:#FF8F7A;--graph:#25231F;--eng-f:brightness(.92)}}
/* condensed headings (Plex at 75% width), Plex for reading, as in the app */
p,li{text-wrap:pretty}h1,h2,h3{text-wrap:balance}::placeholder{color:var(--muted);opacity:1}
h1,h2,.cgh{font-family:var(--head);font-stretch:75%;font-weight:700;letter-spacing:-.01em}
h1{font-size:clamp(34px,5.4vw,52px);line-height:1.02}h2{font-size:26px;line-height:1.08}.grp h2{font-size:22px}
.hero h1{font-family:var(--head);font-stretch:75%;font-size:clamp(46px,7.2vw,78px);line-height:.96;letter-spacing:-.008em}
.hero h1 .kick{font-family:var(--num)}
.logo{font:800 25px/1 var(--mark);letter-spacing:-.01em}.logo i{width:9px;height:9px;box-shadow:none}
@media(max-width:600px){.logo{font-size:22px}}
header.top{background:var(--bg);border-bottom:1px solid var(--line)}
footer{background:transparent;border-top:1.5px solid var(--ink)}
/* one container width on every page (was 1040 for text pages, 1200 for lists): text keeps its own measure */
.w{max-width:1200px}
.lead{max-width:62ch}
/* flat surfaces: a hairline, no floating shadows */
.card{box-shadow:none}
.paper{box-shadow:none;background:var(--ticket);border-color:var(--line)}
@media (prefers-color-scheme:dark){.paper{background:var(--surface);border-color:var(--line)}}
/* the dark blocks are warm graphite, not blue-black */
.hero{background:var(--graph)}
@media (prefers-color-scheme:dark){.cta{background:var(--graph)}.cta .enq input,.cta .enq select,.cta .enq textarea{background:#131210}}
/* the card page head is a kitchen ticket: paper in both themes, serial line, torn bottom edge */
.rh{position:relative;background:var(--ticket);color:#1A1C1F;color-scheme:light;border:0;border-radius:3px 3px 0 0;margin:14px 0 22px;
box-shadow:0 1px 0 rgba(28,27,24,.06),0 12px 26px -16px rgba(28,27,24,.45);
--ink:#1A1C1F;--ink2:#363A40;--muted:#5A5F66;--line:#D6D9DD;--surface:#FFFFFF;--acc:#B23A0A;--accs:#FDEEE5;--alg:#A3231B;--eng-f:none}
.rh::after{content:"";position:absolute;left:0;right:0;bottom:-7px;height:8px;background:radial-gradient(circle at 6px 8px,transparent 5px,var(--ticket) 5.5px) 0 0/12px 8px repeat-x}
.rh .ser{border-bottom:1px dashed var(--t-rule);padding-bottom:10px;margin-bottom:4px;color:#5A5F66}
.rh h1{font-size:clamp(34px,5vw,50px)}
.rh .rhi{background:#EEF0F2;border-radius:50%;padding:8px;filter:none}
/* allergens: one strip, the EU number and the word, a warning colour that is not the brand orange */
span.chip.al{background:transparent;border:0;color:var(--alg);box-shadow:inset 0 0 0 1.5px var(--alg);border-radius:4px;padding:3px 10px;font-weight:600}
span.chip.al b{font:700 12px var(--num);margin-right:3px}
/* one chip shape */
.chip,.jump a,.gl a,.sf .alg label,.pre button{border-radius:6px}
/* engravings: no light disc in the dark, the same picture a touch dimmer (never inverted) */
@media (prefers-color-scheme:dark){.ico{background:transparent;padding:0;border-radius:0;filter:var(--eng-f)}}
/* lists are ruled sheets: a firm rule on top, a hairline under each line */
ul.list{gap:0 28px;border-top:1.5px solid var(--ink)}
ul.list a{background:transparent;border:0;border-bottom:1px solid var(--line);border-radius:0;padding:12px 2px}
ul.list a:hover{text-decoration:none;color:var(--acc)}
@media(max-width:600px){ul.list{border:0;border-top:1.5px solid var(--ink);border-radius:0;background:transparent;overflow:visible}ul.list a{border-top:0;padding:11px 2px}.lmore{border-radius:6px}}
/* tools: one ruled sheet in three columns, the engraving beside each name */
.grid.tools{gap:0 28px;border-top:1.5px solid var(--ink)}
.grid.tools .card{background:transparent;border:0;border-bottom:1px solid var(--line);border-radius:0;padding:14px 2px;display:flex;gap:14px;align-items:flex-start}
.grid.tools .card .ico{width:56px;height:56px;flex:none}
.grid.tools .card b{display:block;font-size:17px;color:var(--ink)}.grid.tools .card small{display:block;color:var(--muted);font-size:14px;line-height:1.45;margin-top:2px}
.grid.tools .card:hover{text-decoration:none}.grid.tools .card:hover b{color:var(--acc)}
@media(min-width:980px){.grid.tools{grid-template-columns:repeat(3,1fr)}}
/* app page: the three ways in as one ruled sheet */
ol.ways{list-style:none;padding:0;margin:22px 0 8px;border-top:1.5px solid var(--ink);display:grid;gap:0 32px}
@media(min-width:860px){ol.ways{grid-template-columns:repeat(3,1fr)}}
ol.ways>li{border-bottom:1px solid var(--line);padding:18px 0 20px}
ol.ways .wn{font:700 12px var(--num);letter-spacing:.08em;text-transform:uppercase;color:var(--muted);margin:0}
ol.ways h2{margin:6px 0 8px;font-size:28px}ol.ways p{margin:0 0 14px;color:var(--ink2)}
/* search: filters as chips, every choice in sight */
.sf{background:transparent;border:0;border-top:1.5px solid var(--ink);border-radius:0;padding:16px 0 0;grid-template-columns:1fr}
.sf .alg label{min-height:40px;border-radius:6px}
.sf .alg label:has(input[type=radio]:checked){background:var(--ink);border-color:var(--ink);color:var(--bg)}
.sf .alg input[type=radio]{position:absolute;opacity:0;width:1px;height:1px}
.sf .alg label:has(input:focus-visible){outline:3px solid var(--acc);outline-offset:2px}

""".replace("MARK_FONT", _MARK)
