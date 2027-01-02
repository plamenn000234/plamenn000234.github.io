"""The site as a kitchen pass (25.12.2026): one steel rail with tickets on the home page, a header with panels and one search
for everything, a menu for the phone, a short footer.

The home page asks one question, "how many are you cooking for?". 2 to 8 shows this week's dinners from the ready sets
(site_sets.py, site_year.py), 20 and more shows a professional tech card. Both parts are in the HTML, the number only
decides which one is seen. Fuego lives in the professional part only.

Styles and scripts are plain files in tools/pass/: pass.css goes last into s.css, nav.js into h.js, home.js and cook.js are pages' own."""
import html, json, os, re, shutil
from concurrent.futures import ThreadPoolExecutor

import home_art
import site_extra as X
import site_global as G
import site_home as HR
import site_saved as SV
import site_sets as SE
import site_look as LK
import site_year as Y
import site_press as PR

HERE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "pass")


def us_js():
    """The words a US shop uses come from the app's own table (app/src/core/usWords.ts), so the two never differ."""
    ts = open(os.path.join(HERE, "..", "..", "app", "src", "core", "usWords.ts"), encoding="utf-8").read()
    m = re.search(r"const W: \[RegExp, string\]\[\] = (\[.*?\n\]);", ts, re.S)
    if not m: raise SystemExit("tools/site_pass.py: the word table in app/src/core/usWords.ts has moved, us_js() can't find it")
    js = open(os.path.join(HERE, "us.js"), encoding="utf-8").read()
    if "/*WORDS*/[]" not in js: raise SystemExit("tools/pass/us.js: no place for the words")
    return js.replace("/*WORDS*/[]", m[1]).replace("  /*ISUS*/\n", read("isus.js"))


def cook_js(us):
    """us = the version of us.js, which a tech card loads only for a reader in the US."""
    return read("cook.js").replace("  /*ISUS*/\n", read("isus.js")).replace("/*US*/", us)


read = lambda f: open(os.path.join(HERE, f), encoding="utf-8").read()
e = html.escape
APP = "https://app.toquebook.app/"
LANGS = ("en", "es", "de")

# the five groups of the menu: [address, name in the header, name of the "all" link in the phone menu]
TOP = {
    "en": dict(home=("/meal-prep/", "Home dinners", "All ready weeks"), lib=("/recipes/", "Recipes", "The whole library"), calc=("/tools/", "Calculators", "All calculators"), kit=("/services/", "For kitchens", "Tech cards written for your menu"), app=("/app/", "App", "About the app")),
    "es": dict(home=("/es/meal-prep/", "Cenas para casa", "Todos los menús"), lib=("/es/recetas/", "Fichas técnicas", "Toda la biblioteca"), calc=("/es/herramientas/", "Calculadoras", "Todas las calculadoras"), kit=("/es/services/", "Para cocinas", "Fichas escritas para tu carta"), app=("/es/app/", "App", "Sobre la app")),
    "de": dict(lib=("/recipes/#de", "Rezepturen", "Die ganze Bibliothek (EN)"), calc=("/de/werkzeuge/", "Rechner", "Alle Rechner"), kit=("/de/services/", "Für Küchen", "Rezepturen für deine Karte"), app=("/de/app/", "App", "Mehr zur App")),
}
MENU_W = {"en": "Menu", "es": "Menú", "de": "Menü"}
SEARCH_W = {"en": "Search recipes and tools", "es": "Buscar recetas", "de": "Suchen"}
# collections in the menu: English name in index.json
COLL = ["French", "Italian", "Spanish & Tapas", "Indian", "Pan-Asian", "Middle Eastern", "Soups", "Main Courses", "Sauces", "Desserts", "Bakery & Bread", "Plated Banquet & Wedding", "Buffet", "Canapés"]


def menus(coll):
    """MENU for nav.js. coll(name, lang) = (name in that language, address) or None."""
    T = TOP
    cl = lambda lang: [x for x in (coll(n, lang) for n in COLL) if x]
    calc = lambda lang: [(n, u) for u, n in X.calc_links(lang)]
    sp, sn = X.sp, X.sn
    hub = lambda lang: [(SE.HT[lang][h[0]]["link"], SE.hub_url(h, lang)) for h in SE.HUBS]
    yw = Y.T
    m = {
        "en": dict(
            home=[dict(h="Plan", l=[(yw["en"]["nav"], Y.PATH["en"]), ("All ready weeks", "/meal-prep/"), ("Single recipes for home", HR.PATHS["en"]), ("How long food keeps", SE.SK.URL["en"]), (SV.NAV["en"], SV.PATHS["en"])]), dict(h="Weeks by need", w=1, l=hub("en"))],
            lib=[dict(h="Find a card", l=[("Search with filters", "/search/"), ("By ingredient", "/ingredient/"), ("By technique", "/technique/"), ("New this month", "/new/"), ("In Spanish", "/es/recetas/"), (SV.NAV["en"], SV.PATHS["en"])]), dict(h="Collections", w=1, l=cl("en") + [("All collections", "/recipes/#rg")]), dict(h="Behind the cards", l=[("Quantities per person", "/portions/"), ("Tech card standard", "/standard/"), (sn("ref", "en"), sp("ref", "en")), (sn("gloss", "en"), sp("gloss", "en"))])],
            calc=[dict(h="Calculators", w=1, l=calc("en")), dict(h="On paper", l=[("Free kitchen templates", "/templates/"), (sn("ref", "en"), sp("ref", "en"))])],
            kit=[dict(h="Services", l=[("Tech cards for your menu", "/services/"), ("Event planners", "/plan/"), (sn("hol", "en"), sp("hol", "en"))]), dict(h="Your team", l=[(sn(k, "en"), sp(k, "en")) for k in ("teams", "schools", "learn", "arts")] + [("Free templates", "/templates/")])],
            app=[dict(h="Get the app", l=[("Open it in the browser", APP), ("Add it to an iPhone", "/app/#iphone"), ("What it does", "/app/")]), dict(h="Toquebook", l=[(sn("about", "en"), sp("about", "en")), ("Press kit", "/press/"), ("Questions and answers", "/faq/")])]),
        "es": dict(
            home=[dict(h="Planificar", l=[(yw["es"]["nav"], Y.PATH["es"]), ("Todos los menús", "/es/meal-prep/"), ("Recetas sueltas para casa", HR.PATHS["es"]), ("Cuánto aguanta la comida", SE.SK.URL["es"]), (SV.NAV["es"], SV.PATHS["es"])]), dict(h="Menús según lo que buscas", w=1, l=hub("es"))],
            lib=[dict(h="Encontrar una ficha", l=[("Todas las fichas en español", "/es/recetas/"), ("Búsqueda con filtros (EN)", "/search/"), ("Por ingrediente (EN)", "/ingredient/"), ("Por técnica (EN)", "/technique/"), (SV.NAV["es"], SV.PATHS["es"])]), dict(h="Colecciones", w=1, l=cl("es") + [("Todas las colecciones", "/es/recetas/#rg")]), dict(h="Consulta", l=[(sn(k, "es"), sp(k, "es")) for k in ("gloss", "ref")])],
            calc=[dict(h="Calculadoras", w=1, l=calc("es")), dict(h="En papel", l=[("Plantillas de cocina (EN)", "/templates/"), (sn("ref", "es"), sp("ref", "es"))])],
            kit=[dict(h="Servicios", l=[("Fichas para tu carta", "/es/services/"), ("Planificadores de eventos (EN)", "/plan/"), (sn("hol", "es"), sp("hol", "es"))]), dict(h="Tu equipo", l=[(sn(k, "es"), sp(k, "es")) for k in ("teams", "schools", "learn", "arts")])],
            app=[dict(h="Usar la app", l=[("Abrirla en el navegador", APP), ("Añadirla a un iPhone", "/es/app/#iphone"), ("Qué hace", "/es/app/")]), dict(h="Toquebook", l=[(sn("about", "es"), sp("about", "es"))])]),
        "de": dict(
            lib=[dict(h="Rezeptur finden", l=[("Suche mit Filtern (EN)", "/search/"), ("Nach Zutat (EN)", "/ingredient/"), ("Nach Technik (EN)", "/technique/"), ("Alle Sammlungen (EN)", "/recipes/#rg")]), dict(h="Nachschlagen", l=[(sn(k, "de"), sp(k, "de")) for k in ("gloss", "ref")] + [("Mengen pro Person (EN)", "/portions/")])],
            calc=[dict(h="Rechner", w=1, l=calc("de")), dict(h="Auf Papier", l=[("Küchenvorlagen (EN)", "/templates/"), (sn("ref", "de"), sp("ref", "de"))])],
            kit=[dict(h="Service", l=[("Rezepturen für deine Karte", "/de/services/"), ("Event-Planer (EN)", "/plan/"), (sn("hol", "de"), sp("hol", "de"))]), dict(h="Dein Team", l=[(sn(k, "de"), sp(k, "de")) for k in ("teams", "schools", "learn", "arts")])],
            app=[dict(h="App nutzen", l=[("Im Browser öffnen", APP), ("Auf dem iPhone hinzufügen", "/de/app/#iphone"), ("Was sie kann", "/de/app/")]), dict(h="Toquebook", l=[(sn("about", "de"), sp("about", "de"))])]),
    }
    # one picture at the end of a panel: [heading, text, address, picture]
    big = lambda n: f"/img/big/{n}.webp"
    F = {"en": dict(home=(yw["en"]["nav"], "One plan for every week of the year", Y.PATH["en"], big("pot")), lib=("Search with filters", "Allergens, diet, course, cuisine", "/search/", big("cloche")), kit=("The first 5 cards are free", "Send your menu, get tech cards back", "/services/?k=0#enq", big("chef"))),
         "es": dict(home=(yw["es"]["nav"], "Un menú para cada semana del año", Y.PATH["es"], big("pot")), lib=("Todas las fichas", "En español, con cada gramo", "/es/recetas/", big("cloche")), kit=("Las 5 primeras, gratis", "Envía tu carta y recibe las fichas", "/es/services/?k=0#enq", big("chef"))),
         "de": dict(lib=("Suche mit Filtern", "Allergene, Ernährung, Gang, Küche", "/search/", big("cloche")), kit=("Die ersten 5 sind kostenlos", "Karte schicken, Rezepturen bekommen", "/de/services/?k=0#enq", big("chef")))}
    out = {}
    for lang in LANGS:
        out[lang] = {k: dict(t=v[1], u=v[0], a=v[2], c=m[lang][k], **({"f": F[lang][k]} if k in F[lang] else {})) for k, v in T[lang].items()}
    return out


WORDS = {
    "en": dict(more="More in {x}", close="Close the menu", ph="Search recipes, calculators, articles", seen="Opened last", start="Try", tries=["chicken", "lentil soup", "food cost", "brine", "banquet"], go="Go to", links=[("52 weeks of dinners", "/52-weeks/", "a plan for every week"), ("Search with filters", "/search/", "allergens, diet, course, cuisine"), ("Calculators", "/tools/", "food cost, yield, brines, pans")],
               all="All {n} results, with filters", order=["home", "lib", "calc", "kit", "app"], app=("Open the free app", APP)),
    "es": dict(more="Más en {x}", close="Cerrar el menú", ph="Buscar recetas, calculadoras, artículos", seen="Lo último que abriste", start="Prueba con", tries=["pollo", "lentejas", "escandallo", "salmuera", "arroz"], go="Ir a", links=[("52 semanas de cenas", "/es/52-semanas/", "un menú para cada semana"), ("Fichas técnicas", "/es/recetas/", "la biblioteca en español"), ("Calculadoras", "/es/herramientas/", "escandallo, rendimiento, salmueras")],
               all="", order=["home", "lib", "calc", "kit", "app"], app=("Abrir la app gratis", APP)),
    "de": dict(more="Mehr zu {x}", close="Menü schließen", ph="Rezepturen (EN), Rechner, Artikel suchen", seen="Zuletzt geöffnet", start="Zum Beispiel", tries=["chicken", "risotto", "sauce", "brine", "banquet"], go="Direkt zu", links=[("Suche mit Filtern", "/search/", "Allergene, Ernährung, Gang, Küche"), ("Rechner", "/de/werkzeuge/", "Wareneinsatz, Ausbeute, Laken")],
               all="Alle {n} Treffer, mit Filtern", order=["lib", "calc", "kit", "app"], app=("Kostenlose App öffnen", APP)),
}


def nav_js(coll):
    js = lambda v: json.dumps(v, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
    return f"(function(){{var MENU={js(menus(coll))},WORDS={js(WORDS)};\n{read('nav.js')}}})();\n"


def header(path, lang, px, switch, skip, nav_l, hs):
    """hs: words of the search button (HS in build_site.py)."""
    here = lambda u: ' aria-current="page"' if path.startswith(u.split("#")[0]) else ""
    links = "".join(f'<a href="{u}" data-m="{k}"{here(u)}>{n}</a>' for k, (u, n, _) in TOP[lang].items())
    return (f'<a class="skip" href="#main">{skip}</a><header class="top"><div class="w"><a class="logo" href="{px}/"><i></i>Toquebook</a>'
            f'<nav class="m" aria-label="{nav_l}">{links}</nav>'
            f'<button class="hs" type="button" aria-label="{SEARCH_W[lang]}" data-src="{"/q-es.json" if lang == "es" else "/q.json"}" data-ph="{WORDS[lang]["ph"]}" data-none="{hs[2]}" data-cancel="{hs[3]}"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg><span>{SEARCH_W[lang]}</span><kbd aria-hidden="true">/</kbd></button>'
            f'<span class="lng">{switch}</span><a class="mb" href="#foot" role="button">{MENU_W[lang]}</a></div></header>')


# ---- the home page ----
HT = {
    "en": dict(h1="Recipes in grams, for four at home or eighty at the pass", q="How many are you cooking for?", at="At home", pro="In a professional kitchen",
               week="Week {w}: {n}", wp="Cook three dishes in one go on Sunday, {m} in all, and dinner is ready from Monday to Friday.", open="Open this week", all="See all 52 weeks",
               ph="{n} tech cards that follow your guests", pp="Grams, temperatures, HACCP points and 14 allergens on every card. Move the number and every line moves with it.", browse="Browse tech cards", event="Plan an event",
               eat="{a} and {b}", days=["Sunday", "Mon", "Tue", "Wed", "Thu", "Fri"], buy="To buy for <span class=\"np\">4</span>", rest="and {n} more lines", shop="Whole shopping list", kcal="{k} kcal and {p} g of protein",
               nx="The next four weeks", nxp="Every week has three dinners, one shopping list and a cooking plan by the minute.", more="All ready weeks", din="Dinner tonight", dinp="On the table within 45 minutes, for two to eight.", single="{n} single recipes for home",
               ban="An event for <span class=\"np2\">80</span>", banp="Menus with quantities, an order list and a prep plan by the day.", bl=[("Wedding banquet", "/plan/wedding-banquet-120-guests/"), ("Buffet dinner", "/plan/buffet-dinner-100-guests/"), ("Canapé reception", "/plan/canape-reception-100-guests/"), ("All event planners", "/plan/")],
               cal="Work it out", calp="Kitchen calculators that open at once, no sign-up.",
               lib="The library", libp="{n} tech cards in {c} collections, open to everyone. Search by dish, product or cuisine.", libs="Search {n} cards", liba="All collections", libg=[("Cuisines", "cuisine"), ("Dishes", "dish"), ("Pastry and bread", "pastry"), ("Events", "event")],
               app="Take it to the stove", appp="The free app scales a recipe, writes one shopping or order list and calls out the steps with timers. It works without a connection.", appi=("The app: a week of dinners", "The app: the shopping list"),
               kit="Need cards for your own menu?", kitp="Send your menu and get professional tech cards back, with food cost and allergens. The first 5 are free."),
    "es": dict(h1="Recetas en gramos, para cuatro en casa u ochenta en el pase", q="¿Para cuántos cocinas?", at="En casa", pro="En una cocina profesional",
               week="Semana {w}: {n}", wp="Cocina tres platos de una vez el domingo, {m} en total, y la cena está lista de lunes a viernes.", open="Abrir esta semana", all="Ver las 52 semanas",
               ph="{n} fichas técnicas que siguen a tus comensales", pp="Gramos, temperaturas, puntos APPCC y 14 alérgenos en cada ficha. Cambia el número y cambia cada línea.", browse="Ver las fichas", event="Planificar un evento",
               eat="{a} y {b}", days=["domingo", "lunes", "martes", "miércoles", "jueves", "viernes"], buy="Comprar para <span class=\"np\">4</span>", rest="y {n} líneas más", shop="Lista de la compra entera", kcal="{k} kcal y {p} g de proteína",
               nx="Las próximas cuatro semanas", nxp="Cada semana trae tres cenas, una lista de la compra y un plan de cocina minuto a minuto.", more="Todos los menús", din="Para cenar hoy", dinp="En la mesa en 45 minutos, para dos a ocho personas.", single="{n} recetas sueltas para casa",
               ban="Un evento para <span class=\"np2\">80</span>", banp="Menús con cantidades, lista de pedido y plan de producción por días (en inglés).", bl=[("Banquete de boda", "/plan/wedding-banquet-120-guests/"), ("Cena bufé", "/plan/buffet-dinner-100-guests/"), ("Recepción con canapés", "/plan/canape-reception-100-guests/"), ("Todos los planificadores", "/plan/")],
               cal="Calcular", calp="Calculadoras de cocina que se abren al momento, sin registro.",
               lib="La biblioteca", libp="{n} fichas técnicas en español, abiertas para todos. Busca por plato, producto o cocina.", libs="Buscar entre {n} fichas", liba="Todas las colecciones", libg=[("Cocinas", "cuisine"), ("Platos", "dish"), ("Pastelería y pan", "pastry"), ("Eventos", "event")],
               app="Llévala a los fogones", appp="La app gratis ajusta la receta, escribe una sola lista de la compra o de pedido y canta los pasos con temporizadores. Funciona sin conexión.", appi=("La app: una semana de cenas", "La app: la lista de la compra"),
               kit="¿Necesitas fichas para tu carta?", kitp="Envía tu carta y recibe fichas técnicas profesionales, con escandallo y alérgenos. Las 5 primeras son gratis."),
    "de": dict(h1="Rezepturen in Gramm, für zwanzig bis zweihundert Gäste", q="Für wie viele kochst du?", pro="",
               ph="{n} Rezepturen, die deinen Gästen folgen", pp="Gramm, Temperaturen, HACCP-Punkte und 14 Allergene auf jeder Karte. Ändere die Zahl, und jede Zeile folgt. Die Rezepturen sind auf Englisch.", browse="Rezepturen ansehen", event="Event planen",
               ban="Ein Event für <span class=\"np2\">80</span>", banp="Menüs mit Mengen, Bestellliste und Produktionsplan nach Tagen (Englisch).", bl=[("Hochzeitsbankett", "/plan/wedding-banquet-120-guests/"), ("Buffet", "/plan/buffet-dinner-100-guests/"), ("Canapé-Empfang", "/plan/canape-reception-100-guests/"), ("Alle Event-Planer", "/plan/")],
               cal="Nachrechnen", calp="Küchenrechner, die sofort offen sind, ohne Anmeldung.",
               lib="Die Bibliothek", libp="{n} Rezepturen in {c} Sammlungen, offen für alle, auf Englisch. Suche nach Gericht, Produkt oder Küche.", libs="{n} Rezepturen durchsuchen", liba="Alle Sammlungen", libg=[("Küchen der Welt", "cuisine"), ("Gerichte", "dish"), ("Patisserie und Brot", "pastry"), ("Events", "event")],
               app="Mit an den Herd", appp="Die kostenlose App skaliert die Rezeptur, schreibt eine Bestellliste und sagt die Schritte mit Timern an. Sie funktioniert ohne Verbindung.", appi=("Die App: eine Woche", "Die App: die Einkaufsliste"),
               kit="Rezepturen für deine eigene Karte?", kitp="Schick deine Karte und bekomme professionelle Rezepturen mit Wareneinsatz und Allergenen. Die ersten 5 sind kostenlos."),
}
NUM = {"home": (2, 4, 6, 8), "pro": (20, 40, 80, 200)}
TOOL_PIC = X.TOOL_PIC
SHELF = {  # one or two words under a tool on the shelf
    "en": dict(cost="Food cost", scale="Recipe scaler", trim="Gross and net", conv="Units", pans="Pans and trays", salt="Brine and salt", done="Doneness", lam="Lamination", bak="Baker's %", cool="Cooling", **{"yield": "Cooking yield"}),
    "es": dict(cost="Escandallo", scale="Escalar recetas", trim="Bruto y neto", conv="Unidades", pans="Bandejas GN", salt="Salmueras", done="Punto de cocción", lam="Laminado", bak="% panadero", cool="Enfriamiento", **{"yield": "Rendimiento"}),
    "de": dict(cost="Wareneinsatz", scale="Rezepte skalieren", trim="Brutto und netto", conv="Einheiten", pans="GN-Behälter", salt="Laken und Salz", done="Garstufen", lam="Tourieren", bak="Bäckerprozent", cool="Abkühlen", **{"yield": "Garverlust"})}
CALC = ("cost", "scale", "pans", "salt", "done")
# before the first paint: a visitor who picked 20 or more last time sees the professional part at once
PRO_HEAD = '<script>try{if(+localStorage.getItem("tq-n")>12)document.documentElement.className+=" pro"}catch(e){}</script>'
dur = HR.mins


def grams(g, lang="en"):
    t = f"{round(g / 10) / 100:g} kg" if g >= 1000 else f"{round(g / 5) * 5} g" if g >= 100 else f"{round(g)} g"
    return t.replace(".", ",") if lang != "en" else t


def to_buy(s, li, n=6):
    """The heaviest lines of the week for 2 people (4 portions of each dish), without what stands in the cupboard."""
    got = {}
    for d in s["dishes"]:
        for x in d["i"]:
            if x["home"] or "stock" in x["n"][0].lower() or x["g"] < 20: continue
            k = x["n"][li].split(",")[0].split(" (")[0]; got[k] = got.get(k, 0) + x["g"]
    top = sorted(got.items(), key=lambda x: -x[1])[:n]
    return top, sum(len(x) for x in s["shop"]) - len(top)


def stage(w, s, lang, ctx, first=True):
    """One week as four tickets on the rail: three dinners and the shopping list. Also printed into w.json for the other weeks."""
    li = LANGS.index(lang); t = HT[lang]; url = SE.PATH[lang] + s["id"] + "/"
    h = 'loading="eager" fetchpriority="low"' if first else 'loading="lazy"'
    tick = ""
    for d, days in sorted(zip(s["dishes"], s["days"]), key=lambda x: sorted(x[1])):  # Monday's dinner first
        a, b = sorted(days)[:2]
        tick += (f'<li class="tk"><p class="tks">{t["eat"].format(a=t["days"][a], b=t["days"][b])}</p><a href="{HR.address(ctx, d, lang)}"><img src="/img/big/{d["art"]}.webp" alt="" width="420" height="420" {h} decoding="async"><b>{e(d["n"][li])}</b></a>'
                 f'<p class="tkm">{dur(d["min"])}<span>{t["kcal"].format(k=d["nu"][3], p=d["nu"][0])}</span></p></li>')
    top, rest = to_buy(s, li)
    lines = "".join(f'<li><span>{e(k)}</span><b data-h="{g:g}">{grams(2 * g, lang)}</b></li>' for k, g in top)
    return (f'<div class="hm" data-week="{w}" data-src="/52-weeks/home-{lang}.json"><div class="hsay"><h2>{t["week"].format(w=w, n=e(s["n"][li]))}</h2><p>{t["wp"].format(m=dur(s["min"]))}</p><div class="acts"><a class="btn p" href="{url}">{t["open"]}</a><a class="btn" href="{Y.PATH[lang]}">{t["all"]}</a></div></div>'
            f'<ul class="tks4">{tick}<li class="tk buyt"><p class="tks">{t["buy"]}</p><ul class="bl">{lines}</ul><p class="tkm"><a href="{url}">{t["shop"]}</a><span>{t["rest"].format(n=rest)}</span></p></li></ul></div>')


def next_four(w, order, by, lang):
    li = LANGS.index(lang); t = Y.T[lang]
    return "".join(f'<li><a href="{SE.PATH[lang]}{s["id"]}/"><span class="wn">{t["wk"].format(w=k)}</span><img src="/img/big/{s["dishes"][0]["art"]}.webp" alt="" width="420" height="420" loading="lazy" decoding="async"><b>{e(s["n"][li])}</b><small>{e(", ".join(d["n"][li] for d in s["dishes"]))}</small></a></li>'
                   for k in [(w + i) % 52 + 1 for i in range(4)] for s in [by[order[k - 1]]])


# the collections are in English, the German front page says what is in them
COLL_DE = {"pan-asian": "Panasiatisch", "italian": "Italienisch", "french": "Französisch", "adriatic-balkan": "Adria und Balkan", "latin-american": "Lateinamerikanisch", "greek": "Griechisch", "indian": "Indisch", "middle-eastern": "Naher Osten",
           "eastern-european": "Osteuropäisch", "turkish": "Türkisch", "german-austrian": "Deutsch und österreichisch", "vegetarian-mains": "Vegetarische Hauptgerichte", "sauces": "Saucen", "breakfast": "Frühstück", "seafood-raw-bar": "Fisch und Meeresfrüchte",
           "sides": "Beilagen", "soups": "Suppen", "game": "Wild", "main-courses": "Hauptgerichte", "salads": "Salate", "starters": "Vorspeisen", "patisserie-boutique": "Pâtisserie", "gelato-frozen-desserts": "Gelato und Eisdesserts", "bakery-bread": "Brot und Gebäck",
           "gluten-free-bakery-pastry": "Glutenfrei backen", "a-la-carte-plated-desserts": "Tellerdesserts à la carte", "asian-patisserie": "Asiatische Pâtisserie", "celebration-wedding-cakes": "Fest- und Hochzeitstorten", "viennoiserie-lab": "Viennoiserie",
           "plated-banquet-wedding": "Bankett und Hochzeit", "modern-fine-dining": "Moderne Spitzenküche", "island-resort": "Inselhotel", "bowl-food-flying-dishes": "Bowls und Flying Buffet", "staff-canteen": "Personalkantine", "modern-bistro": "Modernes Bistro",
           "festive-holidays": "Feste und Feiertage"}
def home_body(lang, ctx, ticket, groups, n_rec, n_col, apps, countdown):
    """groups: {kind: [(name, address, count)]} of the collections. ticket: the HTML of the Béarnaise ticket (build_site.py)."""
    t = HT[lang]; px = "" if lang == "en" else "/" + lang; T = TOP[lang]
    two = lang != "de"
    nums = lambda k, on: "".join(f'<button type="button" value="{n}" aria-pressed="{"true" if n == on else "false"}">{n}</button>' for n in NUM[k])
    rail = f'<div class="rail"><div class="w"><p class="rq" id="rq-l">{t["q"]}</p><div class="sc" role="group" aria-labelledby="rq-l">'
    if two: rail += f'<div><span>{t["at"]}</span>{nums("home", 4)}</div>'
    rail += f'<div>{"<span>" + t["pro"] + "</span>" if t["pro"] else ""}{nums("pro", 0 if two else 80)}</div></div></div></div>'
    st = ""
    if two:
        w = Y.now_week(); order, by = ctx["order"], ctx["by"]
        st = stage(w, by[order[w - 1]], lang, ctx)
    cl = X.calc_links(lang); ci = dict(zip(X.C_ORDER, cl))
    pro = (f'<div class="pm2"><div class="hsay"><h2>{t["ph"].format(n=n_rec)}</h2><p>{t["pp"]}</p><div class="acts"><a class="btn p" href="{T["lib"][0]}">{t["browse"]}</a><a class="btn" href="/plan/">{t["event"]}</a></div></div>'
           f'<div class="tks4 tkp3">{ticket}<div class="tk"><p class="tks">{t["ban"]}</p><img src="/img/big/chef.webp" alt="" width="420" height="420" loading="lazy" decoding="async"><p>{t["banp"]}</p><ul class="bl">{"".join(f"<li><a href={chr(34)}{u}{chr(34)}>{n}</a></li>" for n, u in t["bl"])}</ul></div>'
           f'<div class="tk"><p class="tks">{t["cal"]}</p><img src="/img/big/t-cost.webp" alt="" width="420" height="420" loading="lazy" decoding="async"><p>{t["calp"]}</p><ul class="bl">{"".join(f"<li><a href={chr(34)}{ci[k][0]}{chr(34)}>{e(ci[k][1])}</a></li>" for k in CALC)}</ul></div></div></div>')
    hero = f'<section class="pass bleed{"" if two else " only"}"><div class="wall"><div class="w"><h1>{t["h1"]}</h1></div></div>{rail}<div class="w stg">{st}{pro}</div></section>'
    nx = ""
    if two:
        nx = (f'<section class="nx"><div class="sh"><h2>{t["nx"]}</h2><p>{t["nxp"]}</p></div><ul class="wk4" data-next>{next_four(w, order, by, lang)}</ul>'
              f'<p class="ln"><a href="{Y.PATH[lang]}">{t["all"]}</a><a href="{T["home"][0]}">{t["more"]}</a><a href="{HR.PATHS[lang]}">{t["single"].format(n=ctx["n_home"])}</a></p></section>')
        din = "".join(f'<li><a href="{HR.address(ctx, d, lang)}"><img src="/img/big/{d["art"]}.webp" alt="" width="520" height="520" loading="lazy" decoding="async"><b>{e(d["n"][0 if lang == "en" else 1])}</b><small>{HR.mins(d["min"])}</small></a></li>' for d in ctx["tonight"])
        nx += f'<section class="shf din"><div class="sh"><h2>{t["din"]}</h2><p>{t["dinp"]}</p></div><div class="shw2"><ul>{din}</ul></div></section>'
    if lang == "de": groups = {k: [(COLL_DE.get(u.strip("/").split("/")[-1], n), u, c) for n, u, c in g] for k, g in groups.items()}
    cols = "".join(f'<div><h3>{h}</h3><ul>{"".join(f"<li><a href={chr(34)}{u}{chr(34)}>{coll_pic(u)}<span>{e(n)}</span> <small>{c}</small></a></li>" for n, u, c in groups[k][:9])}</ul></div>' for h, k in t["libg"] if groups.get(k))
    lib = (f'<section class="lb bleed"><div class="w"><div class="sh"><h2>{t["lib"]}</h2><p>{t["libp"].format(n=n_rec, c=n_col)}</p><button class="ms" type="button" data-search=""><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>{t["libs"].format(n=n_rec)}</button></div>'
           f'<div class="lbc">{cols}</div><p class="ln"><a href="{T["lib"][0]}">{t["liba"]}</a></p></div></section>')
    shelf = "".join(f'<li><a href="{u}"><img src="/img/big/t-{TOOL_PIC[k]}.webp" alt="" width="384" height="384" loading="lazy" decoding="async"><b>{e(SHELF[lang].get(k) or n)}</b></a></li>' for k, (u, n) in ci.items())
    calc = f'<section class="shf"><div class="sh"><h2>{T["calc"][1]}</h2><p>{t["calp"]}</p></div><div class="shw2"><ul>{shelf}</ul></div></section>'
    end = (f'<section class="two2"><div class="ap"><div><h2>{t["app"]}</h2><p>{t["appp"]}</p>{apps}</div>{PR.phones(lang, t["appi"], " loading=\"lazy\"")}</div><div><h2>{t["kit"]}</h2><p>{t["kitp"]}</p><div class="acts"><a class="btn p" href="{px}/services/?k=0#enq">{G.KIT[lang]["free"][4]}</a><a class="btn" href="{px}/services/">{G.KIT_NAME[lang]}</a></div></div></section>')
    return hero + nx + lib + calc + f'<div class="cdx">{countdown}</div>' + end + '<script src="/s.js" defer></script><script src="/home.js" defer></script><script src="/fuego/f.js" defer></script><script src="/fuego/ui.js" defer></script>'


_HOT = re.compile(r"(?:(?:[≥≤]|&[lg]t;)[\s\u00a0]?)?\d[\d½¼¾⅓⅔.,]*(?:(?: ?[–-] ?| to | a )\d[\d½¼¾⅓⅔.,]*)?[\s\u00a0](?:°C|minutes?|minutos?|min|(?:hours?|horas?|h)(?:[\s\u00a0](?:and |y )?\d+[\s\u00a0]min(?:utes?|utos?)?)?)(?![\wáéíóú])|[½¼¾][\s\u00a0](?:hour|hora|h)\b")


def hot(text):
    """Times and temperatures stand out in a step, so the cook finds them at a glance."""
    return _HOT.sub(lambda m: f"<b>{m.group(0)}</b>", text)


def coll_pic(u):
    """The small drawing of a collection, by its address."""
    k = LK.ART["folders"].get(u.strip("/").split("/")[-1])
    return LK.small_pic(k, 44) if k else ""


def index_row(card):
    """A collection tile as a line of the index: the name and the number of cards."""
    u, n = re.search(r'href="([^"]+)"', card).group(1), re.search(r"<small>([\d,.]+)", card).group(1)
    pic = re.search(r'src="([^"]+)"', card).group(1)
    return f'<li><a href="{u}"><img src="{pic}" alt="" width="44" height="44" loading="lazy" decoding="async">{re.search(r"<b>(.*?)</b>", card).group(1)}<small>{n}</small></a></li>'


def big_pictures(root, out):
    """/img/big/<name>.webp: the engravings at 520 px (the calculators' ones, t-<name>, at 384 px), trimmed and cut out.

    The outline comes from the small drawing of the same name in img/dish or img/tool. A white rim shows on the dark
    theme only, so that a black pot does not melt into the page: on paper the pictures are multiplied and white is nothing."""
    src, dst = os.path.join(root, "tools/site-data/rich"), os.path.join(out, "img/big"); os.makedirs(dst, exist_ok=True)
    big = os.path.join(root, "tools/site-data/eng-big")
    try: from PIL import Image, ImageChops, ImageFilter
    except ImportError:  # the check of a pull request builds the site without Pillow
        for f in os.listdir(big): shutil.copy(os.path.join(big, f), os.path.join(dst, "t-" + f))
        return
    white = lambda size: Image.new("RGB", size, (255, 255, 255))
    ink = lambda p: ImageChops.difference(p, white(p.size)).convert("L").point(lambda v: 255 if v > 14 else 0).getbbox()

    def cut_out(p, small):
        x0, y0, x1, y1 = ink(p); m = Image.open(small).convert("RGBA").getchannel("A")
        m = m.crop(m.point(lambda v: 255 if v > 24 else 0).getbbox()).resize((x1 - x0, y1 - y0), Image.BICUBIC)
        inside = Image.new("L", p.size, 0); inside.paste(m, (x0, y0))
        inside = inside.point(lambda v: 255 if v > 200 else 0).filter(ImageFilter.MinFilter(5))
        a = ImageChops.lighter(p.convert("L").point(lambda v: max(0, min(255, round((252 - v) * 255 / 70)))), inside)  # outside the shape: as solid as its ink
        rim = a.point(lambda v: 255 if v > 110 else 0).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(1)).point(lambda v: round(v * .7))
        under = white(p.size).convert("RGBA"); under.putalpha(rim); top = p.convert("RGBA"); top.putalpha(a)
        return Image.alpha_composite(under, top)

    def tool(f):
        cut_out(Image.open(os.path.join(big, f)).convert("RGB"), os.path.join(root, "img/tool", f)).save(os.path.join(dst, "t-" + f), "WEBP", quality=72, method=4)
    def dish(f):
        p = Image.open(os.path.join(src, f)); p.draft("RGB", (600, 600)); p = p.convert("RGB").point(lambda v: min(255, round(v * 255 / 249)))
        p = p.crop(ink(p)); k = 520 / max(p.size); p = p.resize((round(p.width * k), round(p.height * k)), Image.LANCZOS)
        im = white((520, 520)); im.paste(p, ((520 - p.width) // 2, (520 - p.height) // 2))
        cut_out(im, os.path.join(root, "img/dish", f[:-8] + ".webp")).save(os.path.join(dst, f[:-8] + ".webp"), "WEBP", quality=70, method=4)
    with ThreadPoolExecutor(os.cpu_count()) as pool: list(pool.map(tool, sorted(os.listdir(big)))); list(pool.map(dish, sorted(f for f in os.listdir(src) if f.endswith("-1x1.jpg") and not os.path.exists(os.path.join(root, home_art.CARDS, f[:-8] + ".webp")))))


FOOT = {"en": ("At home", "Recipes", "Kitchen tools", "Learn", "Toquebook"), "es": ("En casa", "Fichas", "Herramientas", "Aprender", "Toquebook"), "de": ("Zu Hause", "Rezepturen", "Werkzeuge", "Lernen", "Toquebook")}


def footer(lang, px, switch, t, say, social, stickers, contact, extra):
    """All parts of the site in five short columns. t: words of the language (L), say: the line under the logo."""
    x = lambda k: (X.sn(k, lang), X.sp(k, lang)); en = lang == "en"; h = FOOT[lang]; T = TOP[lang]
    w = lambda a, b, c: {"en": a, "es": b, "de": c}[lang]
    hl = lang if lang in Y.PATH else "en"; tail = " (EN)" if lang == "de" else ""
    cols = [
        [(Y.T[hl]["nav"] + tail, Y.PATH[hl]), (w("Ready weeks", "Menús para la semana", "Meal-Prep-Sets (EN)"), SE.PATH[hl]), (w("Single recipes", "Recetas sueltas", "Einzelne Rezepte (EN)"), HR.PATHS[hl]), (w("How long food keeps", "Cuánto aguanta la comida", "Wie lange Essen hält (EN)"), SE.SK.URL[hl]), (SV.NAV[lang], SV.PATHS[hl])],
        [(t["cards"], T["lib"][0].split("#")[0]), (w("Search with filters", "Búsqueda con filtros (EN)", "Suche mit Filtern (EN)"), "/search/")] + ([("By ingredient", "/ingredient/"), ("By technique", "/technique/"), ("New this month", "/new/"), ("Quantities per person", "/portions/"), ("Tech card standard", "/standard/")] if en else []) + [x("hol")],
        [x("tools"), (w("Event planners", "Planificadores de eventos (EN)", "Event-Planer (EN)"), "/plan/"), x("ref")] + ([("Free kitchen templates", "/templates/")] if en else []),
        [x("gloss"), x("arts"), x("learn"), x("schools"), x("teams")],
        [(G.KIT_NAME[lang], px + "/services/"), (w("The app", "La app", "Die App"), G.APP_PATH[lang]), x("about")] + ([("Questions and answers", "/faq/"), ("Press kit", "/press/")] if en else []) + [(w("Fuego stickers", "Stickers de Fuego", "Fuego-Sticker"), stickers), (t["priv"], "/privacy"), (t["terms"], "/terms")],
    ]
    col = lambda head, ls: f'<div><h2 class="ft">{head}</h2>' + "".join(f'<a href="{u}">{n}</a>' for n, u in ls) + "</div>"
    return (f'<footer id="foot"><div class="w"><div class="fg">{"".join(col(a, b) for a, b in zip(h, cols))}</div>'
            f'<div class="fz2"><div><a class="logo" href="{px}/"><i></i>Toquebook</a><p>{say}</p></div><p class="soc">{social}</p></div>'
            f'<p class="fl">{switch}</p><p>{t["foot"]} <a href="{contact}">{contact[7:]}</a></p>{extra}</div></footer>')
