"""What the search boxes know besides the tech cards: the word table (American, German and home words) and rows for the pages of the site.

q.json gets s = {lang: [[words typed, words on the cards], ...]}, more rows in x, and de = rows of the German pages. tools/pass/find.js reads them.
"""
import html, json, os, re, unicodedata

import site_look as LK

# typed (regular expression, plain letters, a final s is allowed) : what the cards say; with = the typed words are replaced and read again,
# with ! only these words count, whole: "easter" is not "Eastern", "app" is not "apple"
EN = """budget|cheap|cheaper:cheap|cheaper
lasagna:lasagne
shrimp:prawn
prawn:shrimp
eggplant:aubergine
zucchini:courgette
courgette:zucchini
cilantro:coriander
arugula:rocket
scallion|green onion:spring onion
ground beef|hamburger meat:=mince beef
ground (pork|lamb|turkey|chicken|veal):=mince $1
ground meat|mince meat:mince
yogh?urt|yoghourt:yogurt|yoghurt
filet:fillet
fillet:filet
rib ?eye:rib eye|ribeye|rib-eye
bell pepper|capsicum:pepper
garbanzo(?: bean)?|chick pea:chickpea
rutabaga:swede
beet:beetroot
snow pea|mangetout:mangetout|sugar snap
heavy cream|whipping cream|double cream:cream
(?:powdered|confectioners) sugar:icing sugar
corn ?starch:cornflour
all purpose flour|plain flour:flour
donut|doughnut:doughnut
jello:jelly
houmous|humus|hommus:hummus
phyllo|filo:filo|phyllo
kabob|kebab:kebab|skewer
crawfish:crayfish
calamari|squid:squid|calamari
sea ?bass|branzino:sea bass
dorade|dorada:sea bream
oatmeal:porridge|oat
smoothie|milkshake:smoothie|shake
appeti[sz]er:starter
finger food:canape
side dish:side|garnish
hamburger|burger:burger
ketchup|catsup:ketchup
barbecue|barbeque|bbq:barbecue|bbq|grill
veggie:vegetarian|vegetable
chil[ei]|chill?i(?:es)?:chilli|chili
bok choy|pak choi:pak choi|bok choy
romaine:cos|romaine
broth|bouillon:stock|broth
creme anglaise|custard:custard|creme anglaise
crepe:crepe|pancake
omelette?:omelette|omelet
mashed potato(?:es)?:mash|potato puree
fries|french fries:fries|chips
fish and chips:battered|fish chips
mac and cheese|mac n cheese|macaroni cheese:macaroni
shepherds pie|cottage pie:shepherd|cottage pie
butter chicken:murgh makhani|butter chicken
dal|daal|dhal:dal|daal|lentil
bolognaise|bolognese:bolognese|ragu
creme brulee:creme brulee|burnt cream|brulee
spring roll|egg roll:spring roll
pot ?sticker|gyoza|dumpling:gyoza|dumpling
crab cake:crab cake|crabcake
gyros?:gyro
cookie:cookie|biscuit
popsicle|ice pop|ice lolly:sorbet|granita
candy|candies:confection|praline|candied
eclair:choux|eclair
sous vide:sous vide
veg:vegetarian|vegetable
plant based|meatless:vegan|vegetarian
gluten free|coeliac|celiac:gluten free|without gluten
dairy free|lactose free|without dairy:dairy free|without dairy
high protein|protein:protein
low calorie|diet:light|400 kcal
low carb:low carb|keto
xmas:christmas
thanks ?giving:thanksgiving
super ?bowl|game day:wings|nachos
people|persons?|pax|portions?|servings?:guest|person
cost|costing|price|pricing|margin:cost
measure(?:ment)?|conversion|convert|converter:convert
scale|scaling|multiply:scal
temp|temperature:temperature
defrost|thaw:thaw|defrost
easter:!easter
valentines?(?: day)?:!valentine|valentines
macarons?:!macaron|macarons
(?:shopping|grocery) lists?|groceries:!shopping
(?:the )?(?:download|install) (?:the )?app|apps?:!app
what (?:to|should i|can i) (?:cook|eat|make)(?: tonight| today| for dinner)?|whats for dinner|dinner (?:tonight|ideas?):!whattocook"""

ES = """lasana|lasagna:lasana|lasagna
gambas?|camaron(?:es)?|langostino:gamba|langostino
papa:patata
palta|aguacate:aguacate
choclo|elote|maiz:maiz
frijol(?:es)?|poroto|judia:alubia|judia|frijol
durazno|melocoton(?:es)?:melocoton
mani|cacahuate|cacahuete:cacahuete
remolacha|betabel:remolacha
calabacin(?:es)?|zapallito:calabacin
batata|boniato|camote:boniato|batata
barat[oa]s?|economic[oa]s?:barat
crema:crema|nata
manteca|mantequilla:mantequilla
res|vacuno|ternera|vaca:ternera|vacuno|buey
puerco|cerdo|chancho:cerdo
carne molida:=carne picada
hamburguesa:hamburguesa|burger
pastel|tarta|torta:tarta|pastel|bizcocho
galleta|cookie:galleta|cookie
pescado:pescado|bacalao|merluza|lubina
vegano|vegana:vegan
vegetariano|vegetariana:vegetarian
personas?|invitados?|comensales?|raciones|racion:persona|racion
navideno|navidena:navidad
coste|costo|precio:escandallo|precio
temperatura:temperatura
hongo|seta|champinon(?:es)?:seta|champinon|hongo
al horno:horno|asad
haccp|appcc:haccp|appcc
boda|banquete:boda|banquete
apio:!apio
macarons?:!macaron|macarons
que (?:cocinar|cenar|comer|hacer)(?: hoy| de cenar| de comer| para cenar)*|ideas para cenar:!whattocook
lista de (?:la )?compra:!compra
(?:descargar|instalar) (?:la )?app|apps?|aplicacion:!app"""

DE = """r(?:u|ue)hrei(?:er)?:=scrambled egg
spiegelei(?:er)?:=fried egg
kasekuchen|kaesekuchen:cheesecake
pfannkuchen|palatschinken|eierkuchen:pancake
sauerbraten:sauerbraten
([a-z]{3,}?)n?(salat|suppe|sosse|sauce|kuchen|torte|eintopf|braten|auflauf|brot):=$1 $2
auflauf:bake|gratin|casserole
h(?:a|ae)hnchen|huhn|huhner|poulet|hendl:chicken
hahnchenbrust|h(?:a|ae)hnchenbrust:chicken breast
pute|truthahn:turkey
rind|rindfleisch:beef
hackfleisch|faschiertes|gehacktes:mince
schwein|schweinefleisch:pork
kalb|kalbfleisch:veal
lamm|lammfleisch:lamb
ente:duck
gans:goose
wild|hirsch|reh:venison|game
kaninchen:rabbit
wurst|wurstchen|bratwurst:sausage|bratwurst
speck:bacon
schinken:ham
fleisch:meat
fisch:fish
lachs:salmon
kabeljau|dorsch:cod
thunfisch:tuna
forelle:trout
garnelen?|krabben?:prawn
muscheln?:mussel
eis:ice cream
ei|eier:egg
kase|kaese:cheese
milch:milk
sahne|rahm:cream
quark:quark|curd
reis:rice
nudeln?|teigwaren:pasta|noodle
kartoffeln?|erdapfel:potato
kartoffelpuree?|kartoffelbrei|puree:mash|puree
bratkartoffeln?:sauteed potato|roast potato
pommes:fries|chips
knodel|kloss|klosse|kloesse:dumpling
spargel:asparagus
karotten?|mohren?|moehren?:carrot
zwiebeln?:onion
knoblauch:garlic
tomaten?:tomato
gurken?:cucumber
pilze?|champignons?|schwammerl:mushroom
kurbis|kuerbis:pumpkin|squash
kohl|kraut:cabbage
rotkohl|blaukraut:red cabbage
sauerkraut:sauerkraut
blumenkohl:cauliflower
brokkoli:broccoli
spinat:spinach
lauch|porree:leek
sellerie:celeri
auberginen?:aubergine
zucchini:courgette
bohnen?:bean
linsen?:lentil
kichererbsen?:chickpea
erbsen?:pea
mais:corn
suppen?:soup
gulaschsuppe:goulash soup
gulasch:goulash
eintopf:stew
braten:roast
schnitzel:schnitzel
salate?:salad
so(?:ss|s)en?|sauce:sauce
br(?:u|ue)he|fond:stock
brote?:bread
brotchen|semmel:roll
brezeln?:pretzel
kuchen:!cake|cakes|tart
torte:torte|cake|gateau
apfelstrudel:apple strudel
apfel:apple
kekse?|platzchen|plaetzchen:cookie|biscuit
schokolade:chocolate
nachtisch|nachspeise|dessert:dessert
fr(?:u|ue)hst(?:u|ue)ck:breakfast
erdbeeren?:strawberr
himbeeren?:raspberr
zitronen?:lemon
n(?:u|ue)sse|nuss:nut
glutenfrei:gluten free|without gluten
laktosefrei|milchfrei:dairy free|without dairy
vegetarisch(?:e|es)?:vegetarian
vegan(?:e|es)?:vegan
weihnachten|weihnachts:christmas
silvester|neujahr:new year
hochzeit:wedding
g(?:a|ae)ste|personen|portionen:guest|person
rechner:rechner
tempereren|temperieren:temper
einmachen|einlegen:pickl
einkaufsliste|einkaufszettel:!shopping
was (?:koche|esse|kochen)(?: ich| wir)*(?: heute)?:!whattocook
ostern|oster:!easter
app herunterladen|apps?:!app"""

# words people type for a page that its title does not have
KEYS = {
    "/tools/food-cost-calculator/": "price margin menu cost costing percentage profit dish portion",
    "/tools/recipe-scaler/": "scale scaling multiply double halve portions servings convert batch",
    "/tools/trim-loss-calculator/": "waste trim loss peel yield order how much to buy",
    "/tools/cooking-yield-calculator/": "shrink weight loss raw cooked weight rice pasta meat",
    "/tools/kitchen-unit-converter/": "convert conversion cups cup grams gram ounces oz ml millilitres litres oven temperature gas mark tablespoon tablespoons tbsp teaspoon tsp pounds lb pint quart gallon fahrenheit celsius measurement volume weight butter flour sugar stick",
    "/tools/gastronorm-pan-calculator/": "gn hotel pan tray steam table size volume buffet",
    "/tools/brine-and-salt-calculator/": "cure curing gravlax wet dry chicken turkey pork salmon ham salinity",
    "/tools/meat-doneness-temperatures/": "core internal temperature temperatures thermometer steak beef lamb pork chicken turkey duck salmon fish rare medium well done safe cooked",
    "/tools/lamination-calculator/": "croissant puff pastry butter layers folds dough",
    "/tools/bakers-percentage-calculator/": "bread dough hydration sourdough flour water yeast pizza",
    "/tools/cooling-time-calculator/": "blast chiller haccp cool fridge safe rice soup hours",
    "/articles/food-cost-menu-price/": "margin percentage profit pricing",
    "/articles/core-temperatures-meat-poultry-fish/": "internal temperature thermometer steak beef lamb pork chicken turkey duck salmon rare medium well done",
    "/articles/cooling-cooked-food-safely/": "haccp fridge rice leftovers bacteria hours danger zone food safety",
    "/articles/brine-cure-salt-percentage/": "salmon gravlax ham pickle",
    "/meal-prep/": "shopping list grocery whattocook ideas supper", "/52-weeks/": "shopping list whattocook ideas",
    "/es/meal-prep/": "lista de la compra whattocook ideas", "/es/52-semanas/": "lista de la compra whattocook ideas",
    "/app/": "app download install android iphone google play free offline", "/es/app/": "app aplicacion descargar instalar android iphone gratis", "/de/app/": "app herunterladen installieren android iphone kostenlos",
    "/meal-prep/how-long-it-keeps/": "reheat reheating warm keep keeps store storage shelf life days leftovers chicken rice soup cooked freeze freezer fridge refrigerator expire",
    "/glossary/": "terms words meaning what is dictionary french translation",
    "/search/": "allergen allergens allergy vegan vegetarian gluten free dairy nut calories kcal",
    "/plan/": "event party catering wedding menu quantities people guests",
    "/holidays/": "christmas easter new year festive menu",
    "/portions/beef-per-person/": "meat steak", "/portions/pork-per-person/": "meat", "/portions/lamb-per-person/": "meat", "/portions/chicken-per-person/": "meat",
    "/portions/": "how much people guests grams quantity catering",
    "/templates/allergen-matrix/": "allergy chart allergens sheet",
    "/templates/fridge-freezer-temperature-log/": "haccp sheet record",
    "/templates/cooling-log/": "haccp sheet record",
    "/templates/order-sheet/": "shopping inventory stock list suppliers",
    "/templates/tech-card-template/": "recipe card spec sheet standard recipe",
    "/templates/": "excel pdf download free sheet",
    "/learn/": "course training lessons culinary school commis certificate test",
    "/about/": "contact email write chef author", "/services/": "contact email write hire consultant menu cost",
    "/faq/": "questions free offline price app help",
    "/holidays/christmas/": "xmas turkey roast banquet menu festive", "/holidays/lunar-new-year/": "chinese new year", "/holidays/new-year/": "new years eve gala party",
    "/holidays/ramadan/": "ramadan iftar eid al fitr", "/holidays/easter/": "lamb spring", "/holidays/mardi-gras/": "mardi gras carnival", "/holidays/summer-grill/": "bbq barbecue 4th of july",
    "/holidays/halloween/": "pumpkin dia de los muertos", "/holidays/mothers-day/": "brunch tea", "/holidays/valentines/": "valentines romantic", "/holidays/mid-autumn/": "moon festival mooncake",
    "/es/herramientas/calculadora-escandallo/": "coste precio margen food cost", "/es/herramientas/escalar-recetas/": "raciones porciones multiplicar cantidades personas",
    "/es/herramientas/conversor-medidas-cocina/": "convertir tazas taza gramos onzas ml cucharada cucharadita libras fahrenheit celsius equivalencias",
    "/es/herramientas/temperaturas-punto-coccion-carne/": "temperatura temperaturas interna nucleo termometro pollo cerdo ternera cordero pavo salmon poco hecho punto",
    "/es/articulos/temperaturas-nucleo-carne-ave-pescado/": "temperatura interna termometro pollo cerdo ternera cordero salmon",
    "/es/herramientas/calculadora-salmuera-sal/": "curar curado pollo pavo salmon", "/es/herramientas/calculadora-porcentaje-panadero/": "pan masa hidratacion harina levadura pizza",
    "/es/herramientas/calculadora-enfriamiento-appcc/": "abatidor appcc horas nevera arroz", "/es/herramientas/calculadora-bruto-neto-merma/": "merma limpieza pedir",
    "/es/herramientas/calculadora-rendimiento-coccion/": "merma crudo cocido arroz pasta carne", "/es/herramientas/calculadora-bandejas-gastronorm/": "gn bandeja cubeta bufe",
    "/es/herramientas/calculadora-laminado-hojaldre/": "croissant masa mantequilla pliegues capas",
    "/es/meal-prep/cuanto-dura/": "conservar conservacion dias guardar sobras pollo arroz nevera congelar congelador", "/es/glosario/": "terminos palabras significado diccionario",
    "/de/werkzeuge/kuechen-einheitenrechner/": "umrechnen tassen gramm unzen ml essloffel teeloffel fahrenheit celsius einheiten", "/de/werkzeuge/garstufen-kerntemperaturen/": "kerntemperatur temperatur steak rind schwein lamm hahnchen lachs medium rosa",
    "/de/artikel/kerntemperaturen-fleisch-gefluegel-fisch/": "kerntemperatur temperatur steak rind schwein lamm hahnchen lachs", "/de/werkzeuge/wareneinsatz-rechner/": "kalkulation preis marge kosten food cost",
    "/de/werkzeuge/rezept-umrechner/": "portionen skalieren personen menge", "/de/werkzeuge/baeckerprozente-rechner/": "brot teig hydration mehl sauerteig pizza", "/de/werkzeuge/abkuehlzeit-rechner/": "abkuhlen haccp kuhlen",
}
HOL_ES = {"christmas": "Navidad", "new-year": "Nochevieja y Año Nuevo", "easter": "Pascua", "valentines": "San Valentín", "halloween": "Halloween y Día de Muertos", "mothers-day": "Día de la Madre", "ramadan": "Ramadán", "thanksgiving": "Acción de Gracias",
          "summer-grill": "Barbacoa de verano", "lunar-new-year": "Año Nuevo Lunar", "mardi-gras": "Carnaval", "oktoberfest": "Oktoberfest"}

POR_ES = {"beef": "Cuánta carne de vacuno", "bread": "Cuánto pan", "canapes": "Cuántos canapés", "cheese": "Cuánto queso", "chicken": "Cuánto pollo", "coffee": "Cuánto café", "dessert": "Cuánto postre", "fish": "Cuánto pescado", "fruit": "Cuánta fruta",
          "lamb": "Cuánto cordero", "pasta": "Cuánta pasta", "pork": "Cuánto cerdo", "potatoes": "Cuántas patatas", "prawns": "Cuántas gambas", "rice": "Cuánto arroz", "salad": "Cuánta ensalada", "salmon": "Cuánto salmón", "sauce": "Cuánta salsa",
          "soup": "Cuánta sopa", "vegetables": "Cuánta verdura", "wine": "Cuánto vino"}


def table(text):
    return [list(r.rsplit(":", 1)) for r in text.strip().split("\n")]


def plain(name):  # the same as F.slug in tools/pass/find.js
    t = re.sub("[\u0300-\u036f]", "", unicodedata.normalize("NFD", name.lower()))
    return re.sub("[^a-z0-9]+", "-", t).strip("-")


def build(out, weeks, lessons, cards):
    """Runs after all pages are written. weeks = {set address: [week numbers]}, lessons = [(title, address, words)],
    cards = {address of a tech card: (its drawing, its place: the dishes people look for first)}."""
    arts = {}
    def art(u):  # the first drawing of a page; a lesson has its own
        u, _, part = u.partition("#"); u = u.split("?")[0]
        if part in LK.ART["lessons"]: return LK.ART["lessons"][part]
        if u not in arts:
            f = os.path.join(out, u.strip("/"), "index.html"); f = f if os.path.isfile(f) else os.path.join(out, u.strip("/") + ".html")
            m = re.search(r'/img/(?:dish|tool|big)/([\w-]+)\.webp', open(f, encoding="utf-8").read().partition("<main")[2].partition("</main>")[0]) if os.path.isfile(f) else None
            arts[u] = "" if not m else m[1] if "/tool/" not in m[0] else "t-" + m[1]
        return arts[u]
    def h1(u):
        t = open(os.path.join(out, u.strip("/"), "index.html"), encoding="utf-8").read()
        return html.unescape(re.sub(r"<[^>]+>", "", re.search(r"<h1[^>]*>(.*?)</h1>", t, re.S).group(1))).strip()
    def under(d): return [f"/{d}/{x}/" for x in sorted(os.listdir(os.path.join(out, d))) if os.path.isfile(os.path.join(out, d, x, "index.html"))]
    KIND = {"ingredient": "By ingredient", "technique": "By technique", "portions": "Quantities", "templates": "Template", "holidays": "Holiday menu", "plan": "Event planner"}
    en = []
    for d, kind in KIND.items():
        if d != "plan" and d != "holidays": en.append([h1(f"/{d}/"), kind, f"/{d}/"])
        for u in under(d):
            name = u.split("/")[2].replace("-", " ")
            en.append([h1(u), kind, u, name + (" menu event party catering quantities how much people" if d == "plan" else "")])
    en += [["Cooking course: modules and lessons", "Page", "/learn/"], ["Questions chefs ask", "Page", "/faq/"], [h1("/mealime-alternative/"), "Page", "/mealime-alternative/", "mealime meal planner app"],
           ["Privacy policy", "Page", "/privacy", "data account delete gdpr cookies"], ["Terms of use", "Page", "/terms", "conditions legal"]]
    en += [[t, "Lesson table", u, k] for t, u, k in lessons]
    de = []
    for d, kind in (("werkzeuge", "Rechner"), ("artikel", "Artikel")): de += [[h1(u).split(": ")[0] if d == "werkzeuge" else h1(u), kind, u] for u in under("de/" + d)]
    de += [[h1(u), "Seite", u] for u in ("/de/glossar/", "/de/werkzeuge/", "/de/kuechenteams/", "/de/kochschulen/", "/de/ueber-den-autor/", "/de/app/")]
    es = [[f"{t}: menú y fichas (EN)", "Menú festivo", f"/holidays/{k}/"] for k, t in HOL_ES.items()] + [[f"{t} por persona (EN)", "Cantidades", f"/portions/{k}-per-person/"] for k, t in POR_ES.items()]
    used = set()
    for fn, more, tabs in (("q.json", en, {"en": table(EN), "de": table(DE) + table(EN)}), ("q-es.json", es, {"es": table(ES)})):
        p = os.path.join(out, fn); j = json.load(open(p, encoding="utf-8"))
        j["x"] += more; j["s"] = tabs
        if fn == "q.json": j["de"] = de
        # the dishes people ask for come first, and "i" picks the drawing of each row from the list "d"
        j["r"].sort(key=lambda x: cards[j["p"] + x[2] + "/"][1])
        names, seen = [], {}
        def pic(k):
            if k not in seen: seen[k] = len(names); names.append(k)
            return seen[k]
        for x in j["r"]: x.append(pic(cards[j["p"] + x[2] + "/"][0]))
        # nine addresses out of ten are the name and eight letters: only the letters travel, find.js puts the name back (a sixth of the file)
        for x in j["r"]:
            head, _, tail = x[2].rpartition("-")
            if re.fullmatch("[0-9a-f]{8}", tail) and head == plain(x[0]): x[2] = "-" + tail
        for x in j["x"] + j.get("de", []):
            extra = [KEYS.get(x[2], "")] + [f"week {w} semana {w}" for w in weeks.get(x[2], [])]
            used.add(x[2]); extra = " ".join(filter(None, extra))
            if extra: x[3:] = [((x[3] + " ") if len(x) > 3 else "") + extra]
            if art(x[2]): x[len(x):] = [""] * (4 - len(x)) + [pic(art(x[2]))]
        j["d"] = names
        open(p, "w", encoding="utf-8").write(json.dumps(j, ensure_ascii=False, separators=(",", ":")))
    gone = sorted(set(KEYS) - used)
    if gone: raise SystemExit(f"site_find.py KEYS: no such page in the search: {gone}")
