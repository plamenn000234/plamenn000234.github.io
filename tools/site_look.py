"""New look "Steel and paper" (deep design analysis 10.12.2026, variant A chosen by Plamen): the site in the same
system as app 3.0. Neutral steel ground (no cream, 13.12), paper tickets with a serial and a torn edge, condensed headings (Archivo cut to
width 72, OFL, files in tools/site-data/fonts), ruled lists instead of a white box per row, allergens as an outlined strip
with the EU number, engravings without discs in the dark theme, one container width.

LOOK_CSS goes last in s.css. dish_pic() is the picture of a card page; dish_kind() is the app's dishType (app/src/core/catalog.ts) in Python, so a card page shows
the dish (Beef Wellington: the meat engraving), not its collection's picture (a champagne bottle for Festive & Holidays)."""
import base64
import json
import os
import re
import unicodedata

FONTS = ("LICENSE-archivo.txt", "LICENSE-caveat.txt", "caveat-600.woff2")  # Archivo is the wordmark only; text and headings use IBM Plex Sans from app/public/fonts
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
# Drawings of one dish each (30.12.2026, made for the home recipes): asked first, by the dish's own name. A row: picture, words, words
# that rule it out. What looks the same on the plate may share a drawing (a veal blanquette is not a beef stew, so it does not).
_MEATLESS = r"vegan|vegetarian|meatless|mushroom|lentil|tofu|tempeh|soya?|jackfruit|aubergine|eggplant|chickpea|bean|vegetable"
_SEA = r"fish|salmon|cod|tuna|prawn|shrimp|seafood|crab|lobster|squid|haddock|monkfish"
_ONE = [(p, re.compile(r"(?<![a-z])(?:" + w + r")(?:e?s)?(?![a-z])"), re.compile(r"(?<![a-z])(?:" + x + r")(?:e?s)?(?![a-z])") if x else None) for p, w, x in (
    # baked sweets
    ("basquecheesecake", r"basque (?:burnt )?cheesecake|burnt cheesecake|tarta de queso", ""), ("cheesecake", r"cheesecake|sernik", "brownie|savoury|cupcake|dome"),
    ("tiramisu", r"tirami ?su", ""), ("carrotcake", r"carrot cake", ""), ("brownies", r"brownie", "waffle|blondie|parfait|semifreddo|cookie"), ("bananabread", r"banana bread|banana loaf", "french toast"),
    ("barabrith", r"bara brith|tea loaf|barmbrack", ""), ("parkin", r"parkin|sticky gingerbread|ginger cake|sticky toffee pudding", ""), ("lemonloaf", r"lemon drizzle[a-z ]*|lemon loaf", ""),
    ("lemontart", r"lemon tart|tarte au citron|crostata al limone", "meringue|meringu[a-z]*"), ("santiago", r"tarta de santiago|almond cake", "kalb el louz|semolina"), ("polentacake", r"[a-z ,&]*polenta cake", ""),
    ("applecake", r"apple cake|torta di mele|apfelkuchen|szarlotka|jablecznik|apple tart|tarte aux pommes|tarte tatin", "beetroot|radicchio|shallot|goat.*|onion"), ("orangespicecake", r"gugelhupf|marmorgugelhupf|bundt cake|bundt|kugelhopf|fanouropita|marmorkuchen", ""),
    ("kladdkaka", r"kladdkaka", ""), ("flourlesscake", r"sachertorte|flourless chocolate cake|torta caprese|chocolate torte|devil's food cake|chocolate fudge cake|gateau au chocolat|reine de saba", ""),
    ("orangecake", r"orange cake|portokalopita|citrus almond cake", ""), ("pumpkinpie", r"pumpkin pie|sweet potato pie", ""), ("peachcobbler", r"cobbler", "savoury|beef|ale"),
    ("applecrumble", r"apple crumble|apple crisp|rhubarb crumble|crumble", "savoury|topping|plum|cherry|berry|blackberry|blueberry|cheese|root|sweet potato|pistachio|soil|chocolate|square|vegetable|lentil"), ("plumcrumble", r"(?:plum|cherry|blackberry|blueberry|berry)[a-z &]* crumble", ""),
    ("breadpudding", r"bread (?:&|and) butter pudding|bread pudding|kopfenschlupfer|capirotada|scheiterhaufen", ""), ("cinnamonrolls", r"cinnamon (?:roll|swirl bun|bun|swirl)|kanelbull[a-z]*|kanelsnegl[a-z]*|korvapuust[a-z]*|zimtschnecke[a-z]*", ""),
    ("choccookies", r"choc(?:olate)?[- ]chip cookie|chocolate chunk cookie", ""), ("oatcookies", r"oat(?:meal)?[a-z &]* cookie|anzac[a-z ]*", ""), ("flapjacks", r"flapjack", ""), ("cantucci", r"cantucc[a-z]*|biscotti|twice-baked almond[a-z ]*", "croissant|chocolate"),
    ("gfmuffins", r"[a-z &]*blueberry muffin|lemon muffin", ""), ("cheesemuffins", r"(?:savoury|cheese|cheddar|feta|courgette|spinach)[a-z &,]* muffin", "egg"), ("carrotmuffins", r"(?:carrot|apple|bran|morning glory|banana|pumpkin)[a-z &,]* muffin|muffin", "english|egg|sausage|breakfast|chocolate|corn|cruffin"),
    ("energyballs", r"energy (?:ball|bite)|protein ball|bliss ball|date balls?", ""), ("peanutbars", r"(?:energy|granola|protein|cereal|muesli|date|oat|flapjack)[a-z &-]* bars?", ""), ("oatballs", r"chokladboll[a-z]*|havregrynskugl[a-z]*|rum balls?|rumkugeln", ""),
    ("choccookies", r"(?:choc|chocolate|chunk|matcha|pecan|hazelnut|walnut|peanut butter|macadamia|new york)[a-z &-]* cookie", "sugar|gingerbread|almond|shortbread|butter|christmas|savoury|cheese|crumb|icing|royal|macaroon|lace|spider|mummy|soil|sandwich"),
    # spoon sweets
    ("cremecaramel", r"creme caramel|flan de[a-z ]*|flan|pudim[a-z ]*|rozata|creme renversee|crema volteada|quesillo|caramel custard|leche flan", "savoury|parmesan|ring|patissier|cauliflower|chickpea|liver|sformato|karantika|far breton"), ("pannacotta", r"panna cotta|pannacotta", "savoury|parmesan|goat|asparagus|cauliflower|gorgonzola|pea"),
    ("posset", r"posset|syllabub|fruit fool|[a-z]+ fool|lemon pots?", ""), ("tofumousse", r"chocolate mousse[a-z ]*|mousse au chocolat|chocolate pots?|petits? pots? de creme", "cake|entremet|dome|torte|white|slice"),
    ("bakedapples", r"baked apple|bratapfel", ""), ("stewedapples", r"stewed apple|apple compote|apple sauce", "latke|gouda|roll|roast pork"), ("berrycompote", r"[a-z &]*(?:berry|berries|cherry|blueberry|blackcurrant)[a-z &]* compote", "ice cream|camembert"),
    ("crepes", r"crepe|crespelle|palacink[a-z]*|palatschinken|palacsint[a-z]*|nalesniki|clatite|naleśniki|blini?|blin[iy]|blinchiki", "cake|paper|paste|canape|suzette|dosa|jianbing|mhajeb"), ("granola", r"granola", "bar|porridge|parfait|savoury"), ("bircher", r"bircher[a-z ]*|muesli", "bar"),
    ("overnight", r"overnight oats?|yogh?urt parfait|granola (?:pot|parfait)|breakfast parfait", ""), ("chiapots", r"chia(?: [a-z &]*)?", "cracker|dressing|bread|jam"), ("bakedoats", r"baked oat(?:s|meal)", ""), ("quinoaporridge", r"porridge|oatmeal|quinoa porridge|semolina porridge|rice porridge|milk rice", "savoury|cookie|congee|bar|cornmeal|halim|lamb|chicken|millet|elarji|banosh|pie|vegetable|mung bean|green|beer|okayu|kaiseki[a-z ]*|arroz caldo|harissa|wheat|chocolate|coconut milk rice"),
    # breakfast and eggs
    ("shakshuka", r"shak?shuka|menemen|huevos rancheros|uova in purgatorio|eggs in purgatory|ojja", ""), ("tortilla", r"tortilla (?:espanola|de patatas?)|spanish (?:potato )?omelette|spanish tortilla|frittata|frittata di[a-z ]*", "pasta"),
    ("eggmuffins", r"egg (?:muffin|bite|cup)", "english"), ("eggbake", r"egg bake|baked eggs?|strata|breakfast casserole", ""), ("eggsalad", r"egg (?:salad|mayo[a-z]*) ?(?:sandwich[a-z]*|toast)?|egg (?:&|and) cress[a-z ]*", ""),
    ("tofuscramble", r"tofu scramble|scrambled tofu", ""), ("burritos", r"(?:breakfast )?burrito", "bowl"), ("breakfastbeans", r"baked beans|beans on toast", "gigantes|greek|boston|clay"), ("bostonbeans", r"boston baked beans|bbq beans|cowboy beans", ""), ("fulmedames", r"ful(?: medames?| mudammas)?|foul medames?|foul", ""),
    # pies, quiches, parcels
    ("quiche", r"quiche lorraine|quiche|flamiche|onion tart|zwiebelkuchen", "asparagus|leek|mini|canape|pissaladiere|goat.*"), ("asparagusquiche", r"asparagus[a-z ,&]*(?:quiche|tart)", ""), ("leektart", r"leek[a-z ,&']*(?:tart|quiche)|flamiche", "mini|canape"), ("pasqualina", r"torta pasqualina|easter pie", ""),
    ("spinachfilo", r"spanakopita|spanakotiropita|tiropita|spinach (?:&|and) feta[a-z ]*(?:pie|filo)?|hortopita|zelnik|spinach pie|filo pie|greek cheese pie", "triangle|salad|muffin|stuffed|ravioli|custard|apple|pumpkin|bougatsa[a-z ]*|galaktoboureko|milk|milopita|mlechna[a-z ]*|pita sa jabukama|tikvenik|gozleme"), ("minceborek", r"su boregi|tray borek|minced?[a-z ]* borek|kiymali borek[a-z ]*|burek|mesnik|borek|bourek", "cigar|sigara|cheese|spinach|potato|sweet|laz|su|custard|feta"),
    ("shepherdspie", r"shepherd'?s pie", _MEATLESS), ("cottage", r"cottage pie|hachis parmentier|pastel de papa|parmentier", _MEATLESS + "|duck confit|potage"), ("lentilpie", r"(?:lentil|vegan|vegetarian|mushroom)[a-z &,]* shepherd'?s pie|(?:lentil|vegan)[a-z &,]* cottage pie", ""), ("fishpie", r"fish(?:erman'?s)? pie", "bowl"),
    ("chickenpie", r"chicken[a-z &,]* (?:pot )?pie", "hand|mini|choclo"), ("turkeypie", r"(?:turkey|game|ham|steak|beef|rabbit|venison)[a-z &,]* pie|pot pie", "cottage|shepherd|mince|raised|pork|cold|hand|mini|phaley|tibetan|root|stilton"), ("pasties", r"(?:cornish )?past(?:y|ies)|hand pie", "sweet|fruit"), ("sausagerolls", r"sausage rolls?", "vegan|vegetarian|mushroom"),
    # pasta
    ("lasagne", r"lasagn[ae][a-z ]*", _MEATLESS + "|" + _SEA + "|spinach|ricotta|roast|squash|pumpkin|courgette|pesto|pastelon|plantain"), ("funghi", r"mushroom[a-z ,&]* lasagn[ae]|lasagn[ae] ai funghi", ""), ("squashlasagne", r"(?:squash|pumpkin)[a-z ,&]* lasagn[ae]", ""), ("veglasagne", r"(?:vegetable|vegetarian|vegan|spinach|courgette|aubergine)[a-z ,&]* lasagn[ae]", ""),
    ("cannelloni", r"cannelloni[a-z ]*|manicotti", "meat|beef|veal|seafood|tofu|vegan|crab"), ("bolognese", r"(?:spaghetti|tagliatelle|pasta)?(?: alla| al)? ?(?:bolognese|ragu)(?: bolognese| alla bolognese)?", _MEATLESS + "|" + _SEA + "|sauce|duck|boar|rabbit|white|lamb|goat|hare|mare|funghi|lenticchie|venison|sloppy joe|genovese"),
    ("pastitsio", r"pastitsio|maqarona bil bechamel|macarona bechamel|timpana", "besamel"), ("maccheese", r"mac(?:aroni)? (?:&|and|n) cheese|macaroni cheese|kasespatzle", ""), ("gnocchibake", r"gnocchi alla sorrentina|baked gnocchi|gnocchi bake", ""), ("pennebake", r"pasta al forno|baked (?:ziti|penne|rigatoni|pasta)|(?:ziti|penne) bake|pasta bake", _SEA),
    ("giouvetsi", r"gi?ou?vetsi|yiouvetsi|youvetsi", _SEA), ("pastaceci", r"pasta (?:e|con|&) (?:ceci|fagioli|lenticchie)|ciceri e tria", ""), ("peanutnoodles", r"peanut noodles?|dan dan noodles?|sesame noodles?|satay noodles?", ""), ("parmigiana", r"(?:aubergine|eggplant|melanzane)[a-z ]* (?:alla )?parmigiana|parmigiana di melanzane|parmigiana", "chicken|veal|courgette|cotoletta|pizza|asparag[a-z]*"),
    # aubergine, peppers, gratins
    ("lentilmoussaka", r"(?:lentil|vegetarian|vegetable|vegan|mushroom)[a-z &]* moussaka", ""), ("moussaka", r"[a-z]*mous?sakas?|musaka", "vegetable|chickpea|lebanese"), ("imambayildi", r"imam bayildi|karniyarik|papoutsakia|stuffed aubergine|berenjenas rellenas", ""), ("involtini", r"involtini di melanzane|aubergine (?:rolls?|involtini)", ""),
    ("babaganoush", r"baba ?gh?anou[sj]h?|moutabal|mutabb?al|melitzanosalata|kyopolou|zacusca|aubergine caviar", "koosa|shamandar|beetroot|courgette"), ("muhammara", r"muhammara|ajvar|lutenitsa|ljutenica", ""), ("ratatouille", r"ratatouille|confit byaldi|tian|briam|tiella", "sauce|prawn|crab|tiella[a-z ]*|avocado"), ("caponata", r"caponata", ""),
    ("toltott", r"toltott paprika|stuffed peppers?|punjene paprike|papriky plnene|gemista|yemista|ardei umpluti|biber dolmasi|dolma biber", "quinoa|rice|cheese|cod|tuna|jalapeno|bean"), ("quinoapeppers", r"(?:quinoa|vegan|vegetarian|rice|bean)[a-z ,&-]*stuffed peppers?|stuffed peppers?", "cheese|cod|tuna|jalapeno|piquillo|mini|canape"),
    ("cauliflowercheese", r"cauliflower cheese|cauliflower gratin|chou-fleur[a-z ]*", ""), ("mushroomgratin", r"gratin dauphinois|dauphinoise(?: potato(?:es)?)?|potato gratin|potatoes? dauphinoise|pommes dauphinoise|janssons? [a-z]*|scalloped potatoes?|gratin savoyard|rakott krumpli|boureki", ""), ("laxpudding", r"laxpudding|lohilaatikko|salmon (?:&|and) potato bake", ""), ("fishgratin", r"fish gratin|seafood gratin|fiskegrateng|cod gratin", ""),
    # soups
    ("onionsoup", r"(?:french )?onion soup|soupe a l'oignon[a-z ]*", ""), ("minestrone", r"minestrone", ""), ("pistou", r"soupe au pistou|pistou soup", ""), ("ribollita", r"ribollita|acquacotta", ""), ("borscht", r"borscht?|borshch|barszcz", "white|green|bialy|cold"), ("gulyas", r"gulyas(?:leves)?|goulash soup|gulaschsuppe", ""),
    ("carrotsoup", r"carrot[a-z ,&]* soup|cream of carrot|sweet potato[a-z ,&]* soup", ""), ("pumpkin", r"(?:pumpkin|squash|butternut)[a-z ,&]* (?:soup|veloute)|kurbissuppe|kurbiscremesuppe", ""), ("tomatosoup", r"(?:roasted )?tomato[a-z ,&]* soup|cream of tomato|salmorejo|zupa pomidorowa", "lentil|bean|rasam|fish|egg|crab|noodle|rabbit|chickpea"),
    ("redlentil", r"red lentil soup|mercimek corbasi|ezogelin[a-z ]*|shorbat adas|shorbet adas|lentil shorba|lentil soup", "greek|green|brown|puy|bacon|sausage|linsensuppe"), ("lentil", r"fakes(?: soupa)?|linsensuppe|(?:green|brown|puy|greek)[a-z ]* lentil soup|zuppa di lenticchie|lentil soup", "salat[a-z]*|salad"),
    ("chowder", r"(?:sweet)?corn[a-z ,&]* chowder", "haddock"), ("haddockchowder", r"(?:smoked )?haddock chowder|cullen skink|clam chowder|new england[a-z ]* chowder|seafood chowder|fish chowder|chowder", "camarones|manhattan|sweetcorn"), ("lohikeitto", r"lohikeitto|salmon soup", ""), ("leek", r"leek (?:&|and) potato soup|vichyssoise|potage parmentier|potato (?:&|and) leek soup|porrusalda|[a-z ,&]*potato soup", "canape|sweet potato"),
    ("broccolisoup", r"broccoli[a-z ,&]* (?:soup|veloute)|mushroom[a-z ,&]* (?:soup|veloute)|cream of (?:broccoli|mushroom)|zupa grzybowa", ""), ("kartoffelsuppe", r"kartoffelsuppe|bramboracka|ajiaco[a-z ]*", ""), ("splitpea", r"split pea[a-z ,&]* soup|erwtensoep|erbsensuppe|snert|artsoppa|grochowka|pea (?:&|and) ham soup", ""),
    ("beefbarley", r"scotch broth|(?:beef|lamb|mutton)[a-z ,&]* barley[a-z ]*|lamb broth|krupnik|cawl|sodd", "stock|jelly"), ("chickennoodle", r"chicken noodle soup|chicken soup|rosol|supa de pui|tavuk corbasi|sopa de fideo|caldo de pollo|canja[a-z ]*|kotosoupa|huhnersuppe|nudelsuppe", "stock|coconut|thai|corn"),
    ("chickenbarley", r"chicken[a-z ,&]* barley soup", ""), ("harira", r"harira|chorba frik", ""), ("peanutsoup", r"(?:peanut|groundnut) soup|maafe|mafe|domoda", ""), ("fasolada", r"fasol(?:ada|akia soupa)|pasulj|bob chorba|white bean soup|bean soup|zuppa di fagioli|babgulyas|bableves", "black|busecca|tripe|green bean|supa ot zelen[a-z ]*"), ("blackbean", r"black bean soup|sopa negra", ""),
    ("whitebean", r"(?:tuscan|cannellini)[a-z ]* bean soup", ""), ("butterbean", r"butter bean soup", ""), ("shchi", r"shchi|kapustnyak|kapusniak|sauerkraut soup|kapustnica|cabbage soup", ""), ("cornsoup", r"(?:sweet)?corn soup|cream of corn", "crab|chicken|egg|bean"), ("lentilbacon", r"lentil[a-z ,&]*bacon soup", ""), ("kimchijjigae", r"kimchi[- ]?jjigae|[a-z-]*[- ]?jjigae|sundubu[a-z -]*", ""),
    # stews of the world
    ("coqauvin", r"coq au vin", ""), ("mushroombourguignon", r"mushroom[a-z ]* bourguignonn?e?|boeuf bourguignon|beef bourguignonn?e?|bourguignon", "fondue|sauce"), ("daube", r"daube[a-z ]*|boeuf en daube|peposo[a-z ]*", _SEA), ("navarin", r"navarin[a-z ]*", _SEA), ("stroganoff", r"stroganoff?|stroganov", _MEATLESS + "|" + _SEA),
    ("goulash", r"(?:beef |rinds|czech beef |hovezi )?(?:goulash|gulasch|gulas|gulash|porkolt|pastirsky gulas)", _MEATLESS + "|" + _SEA + "|soup|chicken|placek|pancake|potato"), ("irishstew", r"irish stew|lancashire hotpot|farikal|lamb hotpot|lobscouse", ""), ("ale", r"(?:beef|steak)[a-z &,]* (?:ale|guinness|stout)[a-z ]*|carbonn?ades?[a-z ]*|stoofvlees|stoverij", "pie|pudding"),
    ("stifado", r"stifado", _MEATLESS + "|octopus|" + _SEA), ("mushroomstifado", r"mushroom stifado", ""), ("pfeffer", r"pfefferpotthast|sauerbraten", ""), ("galbijjim", r"galbi[- ]?jjim|jokbal|dongpo[a-z ]*|hong shao rou|red[- ]braised pork[a-z ]*", ""), ("bokho", r"bo kho", ""), ("ropa", r"ropa vieja", ""), ("gumbo", r"gumbo", "seafood|z'herbes"),
    ("chilli", r"chill?i con carne|(?:^|.*\b(?:red|beef|texas|turkey|venison|steak|cincinnati)) chill?i$", "sakay|sambal|nacho[a-z ]*|paste" + "|" + _MEATLESS + "|oil|sauce|crab|paste|salt|jam|crisp|relish|salsa|butter|powder|cheese|squid|prawn|lime|glaze"), ("beanchilli", r"chill?i (?:sin|non) carne|(?:bean|vegan|vegetarian|vegetable|lentil|jackfruit)[a-z ,&]* chill?i", "oil|sauce|paste"), ("brunswick", r"brunswick stew|burgoo", ""),
    ("porkbeans", r"fabada[a-z ]*|cassoulet|olla podrida|pork (?:&|and) beans?", ""), ("transmontana", r"feijoada[a-z ]*", "marisco|seafood|amendoim|peanut"), ("porotos", r"porotos[a-z ]*", ""), ("lentejas", r"lentejas[a-z ]*", ""), ("leshta", r"leshta|lentil stew", ""), ("prebranac", r"prebranac|tavce gravce|tavche gravche", ""), ("gigantes", r"gigantes[a-z ]*", ""), ("revithada", r"revith(?:ada|ia)[a-z ]*", "balls|keftedes"), ("sausagebeans", r"sausage[a-z ,&]*(?:bean|lentil)[a-z ]*(?:stew|pot|casserole)?|saucisses? aux lentilles", "roll|sandwich|breakfast"),
    ("lambtagine", r"(?:lamb|mutton|beef)[a-z ,&]* (?:tagine|tajine)", ""), ("haketagine", r"(?:fish|hake|monkfish|cod|sardine)[a-z ,&]* (?:tagine|tajine)", ""), ("squashtagine", r"(?:vegetable|squash|chickpea|pumpkin|root vegetable)[a-z ,&]* (?:tagine|tajine)", "chicken"), ("chickentagine", r"chicken (?:&|and) chickpea tagine", ""), ("lemonchicken", r"(?:chicken|poulet|djaj|djej)[a-z ,&']*(?:tagine|tajine|preserved lemon)[a-z ]*", ""), ("chickentagine", r"chicken[a-z ,&]* (?:tagine|tajine)", ""),
    ("chraime", r"chraime|chreime|hraime", ""), ("testikebab", r"testi kebab[a-z]*|guvec", "prawn|karides"), ("taskebap", r"tas kebab[a-z]*|tas kebap[a-z]*", ""), ("tavuksote", r"tavuk sote", ""), ("kavarma", r"[a-z ]*kavarma", "vegetable|mushroom"), ("vegkavarma", r"(?:vegetable|mushroom)[a-z ]* kavarma", ""), ("ostri", r"ostri|chashushuli", ""), ("githeri", r"githeri", ""), ("kedjenou", r"kedjenou", ""), ("maghmour", r"maghmour|lebanese moussaka", ""), ("misirwat", r"misir wat|misir wot|yemisir[a-z ]*|kik alicha", ""),
    ("chilindron", r"[a-z ]*chilindron", ""), ("marmitako", r"marmitako", ""), ("potajecod", r"potaje de vigilia|potaje[a-z ]*garbanzos[a-z ]*|garbanzos con espinacas", ""), ("brownstew", r"brown stew chicken", ""), ("afritada", r"afritada", ""), ("caldereta", r"(?:beef )?caldereta|kaldereta|menudo", "fish|lobster|langosta"), ("ginataang", r"ginataang[a-z ]*", ""), ("dakbokkeum", r"dak[- ]?bokkeum(?:tang)?|dakdoritang", ""), ("chikuzenni", r"chikuzenni|nishime|nikujaga", ""),
    ("hunter", r"pollo alla cacciatora|chicken cacciatore|poulet chasseur|hunter'?s chicken|chicken chasseur", ""), ("moutarde", r"(?:poulet|lapin|chicken|rabbit)[a-z ]*(?:moutarde|dijonnaise|mustard(?: cream)?(?: sauce)?)", "marinade|salad|sandwich"), ("tarragonchicken", r"poulet a l'estragon|tarragon chicken|chicken tarragon", ""), ("piripiri", r"(?:chicken |frango )?(?:piri[- ]?piri|peri[- ]?peri)(?: chicken)?|frango (?:assado|no churrasco)[a-z ]*|pollo a la brasa|peri peri chicken", "sauce|prawn|marinade|oil|salt|wings|fries|cauliflower|liver|prego|steak"),
    # curries
    ("butterchicken", r"butter chicken|murgh makhani|chicken tikka masala|tikka masala", "paneer|sauce|pizza|paste"), ("korma", r"(?:chicken |lamb )?korma|qorma|murgh korma", "vegetable|navratan|paneer|paste"), ("vindaloo", r"vindaloo|vindalho", "paste"), ("madras", r"madras[a-z ]*", "powder|paste|vegetable|coffee"), ("roganjosh", r"rogan josh", "paste"), ("dhansak", r"dhansak", ""), ("keema", r"keema[a-z ]*|qeema[a-z ]*|kheema[a-z ]*", "naan|samosa|pav|paratha"),
    ("greencurry", r"(?:thai )?green curry|gaeng keow wan[a-z ]*|kaeng khiao wan[a-z ]*", "paste"), ("massaman", r"massaman[a-z ]*", "paste"), ("rendang", r"rendang", "paste"), ("japanesecurry", r"japanese[a-z ]* curry|kare raisu|curry rice|katsu curry", "roux|udon"), ("hunglay", r"(?:gaeng )?hung ?lay[a-z ]*|hang le[a-z ]*", ""), ("sayurlodeh", r"sayur lodeh", ""), ("bengalifish", r"macher jhol|machh?er[a-z ]*|(?:bengali|goan|kerala|fish)[a-z ]* fish curry|fish curry|fish moilee", "khanom|amok|noodle"), ("jamaicalamb", r"curry goat|goat curry|lamb curry|mutton curry|jamaican curry[a-z ]*", ""),
    ("matarpaneer", r"[a-z]* ?paneer(?: makhani| butter masala)?|paneer[a-z ]*", "tikka|skewer|naan|samosa|wrap|salad|pakora|cheese|house|fresh|palak|saag|bhurji|kofta|korma"), ("chana", r"chana masala|chole|chhole|channa masala|chole bhature|chickpea masala|pindi chole", ""), ("rajma", r"rajma[a-z ]*", ""), ("aloogobi", r"aloo gobi|gobi masala|cauliflower curry", ""), ("dal", r"(?:[a-z]+ )?(?:dal|daal|dhal)(?: tadka| tarka| fry| makhani| palak| soup)?|tarka dal|parippu", "vada|cake|puri|dalma|dahi|dumpling|chutney|khichdi|dhokli|chilla|khichuri"), ("chickpeacurry", r"(?:chickpea|sweet potato)[a-z ,&]* curry", ""), ("chickencurry", r"(?:[a-z-]+ )?chicken curry|murgh[a-z ]*|kari ayam|cari poulet|kuku paka", "salad|sandwich|green|paste|coronation|pie|tikka|shorba|yakhni|broth"), ("turkeycurry", r"turkey curry", ""),
    # mince and sausages
    ("kottbullar", r"kottbullar|frikadeller|swedish meatball|kjottboller|lihapullat|konigsberger klopse", ""), ("kjottkaker", r"kjottkaker|salisbury steak|hamburg steak", ""), ("albondigas", r"albondigas[a-z ]*", _SEA), ("soutzoukakia", r"soutzoukakia|izmir kofte", ""), ("kufteta", r"kyufteta[a-z ]*", ""), ("dawoodbasha", r"dawood basha", ""), ("kaftatray", r"kafta bil sanieh|kofta bi(?:l|t)[a-z ]*|kafta[a-z ]*(?:tray|bake)", ""), ("turkeykofta", r"turkey kofta[a-z]*", ""), ("turkeyballs", r"(?:turkey|chicken) meatball|albondigas de pavo", "tsukune|skewer"),
    ("meatballs", r"meatball|polpette[a-z ]*|youvarlakia|kofta curry|boulettes?[a-z ]*", _MEATLESS + "|" + _SEA + "|soup|sub|turkey|chicken|canape|sandwich|sub"), ("lentilballs", r"(?:lentil|vegan|vegetarian|mushroom|chickpea|bean)[a-z &-]* meatball", ""), ("polpettone", r"polpettone[a-z ]*|rulo stefani", ""), ("meatloaf", r"meat ?loaf|hackbraten|falscher hase", _MEATLESS + "|leberkas[a-z]*"), ("nutroast", r"nut roast|lentil loaf|(?:vegan|vegetarian|lentil|nut) [a-z &]*loaf", "bread"), ("kohlrouladen", r"kohlrouladen|cabbage rolls?|golabki|holubtsi|golubtsy|sarmal?e?|kaldolmar|lahanodolmades|halupki|lahana dolmasi", "slaw|drob|beyti|yaprak|sardalya|vine lea[a-z]*|sardine"), ("mince", r"mince (?:&|and) tatties|savoury mince|picadillo[a-z ]*", "pie|taco|nogada|papa|arroz|croquette|rice"),
    # roasts, smoke, bread dishes
    ("charsiu", r"char siu[a-z ]*|cha siu[a-z ]*", "bao|bun|sauce|marinade|ramen|sou|puff|seitan"), ("pulledpork", r"pulled pork[a-z ]*|sloppy joe", "taco|nacho|bao|fries|mac|arepa|croquette|canape|shoulder|poutine"), ("brisket", r"(?:braised |beer-braised |pot[- ]roast(?:ed)? |beef |jewish )*brisket|pot roast", "smoked|texas|burnt|ramen|pho|bao|taco|sandwich|corned|salt|khashlama|master-stock|zharkoye|gorsh[a-z]*"), ("shawarma", r"(?:chicken |beef |lamb )?shawarma|doner(?: kebab)?|gyros?(?: pita)?", "bowl|plate|salad|spice|marinade|fries|sauce|cauliflower|mushroom|platter"), ("souvlaki", r"souvlaki[a-z ]*|kalamaki", "sauce|marinade|" + _SEA + "|marinada|halloumi"), ("teriyaki", r"salmon teriyaki|teriyaki salmon", ""), ("stickychicken", r"(?:bbq|barbecue|sticky)[a-z -]* chicken|chicken thighs? bbq", "wing|pizza|burger|salad|sandwich|wrap|taco|sticky rice|flatbread"), ("harissachicken", r"harissa[a-z ,&-]*chicken[a-z ]*", "wrap|salad"),
    ("falafel", r"falafel|ta'?amiya", "burger|wrap|canape"), ("enchiladas", r"enchilada", "sauce"), ("tinga", r"(?:chicken )?tinga[a-z ]*", "tostada"), ("halloumicouscous", r"halloumi[a-z ,&]*couscous[a-z ]*|couscous salad|harissa couscous", ""), ("bulgurpilaf", r"bulgur pilaf|bulgur pilavi|tomato bulgur", ""), ("barleysalad", r"(?:pearl )?barley salad", ""), ("lentilsalad", r"(?:[a-z]+ )?lentil[a-z ,&]* salad|salade de lentilles[a-z ]*", ""),
    ("imambayildi", r"aubergine boats?", ""),
    # names that say nothing to the rules below
    ("jug", r"jallab|sharbat|airyan|ayran|doogh|karkade|caribbean sorrel|qamar al[- ]?din|qamar el din|shrub soda|sekanjabin|infused water[a-z ]*|wellness shots?[a-z ]*|[a-z ]*kvass?|[a-z ]*protein shake|agua fresca", ""), ("wine", r"mulled (?:wine|cider)|vin brule[a-z ]*|greyana rakia", ""),
    ("coffee", r"golden milk|sahlab|hei(?:ss|s)e schokolade[a-z ]*|lumumba|bombardino|hot chocolate(?: station)?", "souffle|pot|tart"), ("ice", r"affogato|peche melba|halo[- ]halo|cranachan ice", ""),
    ("cheese", r"(?:baked |grilled )?taleggio[a-z ]*|provoleta|scamorza[a-z ]*|provola[a-z ]*|manouri psito|gorgonzola al cucchiaio|pecorino alla griglia[a-z ]*|smazeny syr|kashkaval pane|aged gouda", "gnocchi|sourdough|sandwich"),
    ("teastand", r"rugelach|shakarbura|kransekake|baci di dama|rousquilles|corn?ulete[a-z ]*|zimtsterne|hindbaersnitter|zserbo|melomakarona|obleas[a-z ]*|water biscuits?", ""), ("eclair", r"gougeres?", ""),
    ("bread", r"colomba pasquale|ros[ck][oa]n? de reyes|pulla|[a-z]* ?reindling|(?:universal )?croutons?|casatiello", ""), ("candy", r"churchkhela|sellou|coconut drops|kariokes|[a-z ]*popcorn|chak-chak", ""),
    ("oatballs", r"baursak|pisi|lalagia|zlabia|loukoumades|boortsog|castagnole|struffoli|sfenj|lokma|luqaimat|awameh", ""), ("pizza", r"sfincione[a-z ]*|panzerotti[a-z ]*", ""),
    ("taco", r"baleadas|tetelas", ""), ("rice", r"koshari|kushari", ""), ("bircher", r"acai bowl|smoothie bowl|pitaya bowl", ""), ("crunchychickpeas", r"[a-z ]*chaat|pani puri|fuchka|golgappa|bhel puri|sev puri|(?:spiced |roasted |crispy )*(?:chickpeas|nut (?:&|and) seed mix[a-z ]*)$", "salad|curry"),
    ("stewedapples", r"tufahij[ae]|ayva tatlisi|sous-vide quince|sous-vide (?:honey )?pear|honey-roast pear|(?:port-|wine-|vanilla-)?poached (?:pears?|apples?|quinces?)|poires? belle-helene", "stilton|parfait|tarte|tart"), ("berrycompote", r"rarorda lingon|kisiel|rode grod|rote grutze|rodgrod[a-z ]*", ""),
    ("jar", r"sladko ot [a-z]+|preserved lemons?|lyutenitsa[a-z -]*|chimichurri[a-z ]*|orange confit|chipotle mayo|zwetschgenroster", ""), ("dates", r"iftar dates|(?:stuffed |medjool )+dates?", "bacon"), ("churn", r"mast-o-khiar|labneh|skyr(?: pot)?|chongos zamoranos", "cheesecake|cake"),
    ("cornbread", r"[a-z]* ?cornbread|proja|mealie bread", ""), ("knife", r"mirepoix|matignon", ""), ("gyuvech", r"hohlioi[a-z ]*", ""), ("quenelle", r"black caviar service|[a-z ]*caviar service", ""), ("platedsweet", r"suspiro[a-z ]*", ""),
    ("cake", r"baku pakhlava|m'hancha|samsa tunisienne|gullac|trigona[a-z ]*", ""), ("sauce", r"(?:white, )?blond (?:&|and) brown roux|sugo finto|burro e salvia|beurre cafe de paris|beer batter", ""),
    ("dietplate", r"[a-z -]*meal protocol|religious (?:&|and) cultural diets[a-z ]*", ""), ("coffee", r"coffee (?:&|and) tea break[a-z ]*", ""),
    # bread by its shape, and what goes into it
    ("baguette", r"(?:sourdough |french |classic |tradition |rustic )*baguettes?(?: de tradition| tradition(?:nelle)?)?$|ficelles?$|pain d'epi|epi de ble|demi-baguettes?$", ""), ("seedloaf", r"rugbrod|(?:seeded|multiseed|multigrain|pumpkin seed|sunflower)[a-z ,&]*(?:loaf|bread|sourdough|rye)|vollkornbrot|pumpernickel|rye (?:sourdough|bread|loaf)", "crumb|crisp|cracker|toast|sandwich|bites?|gluten-free seeded cracker"),
    ("boule", r"[a-z0-9 ,&-]*sourdough(?: country loaf| boule| batard| loaf| bread)?$|pain de campagne|country loaf|levain[a-z ]*loaf", "rarebit|bruschetta[a-z ]*|panettone[a-z ]*|borodinsky|levain programme|crisp|crumb|toast|grilled|sandwich|pizza|starter|pancake|bagel|waffle|focaccia|discard"),
    ("picnic", r"[a-z ,'&-]*(?:finger )?sandwich(?:es)?$|[a-z ,&]*baguette$|trinidad doubles", "ice cream"), ("dumpling", r"(?:fresh |summer |spring )+rolls?|lumpia[a-z ]*|goi cuon|cha gio|nem ran", ""), ("crepes", r"[a-z ,&'-]*pancakes?$|[a-z ,&-]*hotcakes?$", "potato|chickpea|okonomiyaki|kimchi|mung|seafood|onion|scallion|uttapam|rosti|corn|pea|lentil|green|savoury|courgette"),
    # salads and bowls by what is in them
    ("olive", r"horiatiki[a-z ]*|greek salad|shopska[a-z ]*|dakos|village salad|ovcharska[a-z ]*|[a-z ,&]*feta (?:&|and) olive[a-z ]*", "bread|psomi|pita|dressing"), ("burrata", r"caprese[a-z ]*|[a-z ,&]*(?:burrata|mozzarella)[a-z ,&]* salad|(?:heritage |heirloom )?tomato (?:&|and) mozzarella[a-z ]*", "focaccia|sandwich|pasta|farro|panini|baguette"),
    ("barleysalad", r"[a-z ,&-]*(?:quinoa|farro|bulgur|freekeh|couscous|spelt|barley|wheat ?berry|buckwheat|grain)[a-z ,&]* salad|tabbouleh|taboule|kisir", "lentil"), ("lentilsalad", r"[a-z ,&-]*(?:lentil|bean|chickpea|pea)s?[a-z ,&]* salad", "green bean|noodle|potato|beef|chicken ham|tuna"),
    ("peanutnoodles", r"[a-z ,&-]*noodle salad|yum woon sen|bun (?:bo nam bo|thit nuong)", ""), ("eggsalad", r"salat olivier|olivier salad[a-z ]*|ensaladilla rusa|ensalada rusa|boeuf salad", ""),
    # sliced and rolled meat
    ("charsiu", r"(?:roast(?:ed)? |grilled |sous-vide |seared |lean |glazed |smoked )*(?:pork (?:tenderloin|fillet|loin)|duck breast|beef tagliata|tagliata[a-z ]*|roast beef|carre de porc|filet mignon de porc|magret[a-z ]*)", "french dip|bauru|smorrebrod|finger|salad|sandwich|roll|wellington|crown|katsu|tonkatsu|cutlet|canape|bao|rice|noodle|wrap|burger|toast|baguette|kebab|taco|rack|pie|carpaccio|steak|hash|bread|bun|schnitzel"),
    ("polpettone", r"rouladen?|rinderrouladen?|braciole[a-z ]*|bombette[a-z ]*|beef olives?|paupiettes?[a-z ]*|matambre[a-z ]*|porchetta[a-z ]*|rollata[a-z ]*", _SEA + "|sponge|cake|chocolate|swiss|cream|meringue|sandwich|cabbage|spinach"),
    # cakes by the slice
    ("flourlesscake", r"[a-z ,&-]*chocolate[a-z ,&]* (?:cake|torte|gateau)|gateau[a-z ]* chocolat|schokoladen[a-z]*|prinzregententorte|dobos[a-z ]*", "pancake|cheesecake|cupcake|sponge|roll|lava|molten|white|mousse|ice cream|petit"), ("lemonloaf", r"[a-z ,&]*(?:pound|loaf|tea|madeira) cake|cake au citron|quatre-quarts", "carrot|banana|ginger|fruit|chocolate"),
    ("orangecake", r"[a-z ,&-]*(?:orange|citrus|clementine|almond|olive oil|semolina|yogh?urt|honey|ricotta)[a-z ,&]* cake", "cheesecake|chocolate|carrot|cupcake|layer|ring|rice"),
    # plain stews and soups named by what is in them
    ("pizza", r"lahm[ao]j[ou][nu]?|lahmacun|lahm bi ajeen", ""), ("chicken", r"milanesa[a-z ]*", ""), ("springpeas", r"(?:spring |green )?peas? stew|arakas[a-z ]*|etli bezelye", "beef|lamb|pork|chicken|fish"), ("chickenveg", r"chicken (?:&|and) vegetable stew|chicken stew", "peanut|coconut"), ("turkeystew", r"turkey stew", ""),
    ("lambpeas", r"[a-z ,&-]*(?:lamb|mutton|kid|goat)[a-z ,&]* stew", "cabbage|okra|quince|bean|aubergine"), ("beefbeans", r"[a-z ,&-]*(?:beef|pork|lamb)[a-z ]* (?:&|and) beans?(?: stew)?|kuru fasulye|etli kuru fasulye", ""), ("barleystew", r"[a-z ,&-]*barley[a-z ,&]* (?:stew|casserole)", ""),
    ("daube", r"(?:low-sodium |slow-)?braised (?:beef|ox|venison|veal)(?: cheeks?| shin| short ribs?| chuck| blade| shank)?|(?:beef|ox|veal) cheeks?|[a-z ,&-]*beef[a-z ,&]* stew|brasato[a-z ]*|estouffade[a-z ]*|joues? de boeuf[a-z ]*", "peanut|coconut|bean|okra|potato|soy|korean|chinese|cassava|ramen|pie|canape|taco|pasta|ragu|ravioli|sandwich"),
    ("minestrone", r"(?:[a-z]+ )?vegetable soup|garden soup|spring soup", "cream|chicken|beef|pureed|thai|lentil"), ("beefbarley", r"(?:[a-z]+ )?(?:beef|meat|meatball|veal)[a-z ,&]* soup", "noodle|pho|tripe|cabbage|beet|ball|kimchi|cream"), ("lohikeitto", r"(?:creamy |nordic |norwegian )?fish soup|bergen fish soup", ""),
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


_PART = re.compile(r"\b(?:sauce|jus|gravy|dressing|vinaigrette|paste|powder|spice mix|spice blend|seasoning|marinade|rub|glaze|oil|butter|salt|stock|crumb|foam|espuma|gel|puree|dip|filling|topping|insert|base|dough|mix|syrup|salad|canapes?|ice cream|gelato|sorbet|sandwich(?:es)?|burgers?|pizza|wraps?|tacos?|sliders?|croquettes?|fritters?)$")


def _own_pic(t, d, d0, both, k):
    """The drawing of this very dish, if it has one: asked of the title, then of the first words that translate a foreign one."""
    for s in (t, d, d0):
        if not s or s is not t and (_ENGLISH.search(t) or len(s) > 60): continue
        for p, r, no in _ONE:
            if (m := r.search(s)) and not (no and no.search(t + " | " + d0)):
                if _PART.search(s) and not _PART.search(m.group()): break
                return p
    return ""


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
    own = _own_pic(head(t), head(d), d.split(" · ")[0].split(",")[0], t + " | " + d, k)
    if own: return own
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
.rh .rhi{background:none;border-radius:0;padding:0;filter:none;mix-blend-mode:multiply;align-self:center}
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


# Which drawing stands for a tech card, a collection, a holiday and a lesson: the app's own table, written by
# tools/dish_art/card_table.mjs. A card that is newer than the table gets its drawing from dish_pic() above.
ART = {"cards": {}, "folders": {}, "holidays": {}, "lessons": {}}
_F = os.path.join(os.path.dirname(os.path.abspath(__file__)), "site-data/card-art.json")
if os.path.exists(_F): ART.update(json.load(open(_F, encoding="utf-8")))


# ---------- the drawing of a page that is about a subject: its header, the lists that lead to it and the search show the same one ----------
SUBJECT_PIC = {
    "ingredient": "beef:meat chicken:roastchicken pork:porkbelly lamb:chops duck:duckbreast turkey:h-thanksgiving game:venison salmon:salmon white-fish:fishfillet sea-bass:wholefish tuna:tunaseared prawns:prawns shellfish:mussels eggs:egg tofu:tofu "
                  "cheese:cheese potatoes:roastpotatoes rice:risotto pasta:pasta pulses:beans tomatoes:tomatosalad aubergine:aubergine mushrooms:mushroomgratin squash:pumpkin root-vegetables:carrots greens:greens brassicas:cauliflower "
                  "apples-pears:poachedpear berries:berrycompote citrus-tropical:fruitplate chocolate:choco bread-dough:dough",
    "technique": "sous-vide:k-sousvide braising:beefstew confit:chickenleg smoking:smoker curing:t-salt fermenting:k-preserves pickling:pickle poaching:poachedegg deep-frying:friedfish grilling:grill slow-roasting:roast baking-bread:boule",
    "portions": "beef:meat chicken:roastchicken pork:porkbelly lamb:chops fish:wholefish salmon:salmon prawns:prawns potatoes:roastpotatoes rice:risotto pasta:pasta vegetables:roastveg salad:saladbowl sauce:sauce soup:soup bread:bread dessert:platedsweet "
                "canapes:canape cheese:cheese fruit:fruitplate coffee:coffee wine:wine",
    "templates": "tech-card-template:k-mine food-cost-calculator:t-cost fridge-freezer-temperature-log:fridge cooling-log:t-shelf allergen-matrix:k-diets order-sheet:k-season",
    "articles": "food-cost-menu-price:t-cost gross-net-weight-order:t-yield cooling-cooked-food-safely:t-shelf core-temperatures-meat-poultry-fish:t-doneness brine-cure-salt-percentage:t-salt temper-chocolate-on-marble:choco "
                "water-biscuits-crackers-for-cheese:cookies beurre-noisette-brown-butter:glaze laminated-dough-croissant-puff-pastry:t-pastry",
    "reference": "laminated:l-laminated spherification:l-spherification",
}
SUBJECT_PIC = {k: dict(x.split(":") for x in v.split()) for k, v in SUBJECT_PIC.items()}
PAGE_PIC = {"/ingredient/": "k-season", "/technique/": "k-livestation", "/portions/": "k-buffet", "/templates/": "k-mine", "/articles/": "t-ratios", "/meal-prep/how-long-it-keeps/": "lunchbox", "/es/meal-prep/cuanto-dura/": "lunchbox",
            "/schools/": "chef", "/teams/": "k-misenplace", "/services/": "k-banquet", "/standard/": "t-yield", "/glossary/": "pestle", "/new/": "k-season"}


def art_src(k, big=False):  # lessons have no big picture
    return f"/img/big/{k}.webp" if big and k[:2] != "l-" else f"/img/tool/{k[2:]}.webp" if k.startswith("t-") else f"/img/dish/{k}.webp"


def small_src(k):
    """A phone shows the drawing beside the title 96 px wide: the 192 px copy is enough there (9 KB, not 40)."""
    if k[:2] == "l-": return ""
    return f' srcset="{art_src(k)} 192w, {art_src(k, True)} {384 if k[:2] == "t-" else 520}w" sizes="(max-width:620px) 96px, 17vw"'


def small_pic(k, size=64):
    return f'<img src="{art_src(k)}" alt="" width="{size}" height="{size}" loading="lazy" decoding="async">'


def page_pic(path, alts=None):
    """The drawing for the page at this address, or None. Pages in Spanish and German take the one of their English page."""
    for u in (path, (alts or {}).get("en", "")):
        if u in PAGE_PIC: return PAGE_PIC[u]
        p = u.strip("/").split("/")
        if len(p) == 2 and p[0] == "c" and p[1] in ART["folders"]: return ART["folders"][p[1]]
        if len(p) == 2 and p[0] in SUBJECT_PIC:
            k = p[1].removesuffix("-per-person") if p[0] == "portions" else p[1]
            if k in SUBJECT_PIC[p[0]]: return SUBJECT_PIC[p[0]][k]


_HEAD = re.compile(r'^((?:<article class="art">)?)((?:<p class="crumb">.*?</p>)?<h1[^>]*>.*?</h1>(?:\s*<p class="lead">.*?</p>)?)', re.S)


def with_pic(path, alts, body):
    """Puts the drawing beside the title, the crumbs and the first lines."""
    k = page_pic(path, alts)
    if not k: return body
    m = re.match(r'((?:<article class="art">)?)(<p class="crumb">.*?</p>)(<article class="art">)?', body, re.S)
    art = ""
    if m and m[3]: body, art = m[2] + body[m.end():], m[3]
    return _HEAD.sub(lambda g: f'<div class="mhd sbj"><img src="{art_src(k, True)}"{small_src(k)} alt="" width="240" height="240" fetchpriority="low" decoding="async"><div>{g[2]}</div></div>{art or g[1]}', body, count=1)


# the drawing at the head of a section of a collection: what the word means to a cook; no line = the best known dish of the section
SEC_ART = [(re.compile(r, re.I), k) for r, k in (
    (r"^chinese & dim", "steamer"), (r"^filipino", "brownstew"), (r"^mini tartlets", "tartlets"), (r"^mayonnaise", "mayo"), (r"^cook-chill banquet", "l-blast-chiller"), (r"^tomato & veg", "l-pasta-sauce"), (r"^fermented salami", "salamiboard"), (r"^americas$", "taco"),
    (r"^robata", "robata"), (r"^nikkei", "ceviche"), (r"^coverings", "whippedcream"), (r"^high-protein plates", "chickenbreast"), (r"^late-night", "fries"), (r"^pies, cakes", "applepie"), (r"^bar snacks", "onionrings"), (r"^sausages, pies", "sausages"),
    (r"hot flask", "flask"), (r"mulled|hot punch|hot drinks", "punch"), (r"smoothies, shakes|^snacks, shakes", "milkshake"), (r"mocktail|zero-proof sig", "cocktailtall"), (r"coffee", "coffee"), (r"^iced teas|tea & inf", "teapot"),
    (r"hot chocolate", "hotchocolate"), (r"juices|lemonade|fermented drinks|dates, drinks", "jug"), (r"syrups", "cordial"), (r"highball", "cocktailtall"), (r"stirred & spirit", "rocks"), (r"sours", "cocktailcoupe"),
    (r"christmas feast", "turkeyroast"), (r"festive|christmas", "h-christmas"), (r"new year", "h-newyear"), (r"easter", "braid"), (r"halloween", "h-halloween"), (r"other holidays", "celebrate"), (r"ramadan", "h-ramadan"),
    (r"porridge", "porridge"), (r"pancakes & griddle", "pancakes"), (r"^breakfast pastry|breakfast bakery", "croissant"), (r"breakfast & snack pots|healthy break|^granola", "granolapot"), (r"^(diner |hot |high-protein |international hotel )?(breakfast|buffet)( & snacks)?$", "l-breakfast"), (r"^eggs$", "poachedegg"),
    (r"finger sandw", "fingersandwiches"), (r"wraps$|sandwiches, wraps", "wrap"), (r"hot sandwich|sandwiches & melts", "grilledcheese"), (r"sandwiches, burgers", "burger"), (r"chicken, fish & veggie burgers", "chickenburger"), (r"patties", "pattyfritters"), (r"burger", "burger"), (r"hot dogs", "hotdog"), (r"cold sandw", "baguette"), (r"sandwich", "clubsandwich"),
    (r"raw bar|cold seafood", "oyster"), (r"crudo", "carpaccio"), (r"shellfish & crust", "lobster"), (r"shellfish cook", "mussels"), (r"whole fish", "wholefish"), (r"fish prep", "l-fish-prep"), (r"fabrication", "l-fish-prep"), (r"fish marinades", "marinatedherring"), (r"fish & seafood soups", "fishchowder"), (r"fish & seafood salads", "tunanicoise"),
    (r"fish & meat by", "fishbroth"), (r"fish mains|^mains: fish", "fishfillet"), (r"bacalhau", "codpotato"), (r"^(fish|seafood)|grill & seafood", "grilledfish"),
    (r"meat marinades", "l-marinades"), (r"poultry marinades", "marinade"), (r"pickle|ferments|kimchi", "jarveg"), (r"cream & pur", "creamsoup"), (r"cold soups", "chilledsoup"), (r"bean, lentil & grain", "lentil"), (r"meat & broth", "meatsoup"), (r"^consomm", "consommecup"), (r"broths|^stocks|stocks, sauces", "l-stocks"), (r"soups & lent", "redlentil"),
    (r"layered salad", "grainsalad"), (r"slaws", "slaw"), (r"vegetable & leaf", "saladbowl"), (r"grain, pulse", "grainsalad"), (r"meat & poultry salads", "chickensalad"), (r"^salads, dips|^cold mezze|dips$", "hummus"), (r"^salads|cold salads", "saladbowl"),
    (r"venison", "venison"), (r"wild boar", "rabbit"), (r"feathered", "pheasant"), (r"lamb, veal", "chops"), (r"beef steaks|^beef$", "boneinsteak"), (r"^pork$", "porkloin"), (r"poultry", "roastchicken"), (r"smoked meats", "smoker"), (r"^hot tapas", "croquettes"),
    (r"^rice\b|rice, grains", "pilaf"), (r"^pasta, risotto", "risotto"), (r"^pasta$", "pastapomodoro"), (r"fresh pasta", "l-pasta-dough"), (r"^bases & doughs", "dough"), (r"^pizza", "pizza"), (r"batters, bread", "l-batters-biscuits"), (r"^thai$", "greencurry"),
    (r"plant protein", "tofu"), (r"vegan mains|stews, curries", "chickpeacurry"), (r"vegetable prep", "l-standard-cuts"), (r"^potatoes", "roastpotatoes"), (r"^vegetables & eggs", "asparagus"), (r"vegetable", "ratatouille"), (r"garnish mise", "l-mise-en-place"),
    (r"foams", "foam"), (r"pur[ée]+es", "puree"), (r"flavoured oils|^butters & oils", "herboil"), (r"butters & spreads", "butter"), (r"crumbs", "crumble"), (r"jams", "jar"), (r"marmalades", "l-fruit-prep"), (r"classic & hot", "l-mother-sauces"), (r"french classical", "l-reductions"), (r"european table", "ravigote"), (r"cold cream", "yoghurtdip"), (r"spice", "spicejars"),
    (r"^sauces", "sauce"), (r"condiments", "chutney"), (r"chocolate d|chocolate & car", "choco"), (r"sugar work", "l-sugar-choc"), (r"moulded bonbons", "chocbox"), (r"caramel, nut", "brittle"), (r"sugar conf", "marshmallows"), (r"ice cream|gelato", "gelatotub"), (r"fruit & compotes|fruit, vegan", "fruitplate"),
    (r"kosher", "h-hanukkah"), (r"iced|picnic", "picnic"), (r"trail", "nutmix"), (r"testing & drinks", "l-iddsi"), (r"level 5", "mincedmeal"), (r"level 6", "casserole"), (r"grill|kebab", "grill"), (r"working lunch|cold lunch", "lunchbox"), (r"^dairy, bread", "k-dairy"), (r"^techniques", "l-foams-siphon"),
)]


SEC_DISH = re.compile(r"^(fish|meat|poultry|salads|soups|mains|desserts|seafood)", re.I)  # in a cuisine these show the dish it is known for


def sec_art(title):
    return next((k for r, k in SEC_ART if r.search(title)), "")
