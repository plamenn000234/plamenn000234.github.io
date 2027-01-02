"""Extra sections of toquebook.app, built by tools/build_site.py.

Kitchen calculators, glossary, schools, kitchen teams and articles are in English, Spanish and German.
Reference tables (from the Learn lessons) and holiday menus (from the app's holiday packs) are in English,
like the tech cards. All text is our own.
"""
import datetime, html, json, os, re
import site_tools_guide as TG
import site_tools_faq as FQ
import site_look as LK

# ---------- section paths and names in the three languages ----------
SEC = {  # key: {lang: (path, nav name)}
    "tools": {"en": ("/tools/", "Calculators"), "es": ("/es/herramientas/", "Calculadoras"), "de": ("/de/werkzeuge/", "Rechner")},
    "gloss": {"en": ("/glossary/", "Glossary"), "es": ("/es/glosario/", "Glosario"), "de": ("/de/glossar/", "Glossar")},
    "arts": {"en": ("/articles/", "Articles"), "es": ("/es/articulos/", "Artículos"), "de": ("/de/artikel/", "Artikel")},
    "schools": {"en": ("/schools/", "For schools"), "es": ("/es/escuelas/", "Para escuelas"), "de": ("/de/kochschulen/", "Für Kochschulen")},
    "teams": {"en": ("/teams/", "For kitchen teams"), "es": ("/es/equipos/", "Para equipos"), "de": ("/de/kuechenteams/", "Für Küchenteams")},
    "ref": {"en": ("/reference/", "Reference tables"), "es": ("/reference/", "Tablas de referencia (EN)"), "de": ("/reference/", "Referenztabellen (EN)")},
    "learn": {"en": ("/learn/", "Free cooking course"), "es": ("/learn/", "Curso de cocina (EN)"), "de": ("/learn/", "Kochkurs (EN)")},
    "about": {"en": ("/about/", "About the author"), "es": ("/es/sobre-el-autor/", "Sobre el autor"), "de": ("/de/ueber-den-autor/", "Über den Autor")},
    "hol": {"en": ("/holidays/", "Holiday menus"), "es": ("/holidays/", "Menús festivos (EN)"), "de": ("/holidays/", "Feiertagsmenüs (EN)")},
}
LANGS = ("en", "es", "de")


# the engraving over each holiday on /holidays/
HOL_PIC = {"christmas": "roast", "new-year": "celebrate", "lunar-new-year": "dumpling", "valentines": "platedsweet", "ramadan": "dates", "easter": "egg", "mardi-gras": "crawfish",
           "st-patricks": "beer", "holi": "punch", "passover": "soup", "mothers-day": "cake", "eid-al-adha": "tagine", "summer-grill": "grill", "mid-autumn": "teapot",
           "oktoberfest": "pretzel", "diwali": "mochi", "halloween": "candy", "hanukkah": "choco", "thanksgiving": "pheasant"}


def sp(key, lang): return SEC[key][lang][0]
def sn(key, lang): return SEC[key][lang][1]
def alts_of(key, tail=None):
    """hreflang alternates for a section page; tail is {lang: sub-slug} for pages inside it."""
    return {l: SEC[key][l][0] + ((tail[l] + "/") if tail else "") for l in LANGS}


def calc_links(lang):
    """(url, name) of every web calculator, for the home page."""
    return [(sp("tools", lang) + C_TXT[k][lang]["slug"] + "/", C_TXT[k][lang]["h1"].split(":")[0]) for k in C_ORDER]


def footer_links(lang):
    return [(sp(k, lang), sn(k, lang)) for k in ("tools", "learn", "ref", "gloss", "hol", "arts", "schools", "teams", "about")]


W = {  # small interface words
    "en": dict(in_app="Open the free app", more_tools="All calculators", result="Result", read="Read", min="min read", app_line="These calculators are also in the free Toquebook app, with your own products and prices, offline.", app_read="The free Toquebook app holds the tech cards, a recipe scaler and the calculators. It works offline.",
               en_only="", tool_link="Calculator"),
    "es": dict(in_app="Abrir la app gratis", more_tools="Todas las calculadoras", result="Resultado", read="Leer", min="min de lectura", app_line="Estas calculadoras también están en la app gratuita Toquebook, con tus productos y precios, sin conexión.", app_read="La app gratuita Toquebook tiene las fichas técnicas, un escalador de recetas y las calculadoras. Funciona sin conexión.",
               en_only="El contenido de esta sección está en inglés.", tool_link="Calculadora"),
    "de": dict(in_app="Kostenlose App öffnen", more_tools="Alle Rechner", result="Ergebnis", read="Lesen", min="Min. Lesezeit", app_line="Diese Rechner gibt es auch in der kostenlosen Toquebook-App, mit deinen eigenen Produkten und Preisen, offline.", app_read="Die kostenlose Toquebook-App enthält die Rezepturen, einen Portionsrechner und die Küchenrechner. Sie funktioniert offline.",
               en_only="Die Inhalte dieses Bereichs sind auf Englisch.", tool_link="Rechner"),
}

# ---------- product names for the calculators (EN -> ES, DE) ----------
TR = {
    "Custom": ("Otro valor", "Eigener Wert"),
    "Onion, peeled": ("Cebolla, pelada", "Zwiebel, geschält"), "Carrot, peeled": ("Zanahoria, pelada", "Karotte, geschält"),
    "Potato, peeled by hand": ("Patata, pelada a mano", "Kartoffel, von Hand geschält"), "Potato, machine peeled": ("Patata, pelada a máquina", "Kartoffel, maschinell geschält"),
    "Celeriac": ("Apionabo", "Knollensellerie"), "Leek, white and light green": ("Puerro, blanco y verde claro", "Lauch, weiß und hellgrün"),
    "Garlic, peeled": ("Ajo, pelado", "Knoblauch, geschält"), "Cauliflower, florets": ("Coliflor, ramilletes", "Blumenkohl, Röschen"),
    "Broccoli, florets": ("Brócoli, ramilletes", "Brokkoli, Röschen"), "Cabbage, cored": ("Col, sin troncho", "Weißkohl, ohne Strunk"),
    "Fennel": ("Hinojo", "Fenchel"), "Asparagus, peeled": ("Espárrago, pelado", "Spargel, geschält"), "Mushrooms, trimmed": ("Champiñones, limpios", "Champignons, geputzt"),
    "Avocado": ("Aguacate", "Avocado"), "Pineapple": ("Piña", "Ananas"), "Melon": ("Melón", "Melone"), "Mango": ("Mango", "Mango"),
    "Lemon, juice only": ("Limón, solo zumo", "Zitrone, nur Saft"), "Beef tenderloin, trimmed": ("Solomillo de ternera, limpio", "Rinderfilet, pariert"),
    "Whole chicken → boneless meat": ("Pollo entero → carne sin hueso", "Ganzes Hähnchen → Fleisch ohne Knochen"),
    "Pork loin, bone in → boneless": ("Lomo de cerdo con hueso → sin hueso", "Schweinerücken mit Knochen → ohne Knochen"),
    "Whole salmon → skinless fillet": ("Salmón entero → lomo sin piel", "Ganzer Lachs → Filet ohne Haut"),
    "Whole round fish → fillets": ("Pescado redondo entero → filetes", "Ganzer Rundfisch → Filets"),
    "Whole flat fish → fillets": ("Pescado plano entero → filetes", "Ganzer Plattfisch → Filets"),
    "Mussels → meat": ("Mejillones → carne", "Miesmuscheln → Fleisch"), "Prawns, shell on → peeled": ("Gambas con cáscara → peladas", "Garnelen mit Schale → geschält"),
    # cooking yield
    "Salmon fillet": ("Lomo de salmón", "Lachsfilet"), "White fish": ("Pescado blanco", "Weißfisch"), "Chicken breast": ("Pechuga de pollo", "Hähnchenbrust"),
    "Beef tenderloin": ("Solomillo de ternera", "Rinderfilet"), "Pork neck": ("Cabezada de cerdo", "Schweinenacken"), "Beef striploin": ("Lomo bajo de ternera", "Rinderlende (Roastbeef)"),
    "Chicken thigh, boneless": ("Contramuslo de pollo sin hueso", "Hähnchenschenkel ohne Knochen"), "Pork loin": ("Lomo de cerdo", "Schweinerücken"),
    "Minced meat 80/20": ("Carne picada 80/20", "Hackfleisch 80/20"), "Meatballs": ("Albóndigas", "Fleischbällchen"), "Lamb leg": ("Pierna de cordero", "Lammkeule"),
    "Pork knuckle, boneless": ("Codillo de cerdo sin hueso", "Schweinshaxe ohne Knochen"),
    "Sous-vide": ("Sous-vide", "Sous-vide"), "Braise": ("Braseado", "Schmoren"), "Roast": ("Asado al horno", "Braten im Ofen"), "Grill": ("Parrilla", "Grillen"),
    # converter
    "Water, stock, wine": ("Agua, fondo, vino", "Wasser, Fond, Wein"), "Milk": ("Leche", "Milch"), "Cream 35 %": ("Nata 35 %", "Sahne 35 %"), "Oil": ("Aceite", "Öl"),
    "Butter, melted": ("Mantequilla derretida", "Butter, geschmolzen"), "Honey, glucose": ("Miel, glucosa", "Honig, Glukose"), "Flour": ("Harina", "Mehl"),
    "Sugar, caster": ("Azúcar blanquilla", "Zucker, fein"), "Icing sugar": ("Azúcar glas", "Puderzucker"), "Brown sugar, packed": ("Azúcar moreno, prensado", "Brauner Zucker, gepresst"),
    "Cocoa powder": ("Cacao en polvo", "Kakaopulver"), "Salt, fine": ("Sal fina", "Salz, fein"), "Salt, flaky": ("Sal en escamas", "Salzflocken"), "Rice, raw": ("Arroz crudo", "Reis, roh"),
    "Oats, rolled": ("Copos de avena", "Haferflocken"), "Breadcrumbs, dry": ("Pan rallado", "Semmelbrösel"), "Grated cheese": ("Queso rallado", "Geriebener Käse"), "Yogurt": ("Yogur", "Joghurt"),
    "tsp": ("cdta", "TL"), "tbsp": ("cda", "EL"), "cup (US)": ("taza (EE. UU.)", "Cup (US)"), "fl oz (US)": ("fl oz (EE. UU.)", "fl oz (US)"),
    "pint (US)": ("pinta (EE. UU.)", "Pint (US)"), "quart (US)": ("cuarto (EE. UU.)", "Quart (US)"),
    # salting
    "Scallops": ("Vieiras", "Jakobsmuscheln"), "Squid": ("Calamar", "Kalmar"), "Prawns": ("Gambas", "Garnelen"), "Salmon, trout": ("Salmón, trucha", "Lachs, Forelle"),
    "White fish fillet": ("Filete de pescado blanco", "Weißfischfilet"), "Chicken leg": ("Muslo de pollo", "Hähnchenkeule"), "Duck breast": ("Magret de pato", "Entenbrust"),
    "Whole chicken": ("Pollo entero", "Ganzes Hähnchen"), "Minced meat": ("Carne picada", "Hackfleisch"), "Beef steaks": ("Steaks de ternera", "Rindersteaks"),
    "Roast beef": ("Rosbif", "Roastbeef"), "Fish fillet": ("Filete de pescado", "Fischfilet"), "Turkey breast": ("Pechuga de pavo", "Putenbrust"),
    "Beef steak": ("Steak de ternera", "Rindersteak"), "Pork chop, lamb chop": ("Chuleta de cerdo o de cordero", "Schweine- oder Lammkotelett"),
    "just before cooking": ("justo antes de cocinar", "direkt vor dem Garen"),
    # doneness
    "Rare": ("Poco hecho", "Rare (blutig)"), "Medium rare": ("Al punto menos", "Medium rare"), "Medium": ("Al punto", "Medium"), "Medium well": ("Hecho", "Medium well"), "Well done": ("Muy hecho", "Durchgebraten"),
    "Deep red, cool centre": ("Rojo intenso, centro frío", "Tiefrot, kühler Kern"), "Red, warm centre": ("Rojo, centro tibio", "Rot, warmer Kern"), "Pink centre": ("Centro rosado", "Rosa Kern"),
    "Light pink trace": ("Ligero tono rosado", "Leicht rosa"), "Grey-brown": ("Gris parduzco", "Graubraun"),
    "Medium (blush pink)": ("Al punto (rosa pálido)", "Medium (zartrosa)"), "Pork belly, shoulder (slow)": ("Panceta, paleta (cocción lenta)", "Bauch, Schulter (langsam gegart)"),
    "Pale pink, juicy": ("Rosa pálido, jugoso", "Zartrosa, saftig"), "White, no pink": ("Blanco, sin rosa", "Weiß, ohne Rosa"), "Pulls apart": ("Se deshace", "Zerfällt"),
    "Chicken thigh, leg": ("Contramuslo, muslo de pollo", "Hähnchenschenkel, Keule"), "Whole chicken (thigh)": ("Pollo entero (en el muslo)", "Ganzes Hähnchen (an der Keule)"),
    "Duck breast (pink)": ("Magret de pato (rosado)", "Entenbrust (rosa)"), "White, juices clear": ("Blanco, jugos claros", "Weiß, klarer Saft"),
    "Tender, falls off the bone": ("Tierno, se separa del hueso", "Zart, löst sich vom Knochen"), "Juices clear at the joint": ("Jugos claros en la articulación", "Klarer Saft am Gelenk"),
    "Rosy, fat rendered": ("Rosado, grasa fundida", "Rosa, Fett ausgelassen"), "Tuna, rare": ("Atún, poco hecho", "Thunfisch, rare"), "Salmon, medium": ("Salmón, al punto", "Lachs, medium"),
    "Salmon, cooked through": ("Salmón, hecho", "Lachs, durchgegart"), "White fish (cod, sea bass)": ("Pescado blanco (bacalao, lubina)", "Weißfisch (Kabeljau, Wolfsbarsch)"),
    "Seared outside, raw centre": ("Sellado fuera, crudo dentro", "Außen angebraten, innen roh"), "Translucent, flakes slightly": ("Translúcido, se lamina un poco", "Glasig, blättert leicht"),
    "Opaque, flakes": ("Opaco, se lamina", "Opak, blättert"), "Opaque, flakes easily": ("Opaco, se lamina fácilmente", "Opak, blättert leicht"),
    "Steak 2–3 cm": ("Steak de 2–3 cm", "Steak 2–3 cm"), "Thick steak, tomahawk, picanha": ("Steak grueso, tomahawk, picaña", "Dickes Steak, Tomahawk, Picanha"),
    "Chicken breast / thigh": ("Pechuga / contramuslo de pollo", "Hähnchenbrust / -\u2060schenkel"), "Pork neck, chops": ("Cabezada, chuletas de cerdo", "Schweinenacken, Koteletts"),
    "Lamb rack": ("Costillar de cordero", "Lammkarree"), "Whole roast": ("Asado entero", "Ganzer Braten"), "15–20 min, loosely covered": ("15–20 min, tapado sin apretar", "15–20 Min., locker abgedeckt"),
}


def tr(s, lang):
    if lang == "en": return s
    t = TR.get(s)
    return t[0 if lang == "es" else 1] if t else s


def mid(s):
    n = [float(x.replace(",", ".")) for x in re.findall(r"\d+(?:[.,]\d+)?", s)]
    return round(sum(n[:2]) / len(n[:2]), 2) if n else 0


# prep-plan lines that name a dish the set menu does not have (the app's pack text changes with its next release)
PLAN_FIX = {"Blanch the potatoes for roasting. Assemble the Yule log and the trifles. Christmas Eve dinners: carp, julbord, fish dishes.":
            "Blanch the potatoes for roasting. Assemble the Yule log. Christmas Eve dinners: carp, julbord, fish dishes."}


# ---------- calculator page parts ----------
FLD_MAX = {"s1": 6, "s2": 6, "l": 99, "tr": 90, "eg": 10000}  # folds, trim loss, offcuts, eggs; a % field stops at 100


def fld(id_, label, val, unit="", step="any"):
    lo = "" if id_ in ("t", "c1") else ' min="0"'  # only a temperature can be below zero
    hi = FLD_MAX.get(id_) or (100 if unit == "%" else 0)
    lim = lo + (f' max="{hi}"' if hi else "")
    if unit == "%" and label.endswith(" %"): label = label[:-2]  # "VAT %" with a % box after the number says it twice
    return f'<label class="f"><span>{label}</span><span class="in"><input id="{id_}" type="number" inputmode="decimal" step="{step}"{lim} value="{val}">{f"<i>{unit}</i>" if unit else ""}</span></label>'


def sel(id_, label, opts, cur=0):
    o = "".join(f'<option value="{v}"{" selected" if i == cur else ""}{a}>{t.replace(" · ", ": ", 1).replace(" · ", ", ")}</option>' for i, (v, t, a) in enumerate((x if len(x) == 3 else (x[0], x[1], "")) for x in opts))
    return f'<label class="f"><span>{label}</span><select id="{id_}">{o}</select></label>'


def outs(items):
    return '<div class="outs">' + "".join(f'<div><span>{l}</span><b id="{i}">–</b>{f"<i>{u}</i>" if u else ""}</div>' for i, l, u in items) + "</div>"


def rows_of(learn, lid, n):
    for m in learn["mods"]:
        for x in m["L"]:
            if x["id"] == lid: return x["tb"][n]["r"]
    return []


TRIM = [["Onion, peeled", 12], ["Carrot, peeled", 18], ["Potato, peeled by hand", 25], ["Potato, machine peeled", 20], ["Celeriac", 35], ["Leek, white and light green", 40], ["Garlic, peeled", 15], ["Cauliflower, florets", 40], ["Broccoli, florets", 35], ["Cabbage, cored", 20], ["Fennel", 30], ["Asparagus, peeled", 40], ["Mushrooms, trimmed", 5], ["Avocado", 30], ["Pineapple", 45], ["Melon", 45], ["Mango", 35], ["Lemon, juice only", 65], ["Beef tenderloin, trimmed", 22], ["Whole chicken → boneless meat", 38], ["Pork loin, bone in → boneless", 25], ["Whole salmon → skinless fillet", 45], ["Whole round fish → fillets", 55], ["Whole flat fish → fillets", 60], ["Mussels → meat", 75], ["Prawns, shell on → peeled", 45]]
DENS = [["Water, stock, wine", 1], ["Milk", 1.03], ["Cream 35 %", 1.0], ["Oil", 0.92], ["Butter, melted", 0.91], ["Honey, glucose", 1.42], ["Flour", 0.53], ["Sugar, caster", 0.85], ["Icing sugar", 0.56], ["Brown sugar, packed", 0.93], ["Cocoa powder", 0.42], ["Salt, fine", 1.2], ["Salt, flaky", 0.6], ["Rice, raw", 0.85], ["Oats, rolled", 0.38], ["Breadcrumbs, dry", 0.45], ["Grated cheese", 0.42], ["Yogurt", 1.04]]
UNITS = [["g", 1, 0], ["kg", 1000, 0], ["oz", 28.3495, 0], ["lb", 453.592, 0], ["ml", 1, 1], ["l", 1000, 1], ["tsp", 4.929, 1], ["tbsp", 14.787, 1], ["cup (US)", 236.59, 1], ["fl oz (US)", 29.574, 1], ["pint (US)", 473.18, 1], ["quart (US)", 946.35, 1]]
PANS = [["GN 2/1 · 650×530", 630 * 510], ["GN 1/1 · 530×325", 510 * 305], ["GN 2/3 · 354×325", 335 * 305], ["GN 1/2 · 325×265", 305 * 245], ["GN 1/3 · 325×176", 305 * 158], ["GN 1/4 · 265×162", 245 * 142], ["GN 1/6 · 176×162", 158 * 142], ["GN 1/9 · 176×108", 158 * 90], ["60×40 tray", 580 * 380]]

C_TXT = {  # calculator texts: slug, title, h1, lead, labels, note
    "scale": {
        "en": dict(slug="recipe-scaler", h1="Recipe scaler: convert a recipe to any number of portions", desc="Scale a recipe up or down: paste the ingredients with grams, set the portions you have and the portions you need. Free recipe scaler for chefs and banquet kitchens.",
                   lead="Paste the ingredients, one per line, with the weight at the end. Set how many portions the recipe makes and how many you need.",
                   l=["Ingredients, one per line: name and amount", "Recipe makes (portions)", "I need (portions)", "Ingredient", "Recipe", "Scaled", "Factor", "Total weight", "Portion weight"],
                   ex="Milk 1000 g\nButter 60 g\nFlour 60 g\nSalt 6 g\nNutmeg 0.5 g",
                   note="Salt, spices, gelatine and raising agents: scale, then taste and check; very large batches often need a little less. Cooking times do not scale with the weight: use core temperatures. Every Toquebook tech card scales the same way on its own page."),
        "es": dict(slug="escalar-recetas", h1="Escalar recetas: convierte una receta a cualquier número de raciones", desc="Escala una receta hacia arriba o hacia abajo: pega los ingredientes con gramos, indica las raciones que tienes y las que necesitas. Calculadora gratuita para chefs y banquetes.",
                   lead="Pega los ingredientes, uno por línea, con el peso al final. Indica cuántas raciones da la receta y cuántas necesitas.",
                   l=["Ingredientes, uno por línea: nombre y cantidad", "La receta da (raciones)", "Necesito (raciones)", "Ingrediente", "Receta", "Escalado", "Factor", "Peso total", "Peso por ración"],
                   ex="Leche 1000 g\nMantequilla 60 g\nHarina 60 g\nSal 6 g\nNuez moscada 0,5 g",
                   note="Sal, especias, gelatina y gasificantes: escala, prueba y corrige; en lotes muy grandes suele hacer falta algo menos. Los tiempos de cocción no se escalan con el peso: usa la temperatura interior. Cada ficha técnica de Toquebook se escala igual en su propia página."),
        "de": dict(slug="rezept-umrechner", h1="Rezept-Umrechner: Rezepte auf jede Portionenzahl umrechnen", desc="Rezept hoch- oder herunterrechnen: Zutaten mit Gramm einfügen, vorhandene und benötigte Portionen eingeben. Kostenloser Rezeptrechner für Köche und Bankettküchen.",
                   lead="Füge die Zutaten ein, eine pro Zeile, mit dem Gewicht am Ende. Gib an, für wie viele Portionen das Rezept ist und wie viele du brauchst.",
                   l=["Zutaten, eine pro Zeile: Name und Menge", "Rezept ergibt (Portionen)", "Ich brauche (Portionen)", "Zutat", "Rezept", "Umgerechnet", "Faktor", "Gesamtgewicht", "Portionsgewicht"],
                   ex="Milch 1000 g\nButter 60 g\nMehl 60 g\nSalz 6 g\nMuskatnuss 0,5 g",
                   note="Salz, Gewürze, Gelatine und Triebmittel: umrechnen, dann abschmecken und prüfen; sehr große Mengen brauchen oft etwas weniger. Garzeiten wachsen nicht mit dem Gewicht: nach Kerntemperatur garen. Jede Toquebook-Rezeptur lässt sich auf ihrer eigenen Seite genauso umrechnen."),
    },
    "cost": {
        "en": dict(slug="food-cost-calculator", h1="Food cost calculator: recipe costing and menu price", desc="Work out the menu price from the portion cost and your target food cost %, with VAT. Check the food cost of an existing menu price. Free calculator for chefs.",
                   lead="Portion cost and target food cost % give the menu price, with and without VAT. Type a menu price to check its food cost.",
                   l=["Portion cost", "VAT %", "Target food cost %", "Menu price with VAT", "Price, net", "Gross profit", "Check a menu price (with VAT)", "Food cost of that price", "Profit per portion"],
                   note="Portion cost = recipe cost ÷ portions, using as-bought prices adjusted for trim and cooking loss. Most restaurants aim for 25–35 % food cost; banquets and buffets for 25–30 %."),
        "es": dict(slug="calculadora-escandallo", h1="Calculadora de escandallo y precio de carta", desc="Calcula el precio de carta a partir del coste por ración y el % de food cost objetivo, con IVA. Comprueba el food cost de un precio. Calculadora gratuita para chefs.",
                   lead="Con el coste por ración y el % de food cost objetivo obtienes el precio de carta, con y sin IVA. Escribe un precio para comprobar su food cost.",
                   l=["Coste por ración", "IVA %", "Food cost objetivo %", "Precio de carta con IVA", "Precio sin IVA", "Margen bruto", "Comprobar un precio (con IVA)", "Food cost de ese precio", "Margen por ración"],
                   note="Coste por ración = coste de la receta ÷ raciones, con precios de compra ajustados por merma y pérdida de cocción. La mayoría de restaurantes buscan un 25–35 % de food cost; banquetes y bufés un 25–30 %."),
        "de": dict(slug="wareneinsatz-rechner", h1="Wareneinsatz- und Verkaufspreisrechner", desc="Verkaufspreis aus Portionskosten und Ziel-Wareneinsatz berechnen, mit Mehrwertsteuer. Wareneinsatz eines Preises prüfen. Kostenloser Rechner für Köche.",
                   lead="Portionskosten und Ziel-Wareneinsatz ergeben den Verkaufspreis, brutto und netto. Gib einen Kartenpreis ein, um seinen Wareneinsatz zu prüfen.",
                   l=["Portionskosten", "MwSt. %", "Ziel-Wareneinsatz %", "Kartenpreis brutto", "Preis netto", "Rohertrag", "Kartenpreis prüfen (brutto)", "Wareneinsatz dieses Preises", "Rohertrag pro Portion"],
                   note="Portionskosten = Rezepturkosten ÷ Portionen, mit Einkaufspreisen inklusive Putz- und Garverlust. Die meisten Restaurants zielen auf 25–35 % Wareneinsatz, Bankett und Buffet auf 25–30 %."),
    },
    "trim": {
        "en": dict(slug="trim-loss-calculator", h1="Gross and net weight: trim loss calculator", desc="How much to buy and what you get after peeling, trimming and filleting. Typical trim loss for vegetables, fruit, meat and fish, and the cost of a net kilo.",
                   lead="What you buy (gross) and what you get after cleaning (net). Pick a product for a typical trim loss, or type your own %.",
                   l=["Product", "Trim loss", "I have / I need", "I have this gross weight", "I need this net weight", "Weight", "Price per kg, as bought", "Gross (buy)", "Net (you get)", "Waste", "Cost per net kg", "Yield"],
                   note="Typical values. Weigh your own trim a few times: size, season and the cook change it. Cooking loss is a second step: use the cooking yield calculator."),
        "es": dict(slug="calculadora-bruto-neto-merma", h1="Peso bruto y neto: calculadora de merma", desc="Cuánto comprar y cuánto queda tras pelar, limpiar y filetear. Mermas típicas de verduras, fruta, carne y pescado, y el coste del kilo neto.",
                   lead="Lo que compras (bruto) y lo que queda tras limpiar (neto). Elige un producto para una merma típica o escribe tu propio %.",
                   l=["Producto", "Merma", "Tengo / Necesito", "Tengo este peso bruto", "Necesito este peso neto", "Peso", "Precio por kg de compra", "Bruto (comprar)", "Neto (queda)", "Merma", "Coste del kg neto", "Rendimiento"],
                   note="Valores típicos. Pesa tus propias mermas varias veces: el tamaño, la temporada y el cocinero las cambian. La pérdida por cocción es otro paso: usa la calculadora de rendimiento."),
        "de": dict(slug="brutto-netto-putzverlust-rechner", h1="Brutto und netto: Putzverlust-Rechner", desc="Wie viel einkaufen und was nach Schälen, Putzen und Filetieren bleibt. Typischer Putzverlust für Gemüse, Obst, Fleisch und Fisch und die Kosten pro Netto-Kilo.",
                   lead="Was du einkaufst (brutto) und was nach dem Putzen bleibt (netto). Wähle ein Produkt für einen typischen Putzverlust oder gib deinen eigenen Wert ein.",
                   l=["Produkt", "Putzverlust", "Ich habe / Ich brauche", "Ich habe dieses Bruttogewicht", "Ich brauche dieses Nettogewicht", "Gewicht", "Einkaufspreis pro kg", "Brutto (einkaufen)", "Netto (bleibt)", "Abfall", "Kosten pro Netto-kg", "Ausbeute"],
                   note="Typische Werte. Wiege deinen eigenen Putzverlust einige Male: Größe, Saison und Koch verändern ihn. Garverlust ist ein zweiter Schritt: nutze den Garausbeute-Rechner."),
    },
    "yield": {
        "en": dict(slug="cooking-yield-calculator", h1="Cooking yield calculator: raw to cooked weight", desc="Cooked weight from raw weight for meat and fish by method: sous-vide, braise, roast, grill. How much raw meat to buy for the cooked weight you need.",
                   lead="Meat and fish lose water when cooked. Pick the product and the method to see the cooked weight, or how much raw to buy for the cooked weight you need.",
                   l=["Product", "Method", "Raw weight", "Cooked weight needed", "Cooked", "Loss", "Buy raw", "Yield"],
                   note="Yields are averages from kitchen tests. Weigh your own: equipment, cut and the core temperature change the numbers."),
        "es": dict(slug="calculadora-rendimiento-coccion", h1="Calculadora de rendimiento: de crudo a cocinado", desc="Peso cocinado a partir del peso crudo de carne y pescado según el método: sous-vide, braseado, horno, parrilla. Cuánta carne cruda comprar.",
                   lead="La carne y el pescado pierden agua al cocinarse. Elige producto y método para ver el peso cocinado, o cuánto crudo comprar para el peso cocinado que necesitas.",
                   l=["Producto", "Método", "Peso crudo", "Peso cocinado necesario", "Cocinado", "Pérdida", "Comprar en crudo", "Rendimiento"],
                   note="Rendimientos medios de pruebas en cocina. Haz tus propias pruebas: el equipo, el corte y la temperatura interior cambian los números."),
        "de": dict(slug="garausbeute-rechner", h1="Garverlust-Rechner: Garausbeute von roh zu gegart", desc="Gargewicht aus Rohgewicht für Fleisch und Fisch nach Garmethode: Sous-vide, Schmoren, Braten, Grillen. Wie viel Rohware für das benötigte Gargewicht.",
                   lead="Fleisch und Fisch verlieren beim Garen Wasser. Wähle Produkt und Methode für das Gargewicht, oder wie viel Rohware du für das benötigte Gargewicht kaufst.",
                   l=["Produkt", "Garmethode", "Rohgewicht", "Benötigtes Gargewicht", "Gegart", "Verlust", "Roh einkaufen", "Ausbeute"],
                   note="Durchschnittswerte aus Küchentests. Mach eigene Tests: Gerät, Zuschnitt und Kerntemperatur verändern die Zahlen."),
    },
    "conv": {
        "en": dict(slug="kitchen-unit-converter", h1="Kitchen unit converter: grams, cups, spoons, °C and °F", desc="Convert grams to cups, tablespoons and ml with the real density of flour, sugar, butter and other products. Oven °C to °F and eggs in grams.",
                   lead="Cups and spoons measure volume, so the grams depend on the product. Pick it, type the amount and unit.",
                   l=["Amount", "Unit", "Product (for cups and spoons)", "Oven temperature", "°C → °F", "°F → °C", "Eggs, size L", "Whole, out of shell", "Yolks", "Whites", "Temperature, °C or °F", "Number of eggs"],
                   note="For pastry, weigh: cups depend on how they are filled. Egg L ≈ 63 g in shell: 55 g out of shell, 18 g yolk, 35 g white."),
        "es": dict(slug="conversor-medidas-cocina", h1="Conversor de medidas de cocina: gramos, tazas, cucharadas, °C y °F", desc="Convierte gramos en tazas, cucharadas y ml con la densidad real de harina, azúcar, mantequilla y otros productos. °C a °F y huevos en gramos.",
                   lead="Tazas y cucharas miden volumen, así que los gramos dependen del producto. Elígelo y escribe cantidad y unidad.",
                   l=["Cantidad", "Unidad", "Producto (para tazas y cucharas)", "Temperatura del horno", "°C → °F", "°F → °C", "Huevos, talla L", "Enteros, sin cáscara", "Yemas", "Claras", "Temperatura, °C o °F", "Número de huevos"],
                   note="En pastelería, pesa: las tazas dependen de cómo se llenan. Huevo L ≈ 63 g con cáscara: 55 g sin cáscara, 18 g de yema, 35 g de clara."),
        "de": dict(slug="kuechen-einheitenrechner", h1="Küchen-Einheitenrechner: Gramm, Cups, Löffel, °C und °F", desc="Gramm in Cups, Esslöffel und ml umrechnen, mit der echten Dichte von Mehl, Zucker, Butter und anderen Produkten. Ofen °C in °F und Eier in Gramm.",
                   lead="Cups und Löffel messen Volumen, die Gramm hängen also vom Produkt ab. Wähle es, gib Menge und Einheit ein.",
                   l=["Menge", "Einheit", "Produkt (für Cups und Löffel)", "Ofentemperatur", "°C → °F", "°F → °C", "Eier, Größe L", "Ganz, ohne Schale", "Eigelb", "Eiweiß", "Temperatur, °C oder °F", "Anzahl der Eier"],
                   note="In der Patisserie wiegen: Cups hängen davon ab, wie sie gefüllt werden. Ei L ≈ 63 g mit Schale: 55 g ohne Schale, 18 g Eigelb, 35 g Eiweiß."),
    },
    "pans": {
        "en": dict(slug="gastronorm-pan-calculator", h1="Gastronorm pan calculator: scale a recipe to another pan", desc="Scale a recipe from one gastronorm pan, tray or round tin to another by area. GN 2/1, 1/1, 2/3, 1/2, 1/3, 1/4, 1/6, 1/9 and 60×40 trays.",
                   lead="Same depth of filling, different pan: the recipe scales by the area of the pan. Round tins by diameter.",
                   l=["Recipe is for", "I bake in", "Round tin, diameter", "Quantity in the recipe (any unit)", "Multiply by", "New quantity", "Round tin"],
                   note="GN sizes use the inside of the pan. A thicker layer bakes longer: about +25 % time for each extra 1 cm of depth; check the core."),
        "es": dict(slug="calculadora-bandejas-gastronorm", h1="Calculadora de bandejas gastronorm: adapta la receta a otra bandeja", desc="Adapta una receta de una bandeja gastronorm, placa o molde redondo a otro por superficie. GN 2/1, 1/1, 2/3, 1/2, 1/3, 1/4, 1/6, 1/9 y placas 60×40.",
                   lead="Misma altura de relleno, otra bandeja: la receta cambia según la superficie. Moldes redondos por diámetro.",
                   l=["La receta es para", "Yo uso", "Molde redondo, diámetro", "Cantidad de la receta (cualquier unidad)", "Multiplicar por", "Nueva cantidad", "Molde redondo"],
                   note="Las medidas GN son interiores. Una capa más gruesa tarda más: unos +25 % de tiempo por cada cm extra; comprueba el interior."),
        "de": dict(slug="gastronorm-rechner", h1="Gastronorm-Rechner: Rezept auf einen anderen Behälter umrechnen", desc="Rezept von einem GN-Behälter, Blech oder runder Form auf einen anderen umrechnen, nach Fläche. GN 2/1, 1/1, 2/3, 1/2, 1/3, 1/4, 1/6, 1/9 und Bleche 60×40.",
                   lead="Gleiche Füllhöhe, anderer Behälter: das Rezept ändert sich mit der Fläche. Runde Formen nach Durchmesser.",
                   l=["Rezept ist für", "Ich backe in", "Runde Form, Durchmesser", "Menge im Rezept (beliebige Einheit)", "Multiplizieren mit", "Neue Menge", "Runde Form"],
                   note="GN-Maße sind Innenmaße. Eine dickere Schicht braucht länger: etwa +25 % Zeit pro zusätzlichem Zentimeter; Kerntemperatur prüfen."),
    },
    "salt": {
        "en": dict(slug="brine-and-salt-calculator", h1="Brine and salt calculator for meat and fish", desc="How much salt for dry salting and quick brines: percentages and times for fish, seafood, chicken, beef, pork and lamb, with the water to cover the product.",
                   lead="Salt as a % of the weight seasons evenly every time. Dry salting is % of the product; a brine is % of the water.",
                   l=["Product", "Dry salting", "Brine (salt in water)", "Weight of the product", "Salt %", "Brine container", "In a bag · 1 : 1", "In a container · 1.5 : 1", "Fine salt", "Water", "Time"],
                   note="Keep brines at 0–4 °C. Rinse and pat dry after brining. Dry-salted products rest uncovered on a rack in the fridge."),
        "es": dict(slug="calculadora-salmuera-sal", h1="Calculadora de salmuera y sal para carne y pescado", desc="Cuánta sal para salar en seco y para salmueras rápidas: porcentajes y tiempos para pescado, marisco, pollo, ternera, cerdo y cordero, con el agua para cubrir.",
                   lead="La sal en % del peso sazona igual cada vez. En seco es % del producto; la salmuera es % del agua.",
                   l=["Producto", "Salado en seco", "Salmuera (sal en agua)", "Peso del producto", "Sal %", "Recipiente", "En bolsa · 1 : 1", "En recipiente · 1,5 : 1", "Sal fina", "Agua", "Tiempo"],
                   note="Mantén las salmueras a 0–4 °C. Enjuaga y seca después. Lo salado en seco reposa sin tapar sobre rejilla en la cámara."),
        "de": dict(slug="lake-und-salz-rechner", h1="Pökellake- und Salzrechner für Fleisch und Fisch", desc="Wie viel Salz zum Trockensalzen und für schnelle Laken: Prozente und Zeiten für Fisch, Meeresfrüchte, Hähnchen, Rind, Schwein und Lamm, mit dem Wasser zum Bedecken.",
                   lead="Salz in % vom Gewicht würzt jedes Mal gleich. Trocken: % vom Produkt; Lake: % vom Wasser.",
                   l=["Produkt", "Trockensalzen", "Lake (Salz in Wasser)", "Gewicht des Produkts", "Salz %", "Behälter", "Im Beutel · 1 : 1", "Im Behälter · 1,5 : 1", "Feines Salz", "Wasser", "Zeit"],
                   note="Laken bei 0–4 °C halten. Danach abspülen und trocken tupfen. Trocken gesalzene Produkte offen auf einem Gitter im Kühlraum ruhen lassen."),
    },
    "done": {
        "en": dict(slug="meat-doneness-temperatures", h1="Meat and fish doneness: core temperatures", desc="Core temperatures for beef, lamb, pork, poultry and fish: when to pull, the temperature after resting, how it looks, and resting times.",
                   lead="Pull the meat a few degrees before the target: the core rises 2–5 °C while it rests.",
                   l=["Beef & lamb", "Pork", "Poultry", "Fish", "Doneness", "Pull at", "After rest", "Look", "Resting", "Cut", "Rest"],
                   notes=["Probe the thickest part, away from the bone.", "Whole cuts are safe at 63 °C core after 5 min rest. Minced pork and sausages: 75 °C.", "Chicken and turkey 75 °C core, or 65 °C held 10 min. Duck breast is served pink.", "Fish served below 60 °C must be frozen first (−20 °C for 24 h) against parasites."],
                   note="Check the rules for your country and your HACCP plan: some require higher core temperatures for guests at risk."),
        "es": dict(slug="temperaturas-punto-coccion-carne", h1="Puntos de cocción de carne y pescado: temperaturas interiores", desc="Temperaturas interiores para ternera, cordero, cerdo, aves y pescado: cuándo sacar, la temperatura tras el reposo, el aspecto y los tiempos de reposo.",
                   lead="Saca la carne unos grados antes: el interior sube 2–5 °C durante el reposo.",
                   l=["Ternera y cordero", "Cerdo", "Aves", "Pescado", "Punto", "Sacar a", "Tras reposo", "Aspecto", "Reposo", "Pieza", "Reposo"],
                   notes=["Pincha la parte más gruesa, lejos del hueso.", "Las piezas enteras son seguras a 63 °C interior tras 5 min de reposo. Cerdo picado y salchichas: 75 °C.", "Pollo y pavo 75 °C interior, o 65 °C mantenidos 10 min. El magret se sirve rosado.", "El pescado servido por debajo de 60 °C debe congelarse antes (−20 °C durante 24 h) por los parásitos."],
                   note="Consulta la normativa de tu país y tu plan APPCC: algunas exigen temperaturas más altas para clientes de riesgo."),
        "de": dict(slug="garstufen-kerntemperaturen", h1="Garstufen von Fleisch und Fisch: Kerntemperaturen", desc="Kerntemperaturen für Rind, Lamm, Schwein, Geflügel und Fisch: wann herausnehmen, die Temperatur nach dem Ruhen, das Aussehen und die Ruhezeiten.",
                   lead="Nimm das Fleisch einige Grad vorher heraus: der Kern steigt beim Ruhen um 2–5 °C.",
                   l=["Rind & Lamm", "Schwein", "Geflügel", "Fisch", "Garstufe", "Herausnehmen bei", "Nach dem Ruhen", "Aussehen", "Ruhezeit", "Stück", "Ruhen"],
                   notes=["Am dicksten Teil messen, nicht am Knochen.", "Ganze Stücke sind bei 63 °C Kerntemperatur nach 5 Min. Ruhe sicher. Schweinehack und Würste: 75 °C.", "Hähnchen und Pute 75 °C Kern, oder 65 °C für 10 Min. Entenbrust wird rosa serviert.", "Fisch, der unter 60 °C serviert wird, muss vorher gefroren werden (−20 °C für 24 h), gegen Parasiten."],
                   note="Prüfe die Vorschriften deines Landes und dein HACCP-Konzept: manche verlangen höhere Kerntemperaturen für Risikogruppen."),
    },
}
# 22.12 cleanup item 8: three calculators for searches that already reached the site before 13.12
# ("croissant layer calculator", "laminating pastry", "cook chill process", "blast chilling", "pastry ratio", "preferment")
C_TXT.update({
    "lam": {
        "en": dict(slug="lamination-calculator", h1="Lamination calculator: croissant and puff pastry layers and butter", desc="Butter weight, total dough and the number of butter layers for croissant, Danish and puff pastry from your folds. How many pieces the dough gives.",
                   lead="Pick a dough or set your own folds. The calculator gives the butter to lock in, the layers after folding and how many pieces you cut.",
                   l=["Dough", "Dough base (détrempe)", "Butter, % of the dough base", "Single folds (×3)", "Double folds (×4)", "Piece weight", "Trim and offcuts", "Butter to lock in", "Laminated dough", "Butter layers", "Dough layers", "Pieces"],
                   p=["Croissant · 3 single folds", "Croissant · 1 double + 1 single", "Danish · 3 single folds", "Puff pastry · 6 single folds (classic)", "Puff pastry · 4 double folds"],
                   note="One butter layer at the lock-in. A single (letter) fold triples the layers, a double (book) fold multiplies them by four. Keep dough and butter at the same firmness, 12–15 °C for the butter, and rest the dough cold for 20–30 minutes between folds."),
        "es": dict(slug="calculadora-laminado-hojaldre", h1="Calculadora de laminado: capas y mantequilla para cruasán y hojaldre", desc="Peso de mantequilla, masa total y número de capas de cruasán, danesa y hojaldre según las vueltas. Cuántas piezas da la masa.",
                   lead="Elige una masa o pon tus propias vueltas. La calculadora da la mantequilla para empastar, las capas después de plegar y cuántas piezas cortas.",
                   l=["Masa", "Masa base (détrempe)", "Mantequilla, % de la masa base", "Vueltas sencillas (×3)", "Vueltas dobles (×4)", "Peso por pieza", "Recortes", "Mantequilla para empastar", "Masa laminada", "Capas de mantequilla", "Capas de masa", "Piezas"],
                   p=["Cruasán · 3 vueltas sencillas", "Cruasán · 1 doble + 1 sencilla", "Danesa · 3 vueltas sencillas", "Hojaldre · 6 vueltas sencillas (clásico)", "Hojaldre · 4 vueltas dobles"],
                   note="Una capa de mantequilla al empastar. Una vuelta sencilla triplica las capas, una doble las multiplica por cuatro. Masa y mantequilla con la misma firmeza, la mantequilla a 12–15 °C, y 20–30 minutos de reposo en frío entre vueltas."),
        "de": dict(slug="tourieren-rechner", h1="Tourier-Rechner: Schichten und Butter für Croissant und Blätterteig", desc="Ziehbutter, Teiggewicht und Butterschichten für Croissant, Plunder und Blätterteig nach Touren. Wie viele Stücke der Teig ergibt.",
                   lead="Wähle einen Teig oder gib deine eigenen Touren ein. Der Rechner zeigt die Ziehbutter, die Schichten nach dem Tourieren und wie viele Stücke du schneidest.",
                   l=["Teig", "Grundteig (Vorteig)", "Ziehbutter, % vom Grundteig", "Einfache Touren (×3)", "Doppelte Touren (×4)", "Stückgewicht", "Abschnitte", "Ziehbutter", "Tourierter Teig", "Butterschichten", "Teigschichten", "Stücke"],
                   p=["Croissant · 3 einfache Touren", "Croissant · 1 doppelte + 1 einfache", "Plunder · 3 einfache Touren", "Blätterteig · 6 einfache Touren (klassisch)", "Blätterteig · 4 doppelte Touren"],
                   note="Eine Butterschicht beim Einschlagen. Eine einfache Tour verdreifacht die Schichten, eine doppelte vervierfacht sie. Teig und Butter gleich fest halten, Butter 12–15 °C, zwischen den Touren 20–30 Minuten kalt ruhen lassen."),
    },
    "cool": {
        "en": dict(slug="cooling-time-calculator", h1="Cooling time check: cook-chill and HACCP cooling limits", desc="When cooked food must reach each cooling limit, and whether a probe reading is still on time. US Food Code two-stage cooling, UK cook-chill 90 minutes, 63 → 10 °C in 2 hours.",
                   lead="Set the cooling limit your HACCP plan uses and the time cooking ended. Type a probe reading to see if the batch is still on time.",
                   l=["Cooling limit", "Cooking ended at", "Stage 1: reach", "Stage 2: reach", "Deadline", "Probe reading", "Time of the reading", "Core temperature", "Status", "Needed cooling speed"],
                   p=["US Food Code · 57 → 21 °C in 2 h, → 5 °C in 6 h", "UK cook-chill · to 3 °C within 90 min", "63 → 10 °C within 2 h (common in EU plans)"],
                   st=["On time: reach {t} °C by {h}", "Too slow: reheat to 75 °C core and cool again, or throw away", "Cooled within the limit", "Type a probe reading"],
                   note="Limits differ by country and by your own HACCP plan: use the one written there. Cool in shallow GN pans, 5 cm deep at most, uncovered in the blast chiller, and write every reading in the cooling log."),
        "es": dict(slug="calculadora-enfriamiento-appcc", h1="Control de enfriamiento: abatimiento y límites APPCC", desc="A qué hora debe llegar la comida cocinada a cada límite de enfriamiento y si una lectura de sonda va a tiempo. Enfriamiento en dos fases, cook-chill de 90 minutos, de 63 a 10 °C en 2 horas.",
                   lead="Elige el límite de enfriamiento de tu plan APPCC y la hora en que terminó la cocción. Escribe una lectura de sonda para ver si el lote va a tiempo.",
                   l=["Límite de enfriamiento", "La cocción terminó a las", "Fase 1: llegar a", "Fase 2: llegar a", "Hora límite", "Lectura de sonda", "Hora de la lectura", "Temperatura interior", "Estado", "Velocidad de enfriamiento necesaria"],
                   p=["Food Code de EE. UU. · 57 → 21 °C en 2 h, → 5 °C en 6 h", "Cook-chill del Reino Unido · a 3 °C en 90 min", "63 → 10 °C en menos de 2 h (habitual en planes de la UE)"],
                   st=["A tiempo: llegar a {t} °C antes de las {h}", "Demasiado lento: regenerar a 75 °C interior y volver a enfriar, o desechar", "Enfriado dentro del límite", "Escribe una lectura de sonda"],
                   note="Los límites cambian según el país y tu propio plan APPCC: usa el que esté escrito allí. Enfría en bandejas GN poco profundas, 5 cm como máximo, sin tapar en el abatidor, y anota cada lectura en el registro de enfriamiento."),
        "de": dict(slug="abkuehlzeit-rechner", h1="Abkühlzeit-Rechner: Cook & Chill und HACCP-Grenzwerte", desc="Bis wann gegarte Speisen jede Abkühlgrenze erreichen müssen und ob ein Messwert noch in der Zeit liegt. Zweistufiges Abkühlen, Cook & Chill in 90 Minuten, 63 → 10 °C in 2 Stunden.",
                   lead="Wähle die Abkühlgrenze aus deinem HACCP-Konzept und die Uhrzeit, zu der das Garen endete. Gib einen Messwert ein, um zu sehen, ob die Charge noch in der Zeit ist.",
                   l=["Abkühlgrenze", "Garen endete um", "Stufe 1: erreichen", "Stufe 2: erreichen", "Spätestens um", "Messwert", "Uhrzeit der Messung", "Kerntemperatur", "Status", "Nötige Abkühlgeschwindigkeit"],
                   p=["US Food Code · 57 → 21 °C in 2 h, → 5 °C in 6 h", "Cook & Chill (UK) · auf 3 °C in 90 Min.", "63 → 10 °C in 2 h (üblich in EU-Konzepten)"],
                   st=["In der Zeit: {t} °C bis {h} erreichen", "Zu langsam: auf 75 °C Kern erhitzen und neu abkühlen oder entsorgen", "Innerhalb der Grenze abgekühlt", "Messwert eingeben"],
                   note="Grenzwerte hängen vom Land und deinem eigenen HACCP-Konzept ab: nimm den, der dort steht. In flachen GN-Behältern abkühlen, höchstens 5 cm hoch, offen im Schockkühler, und jeden Messwert im Abkühlprotokoll eintragen."),
    },
    "bak": {
        "en": dict(slug="bakers-percentage-calculator", h1="Baker's percentage calculator: hydration and dough weight", desc="Turn a bread or pastry recipe into baker's percentages, see the hydration, and rescale the dough to any total weight or number of pieces.",
                   lead="Paste the recipe with grams. Flour is 100 % and every other ingredient is a share of it. Set a new dough weight to rescale the whole recipe.",
                   l=["Recipe, one per line: ingredient and grams", "Ingredient", "Grams", "Baker's %", "New grams", "Pieces", "Piece weight", "Total flour", "Hydration", "Dough weight", "New dough weight", "Factor"],
                   ex="Bread flour 900 g\nWholemeal flour 100 g\nWater 700 g\nSalt 20 g\nFresh yeast 10 g",
                   note="Lines with flour, rye, spelt or semolina in the name count as flour; put * in front of any other line to count it too. Hydration counts water in full, milk as 87 % water and whole egg as 75 %."),
        "es": dict(slug="calculadora-porcentaje-panadero", h1="Porcentaje del panadero: hidratación y peso de masa", desc="Convierte una receta de pan o bollería en porcentajes del panadero, mira la hidratación y escala la masa a cualquier peso total o número de piezas.",
                   lead="Pega la receta con gramos. La harina es el 100 % y cada ingrediente es una parte de ella. Pon un nuevo peso de masa para escalar toda la receta.",
                   l=["Receta, una línea por ingrediente: nombre y gramos", "Ingrediente", "Gramos", "% panadero", "Gramos nuevos", "Piezas", "Peso por pieza", "Harina total", "Hidratación", "Peso de la masa", "Nuevo peso de masa", "Factor"],
                   ex="Harina de fuerza 900 g\nHarina integral 100 g\nAgua 700 g\nSal 20 g\nLevadura fresca 10 g",
                   note="Las líneas con harina, centeno, espelta o sémola en el nombre cuentan como harina; pon * delante de cualquier otra para contarla también. La hidratación cuenta el agua entera, la leche como 87 % de agua y el huevo entero como 75 %."),
        "de": dict(slug="baeckerprozente-rechner", h1="Bäckerprozente-Rechner: Hydration und Teiggewicht", desc="Ein Brot- oder Gebäckrezept in Bäckerprozente umrechnen, die Hydration sehen und den Teig auf jedes Gesamtgewicht oder jede Stückzahl umrechnen.",
                   lead="Füge das Rezept mit Gramm ein. Mehl ist 100 %, jede andere Zutat ein Anteil davon. Gib ein neues Teiggewicht ein, um das ganze Rezept umzurechnen.",
                   l=["Rezept, eine Zeile pro Zutat: Name und Gramm", "Zutat", "Gramm", "Bäckerprozent", "Neue Gramm", "Stücke", "Stückgewicht", "Mehl gesamt", "Hydration", "Teiggewicht", "Neues Teiggewicht", "Faktor"],
                   ex="Weizenmehl 550 900 g\nVollkornmehl 100 g\nWasser 700 g\nSalz 20 g\nFrischhefe 10 g",
                   note="Zeilen mit Mehl, Roggen, Dinkel oder Grieß im Namen zählen als Mehl; setze * vor jede andere Zeile, um sie mitzuzählen. Die Hydration zählt Wasser voll, Milch als 87 % Wasser und Vollei als 75 %."),
    },
})
LAM_P = [(3, 0, 30), (1, 1, 30), (3, 0, 35), (6, 0, 60), (0, 4, 60)]  # single folds, double folds, butter % of the dough base
COOL_P = [[[21, 120], [5, 360]], [[3, 90]], [[10, 120]]]  # [target °C, minutes after cooking ended]

TOOL_PIC = {"cost": "cost", "scale": "yield", "trim": "ratios", "yield": "oven", "conv": "convert", "pans": "pans", "salt": "salt", "done": "doneness", "lam": "pastry", "bak": "bakers", "cool": "shelf"}  # the drawing of each calculator
C_ORDER = ["cost", "scale", "trim", "yield", "conv", "pans", "salt", "done", "lam", "bak", "cool"]
TOOL_ICON = {"cost": "cost", "scale": "ratios", "trim": "yield", "yield": "oven", "conv": "convert", "pans": "pans", "salt": "salt", "done": "doneness", "lam": "pastry", "bak": "bakers", "cool": "shelf"}
TOOL_GROUPS = {"en": [("Cost and price", ["cost"]), ("Ordering and yield", ["scale", "trim", "yield"]), ("Cooking", ["done", "salt"]), ("Pastry and bakery", ["lam", "bak"]), ("Food safety", ["cool"]), ("Units and pans", ["conv", "pans"])],
               "es": [("Coste y precio", ["cost"]), ("Pedido y rendimiento", ["scale", "trim", "yield"]), ("Cocción", ["done", "salt"]), ("Pastelería y panadería", ["lam", "bak"]), ("Seguridad alimentaria", ["cool"]), ("Unidades y bandejas", ["conv", "pans"])],
               "de": [("Kosten und Preis", ["cost"]), ("Bestellung und Ausbeute", ["scale", "trim", "yield"]), ("Garen", ["done", "salt"]), ("Patisserie und Bäckerei", ["lam", "bak"]), ("Lebensmittelsicherheit", ["cool"]), ("Einheiten und Behälter", ["conv", "pans"])]}
FILT = {"en": ("Find a term", "Find a table", "Find a lesson"), "es": ("Buscar un término", "Buscar una tabla"), "de": ("Begriff suchen", "Tabelle suchen")}

DONE_ROWS = {
    1: [["Medium (blush pink)", "60–61 °C", "63 °C", "Pale pink, juicy"], ["Well done", "68 °C", "71 °C", "White, no pink"], ["Pork belly, shoulder (slow)", "88–90 °C", "90 °C +", "Pulls apart"]],
    2: [["Chicken breast", "71 °C", "75 °C", "White, juices clear"], ["Chicken thigh, leg", "78 °C", "82 °C", "Tender, falls off the bone"], ["Whole chicken (thigh)", "72 °C", "75 °C +", "Juices clear at the joint"], ["Duck breast (pink)", "54 °C", "57 °C", "Rosy, fat rendered"]],
    3: [["Tuna, rare", "40 °C", "42 °C", "Seared outside, raw centre"], ["Salmon, medium", "46 °C", "48 °C", "Translucent, flakes slightly"], ["Salmon, cooked through", "52 °C", "54 °C", "Opaque, flakes"], ["White fish (cod, sea bass)", "55 °C", "57 °C", "Opaque, flakes easily"]],
}


def calc_body(key, lang, learn, e):
    T = C_TXT[key][lang]; l = T["l"]; t = lambda s: e(tr(s, lang))
    if key == "cost":
        return f'<div class="calc" data-calc="cost"><div class="g2">{fld("c", l[0], 3.2)}{fld("v", l[1], 7 if lang == "de" else 10, "%")}</div>{fld("fc", l[2], 30, "%")}' \
               f'{outs([("o1", l[3], ""), ("o2", l[4], ""), ("o3", l[5], ""), ("o0", {"de": "Wareneinsatz"}.get(lang, "Food cost"), "%")])}<h2>{l[6]}</h2>{fld("mp", l[3], 12)}{outs([("o4", l[7], "%"), ("o5", l[8], "")])}</div>'
    if key == "scale":
        return f'<div class="calc" data-calc="scale"><label class="f"><span>{l[0]}</span><textarea id="ing" rows="7" spellcheck="false">{e(T["ex"])}</textarea></label>' \
               f'<div class="g2">{fld("n0", l[1], 10, "", "1")}{fld("n1", l[2], 80, "", "1")}</div>' \
               f'<div class="tw"><table class="rt"><thead><tr><th>{l[3]}</th><th class="num">{l[4]}</th><th class="num">{l[5]}</th></tr></thead><tbody id="sc"></tbody></table></div>' \
               f'{outs([("o1", l[6], "×"), ("o2", l[7], "g"), ("o3", l[8], "g")])}</div>'
    if key == "trim":
        opts = [(p, t(n) + f" · {p} %") for n, p in TRIM] + [("", t("Custom"))]
        return f'<div class="calc" data-calc="trim">{sel("p", l[0], opts)}{fld("l", l[1], TRIM[0][1], "%")}{sel("m", l[2], [(0, l[3]), (1, l[4])])}' \
               f'<div class="g2">{fld("w", l[5], 10, "kg")}{fld("pr", l[6], 1.2, "/kg")}</div>{outs([("o1", l[7], "kg"), ("o2", l[8], "kg"), ("o3", l[9], "kg"), ("o4", l[10], ""), ("o5", l[11], "%")])}</div>'
    if key == "yield":
        rw = rows_of(learn, "yield-method", 0)
        data = [[mid(c) if re.search(r"\d", c) else 0 for c in r[1:5]] for r in rw]
        ms = ["Sous-vide", "Braise", "Roast", "Grill"]
        return f'<div class="calc" data-calc="yield" data-y=\'{json.dumps(data)}\'>{sel("p", l[0], [(i, t(r[0])) for i, r in enumerate(rw)])}{sel("k", l[1], [(i, t(m)) for i, m in enumerate(ms)], 2)}' \
               f'<div class="g2">{fld("raw", l[2], 1000, "g")}{fld("need", l[3], 9000, "g")}</div>{outs([("o1", l[4], "g"), ("o2", l[5], "g"), ("o3", l[6], "g"), ("o4", l[7], "%")])}</div>'
    if key == "conv":
        uo = [(f"{k}|{v}", t(n)) for n, k, v in UNITS]
        tbl = "".join(f'<tr><td>{t(n)}</td><td class="num" id="u{i}">–</td></tr>' for i, (n, _, _) in enumerate(UNITS))
        return f'<div class="calc" data-calc="conv"><div class="g2">{fld("a", l[0], 1)}{sel("u", l[1], uo, 8)}</div>{sel("d", l[2], [(d, t(n) + ", " + f"{d:g}".replace(".", "," if lang != "en" else ".") + " g/ml") for n, d in DENS], 6)}' \
               f'<table class="ing"><tbody>{tbl}</tbody></table><h2>{l[3]}</h2>{fld("t", l[10], 180, "°")}{outs([("f1", l[4], "°F"), ("f2", l[5], "°C")])}' \
               f'<h2>{l[6]}</h2>{fld("eg", l[11], 6)}{outs([("e1", l[7], "g"), ("e2", l[8], "g"), ("e3", l[9], "g")])}</div>'
    if key == "pans":
        po = [(a, n) for n, a in PANS] + [("r", l[6])]
        return f'<div class="calc" data-calc="pans"><div class="g2"><div>{sel("a", l[0], po, 1)}{fld("da", l[2], 240, "mm")}</div><div>{sel("b", l[1], po, 3)}{fld("db", l[2], 260, "mm")}</div></div>' \
               f'{fld("q", l[3], 2400)}{outs([("o1", l[4], "×"), ("o2", l[5], "")])}</div>'
    if key == "salt":
        dry = rows_of(learn, "salt-tables", 0); br = rows_of(learn, "salt-tables", 1)
        dc = lambda x: x if lang == "en" else re.sub(r"(\d)\.(\d)", r"\1,\2", x)
        opts = [(f"0|{mid(r[1])}|{dc(t(r[2]))}", t(r[0]) + " · " + dc(r[1]), "") for r in dry] + [(f"1|{mid(r[1])}|{dc(t(r[2]))}", t(r[0]) + " · " + dc(r[1]) + " · " + (l[2].split(" (")[0] if lang == "de" else l[2].split(" (")[0].lower()), "") for r in br]
        return f'<div class="calc" data-calc="salt">{sel("p", l[0], opts, 3)}<div class="g2">{fld("w", l[3], 1000, "g")}{fld("s", l[4], 1.0, "%")}</div>' \
               f'{sel("cv", l[5], [(1, l[6]), (1.5, l[7])])}{outs([("o1", l[8], "g"), ("o2", l[9], "g"), ("o3", l[10], "")])}</div>'
    if key == "lam":
        opts = [("|".join(map(str, p)), T["p"][i]) for i, p in enumerate(LAM_P)]
        return f'<div class="calc" data-calc="lam">{sel("p", l[0], opts)}<div class="g2">{fld("d", l[1], 1700, "g")}{fld("b", l[2], LAM_P[0][2], "%")}</div>' \
               f'<div class="g2">{fld("s1", l[3], LAM_P[0][0], "", "1")}{fld("s2", l[4], LAM_P[0][1], "", "1")}</div>' \
               f'{outs([("o1", l[7], "g"), ("o2", l[8], "g"), ("o3", l[9], ""), ("o4", l[10], "")])}' \
               f'<div class="g2">{fld("pw", l[5], 70, "g")}{fld("tr", l[6], 10, "%")}</div>{outs([("o5", l[11], "")])}</div>'
    if key == "bak":
        return f'<div class="calc" data-calc="bak"><label class="f"><span>{l[0]}</span><textarea id="ing" rows="7" spellcheck="false">{e(T["ex"])}</textarea></label>' \
               f'<div class="g2">{fld("tw", l[10], 1730, "g")}<div class="g2">{fld("np", l[5], "", "", "1")}{fld("pw", l[6], "", "g")}</div></div>' \
               f'<div class="tw"><table class="rt"><thead><tr><th>{l[1]}</th><th class="num">{l[2]}</th><th class="num">{l[3]}</th><th class="num">{l[4]}</th></tr></thead><tbody id="sc"></tbody></table></div>' \
               f'{outs([("o1", l[7], "g"), ("o2", l[8], "%"), ("o3", l[9], "g"), ("o4", l[11], "×")])}</div>'
    if key == "cool":
        opts = [(i, p) for i, p in enumerate(T["p"])]
        tm = lambda id_, label, val: f'<label class="f"><span>{label}</span><span class="in"><input id="{id_}" type="time" value="{val}"></span></label>'
        return f'<div class="calc" data-calc="cool" data-c=\'{json.dumps(COOL_P)}\' data-st=\'{json.dumps(T["st"], ensure_ascii=False)}\'>{sel("p", l[0], opts)}{tm("t0", l[1], "14:00")}' \
               f'{outs([("o1", l[2], "°C"), ("o2", l[4], ""), ("o3", l[3], "°C"), ("o4", l[4], "")])}<h2>{l[5]}</h2>' \
               f'<div class="g2">{tm("t1", l[6], "15:10")}{fld("c1", l[7], 38, "°C")}</div>' \
               f'<div class="outs"><div><span>{l[8]}</span><b id="o5" style="font-size:17px">–</b></div><div><span>{l[9]}</span><b id="o6">–</b><i>°C/h</i></div></div></div>'
    if key == "done":
        beef = rows_of(learn, "grill-doneness", 0); rest = rows_of(learn, "grill-doneness", 1)
        out = ""
        for k, rows in enumerate([beef, DONE_ROWS[1], DONE_ROWS[2], DONE_ROWS[3]]):
            trs = "".join(f"<tr><td>{t(r[0])}</td><td>{e(r[1])}</td><td>{e(r[2])}</td><td>{t(r[3])}</td></tr>" for r in rows)
            out += f'<h2>{l[k]}</h2><div class="tw"><table class="rt"><thead><tr><th>{l[4]}</th><th>{l[5]}</th><th>{l[6]}</th><th>{l[7]}</th></tr></thead><tbody>{trs}</tbody></table></div><p class="note">{T["notes"][k]}</p>'
        trs = "".join(f"<tr><td>{t(r[0])}</td><td>{t(r[1])}</td></tr>" for r in rest)
        return out + f'<h2>{l[8]}</h2><div class="tw"><table class="rt"><thead><tr><th>{l[9]}</th><th>{l[10]}</th></tr></thead><tbody>{trs}</tbody></table></div>'


CALC_JS = r"""(function(){var f=document.querySelector('[data-calc]');if(!f)return;var k=f.dataset.calc,loc=document.documentElement.lang;
function $(i){return document.getElementById(i)}function v(i){var e=$(i);if(!e)return 0;var x=lim(e,parseFloat(String(e.value).replace(',','.')));return isFinite(x)?x:0}
function lim(e,x){if(e.min!==''&&e.min!==undefined&&x<+e.min)x=+e.min;if(e.max&&x>+e.max)x=+e.max;return x}
f.addEventListener('change',function(ev){var e=ev.target;if(e.type==='number'&&e.value!==''&&lim(e,+e.value)!==+e.value){e.value=lim(e,+e.value);e.dispatchEvent(new Event('input',{bubbles:true}))}});
function n(x,d){return isFinite(x)&&x!==null?x.toLocaleString(loc,{minimumFractionDigits:d||0,maximumFractionDigits:d||0}):'–'}function s(i,t){var e=$(i);if(e)e.textContent=t}
var C={cost:function(){var c=v('c'),vat=1+v('v')/100,fc=v('fc')/100,net=fc>0?c/fc:NaN;s('o1',n(net*vat,2));s('o2',n(net,2));s('o3',n(net-c,2));s('o0',n(fc*100,0));var mp=v('mp')/vat;s('o4',mp>0?n(c/mp*100,1):'–');s('o5',mp>0?n(mp-c,2):'–')},
trim:function(ev){if(ev&&ev.target.id==='p'&&$('p').value!=='')$('l').value=$('p').value;var l=Math.min(99,Math.max(0,v('l')))/100,w=v('w'),need=$('m').value==='1',g=need?w/(1-l):w,nt=need?w:w*(1-l);s('o1',n(g,2));s('o2',n(nt,2));s('o3',n(g-nt,2));s('o4',n(v('pr')/(1-l),2));s('o5',n((1-l)*100,0))},
yield:function(){var y=JSON.parse(f.dataset.y)[+$('p').value]||[],K=$('k'),p,r=v('raw'),nd=v('need');[].forEach.call(K.options,function(o,i){o.disabled=!y[i]});if(!y[+K.value])K.value=[2,1,0,3].filter(function(i){return y[i]})[0];p=y[+K.value];s('o1',n(r*p/100));s('o2',n(r*(1-p/100)));s('o3',nd>0?n(nd/(p/100)):'–');s('o4',n(p))},
conv:function(){var u=$('u').value.split('|'),d=+$('d').value,g=v('a')*+u[0]*(u[1]==='1'?d:1);document.querySelectorAll('#u0,#u1,#u2,#u3,#u4,#u5,#u6,#u7,#u8,#u9,#u10,#u11').forEach(function(e,i){var o=$('u').options[i].value.split('|'),x=o[1]==='1'?g/d/+o[0]:g/+o[0];e.textContent=x>=100?n(x):n(x,x<10?2:1)});var t=v('t');s('f1',n(t*9/5+32));s('f2',n((t-32)*5/9));var eg=v('eg');s('e1',n(eg*55));s('e2',n(eg*18));s('e3',n(eg*35))},
pans:function(){function a(id,dk){var x=$(id).value;$(dk).closest('label').style.display=x==='r'?'':'none';return x==='r'?Math.PI*Math.pow(v(dk)/2,2):+x}var A=a('a','da'),B=a('b','db'),m=A>0?B/A:0;s('o1',n(m,2));s('o2',m?n(v('q')*m):'–')},
salt:function(ev){var o=$('p').value.split('|'),br=o[0]==='1';if(ev&&ev.target.id==='p')$('s').value=o[1];$('cv').closest('label').style.display=br?'':'none';var w=v('w'),p=v('s'),wa=br?w*+$('cv').value:0;s('o1',n((br?wa:w)*p/100,1));s('o2',br?n(wa):'–');s('o3',o[2])},
scale:function(){var a=Math.max(0,v('n0')),b=Math.max(0,v('n1')),k=a>0?b/a:NaN,tot=0,rows='';
String($('ing').value).split('\n').forEach(function(line){var t=line.trim();if(!t)return;var m=t.match(/^(.*?)[\s:–-]*(\d+(?:[.,]\d+)?)\s*(kg|g|ml|l|cl|pcs|pc|szt|uds?|stk|Stk\.?)?\.?$/i);var esc=function(x){return x.replace(/[&<>]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;'}[c]})};
if(!m){rows+='<tr><td>'+esc(t)+'</td><td>–</td><td>–</td></tr>';return}var q=parseFloat(m[2].replace(',','.')),u=(m[3]||'').toLowerCase(),g=u==='kg'||u==='l'?q*1000:u==='cl'?q*10:(u===''||u==='g'||u==='ml')?q:0;tot+=g;var x=q*k,d=x>=100?0:x>=10?1:2,us=m[3]?' '+esc(m[3]):'',fx=isFinite(x)?x.toLocaleString(loc,{maximumFractionDigits:u&&!g?1:d}):'–';
rows+='<tr><td>'+esc(m[1]||'')+'</td><td class="num">'+q.toLocaleString(loc,{maximumFractionDigits:3})+us+'</td><td class="num">'+fx+us+'</td></tr>'});
$('sc').innerHTML=rows;s('o1',n(k,k<10?2:1));s('o2',n(tot*k));s('o3',b>0&&tot?n(tot*k/b):'–')},
lam:function(ev){if(ev&&ev.target.id==='p'){var o=$('p').value.split('|');$('s1').value=o[0];$('s2').value=o[1];$('b').value=o[2]}var d=v('d'),b=d*v('b')/100,t=d+b,L=Math.pow(3,Math.max(0,Math.round(v('s1'))))*Math.pow(4,Math.max(0,Math.round(v('s2')))),pw=v('pw'),tr=Math.min(90,Math.max(0,v('tr')))/100;s('o1',n(b));s('o2',n(t));s('o3',n(L));s('o4',n(L+1));s('o5',pw>0?n(Math.floor(t*(1-tr)/pw)):'–')},
bak:function(){var rs=[],fl=0,hy=0,tot=0,esc=function(x){return x.replace(/[&<>]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;'}[c]})};
String($('ing').value).split('\n').forEach(function(line){var t=line.trim();if(!t)return;var m=t.match(/^(.*?)[\s:–-]*(\d+(?:[.,]\d+)?)\s*(kg|g)?\.?$/i);if(!m){rs.push([t,NaN]);return}var q=parseFloat(m[2].replace(',','.'))*((m[3]||'').toLowerCase()==='kg'?1000:1),nm=m[1]||'',fx=/^\s*\*/.test(nm)||/flour|farine|harina|mehl|semol|sémola|grie(ß|ss)|rye|centeno|roggen|spelt|espelta|dinkel/i.test(nm);
if(fx)fl+=q;tot+=q;hy+=q*(/water|agua|wasser|\beau\b/i.test(nm)?1:/milk|leche|milch|lait/i.test(nm)?0.87:/\beggs?\b|huevos?|\beier?\b|oeufs?|œufs?/i.test(nm)?0.75:0);rs.push([nm.replace(/^\s*\*\s*/,''),q])});
var np=v('np'),pw=v('pw'),tw=np>0&&pw>0?np*pw:v('tw'),k=tw>0&&tot>0?tw/tot:1,h='';rs.forEach(function(r){var q=r[1],ok=isFinite(q);h+='<tr><td>'+esc(r[0])+'</td><td class="num">'+(ok?n(q,q<10?1:0):'–')+'</td><td class="num">'+(ok&&fl?n(q/fl*100,1):'–')+'</td><td class="num">'+(ok?n(q*k,q*k<10?1:0):'–')+'</td></tr>'});
$('sc').innerHTML=h;s('o1',n(fl));s('o2',fl?n(hy/fl*100,1):'–');s('o3',n(tot));s('o4',n(k,2))},
cool:function(){var P=JSON.parse(f.dataset.c)[+$('p').value]||[],S=JSON.parse(f.dataset.st);function mi(id){var x=String($(id).value).split(':');return x.length<2||x[0]===''?NaN:+x[0]*60+ +x[1]}function hm(m){m=((Math.round(m)%1440)+1440)%1440;return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')}
var t0=mi('t0'),two=P.length>1;s('o1',P[0]?n(P[0][0]):'–');s('o2',P[0]&&isFinite(t0)?hm(t0+P[0][1]):'–');['o3','o4'].forEach(function(i){$(i).parentNode.style.display=two?'':'none'});if(two){s('o3',n(P[1][0]));s('o4',isFinite(t0)?hm(t0+P[1][1]):'–')}
var t1=mi('t1'),c=String($('c1').value).trim()===''?NaN:v('c1');if(!isFinite(t0)||!isFinite(t1)||!isFinite(c)){s('o5',S[3]);s('o6','–');return}var el=t1-t0;if(el<0)el+=1440;var msg=S[2],r='–';
for(var i=0;i<P.length;i++){var T=P[i][0],L=P[i][1];if(c<=T)continue;if(el<=L){msg=S[0].replace('{t}',n(T)).replace('{h}',hm(t0+L));r=L>el?n((c-T)/((L-el)/60),1):'–'}else msg=S[1];break}s('o5',msg);s('o6',r)},
done:function(){}};
f.addEventListener('input',function(ev){C[k](ev)});f.addEventListener('change',function(ev){C[k](ev)});C[k]({target:{id:'p'}})})();"""

EXTRA_CSS = """
.calc{background:var(--surface);border:1px solid var(--line);border-radius:var(--r);padding:18px;display:grid;gap:12px;max-width:720px}
.calc h2{font-size:17px;margin:8px 0 0}.g2{display:grid;gap:12px;grid-template-columns:1fr}@media(min-width:560px){.g2{grid-template-columns:1fr 1fr}}.g2>div{display:grid;gap:12px;align-content:start}
label.f{display:grid;gap:4px;font-size:14px;color:var(--muted);font-weight:600}label.f .in{display:flex;align-items:center;gap:8px}label.f i{font-style:normal;color:var(--muted)}
label.f textarea{width:100%;font:inherit;font-size:16px;line-height:1.5;color:var(--ink);background:var(--bg);border:1px solid var(--line);border-radius:12px;padding:10px 12px;resize:vertical}label.f input,label.f select{width:100%;min-height:46px;font:inherit;font-size:16px;color:var(--ink);background:var(--bg);border:1px solid var(--line);border-radius:12px;padding:0 12px}
.outs{display:grid;gap:8px;grid-template-columns:repeat(auto-fit,minmax(140px,1fr))}.outs div{background:var(--accs);border-radius:12px;padding:10px 12px}.outs span{display:block;font-size:13px;color:var(--muted)}.outs b{font-size:22px;font-variant-numeric:tabular-nums}.outs i{font-style:normal;margin-left:4px;color:var(--muted)}
.tw{overflow-x:auto}table.rt{width:100%;border-collapse:collapse;background:var(--surface);border:1px solid var(--line);border-radius:12px;font-size:15px}table.rt th,table.rt td{text-align:left;padding:9px 10px;border-bottom:1px solid var(--line);vertical-align:top}table.rt th{font-size:13px;color:var(--muted);background:var(--bg)}
td.num{text-align:right;font-weight:600}
.art{max-width:720px}.art p,.art li{font-size:17px}
.guide{max-width:720px;margin-top:28px}.guide p{font-size:17px}

.btn.pr{cursor:pointer;font:inherit;font-weight:700}
@media print{header.top,footer,.cta,.scale,.acts,.btn.pr,h2+ul.list,.crumb,.hsecs,.np,.hs,.totop,.toast,.jump,.tf{display:none!important}.paper{box-shadow:none}.rhi{display:none}body{background:#fff;color:#000;font-size:12pt}.card{border:0;padding:0}.two{grid-template-columns:1fr 1fr!important}a{color:#000}}
"""

# ---------- glossary ES / DE (EN terms come from learn.json) ----------
GL_HEAD = {"en": ("Kitchen glossary in English, Spanish and German", "Kitchen words cooks use every day: pass calls, cuts, techniques, doneness, sauces, pastry, equipment, products, allergens, hygiene, service and cost: 300+ terms. In English, Spanish and German, for brigades that work in more than one language.", "English", "Spanish", "German"),
           "es": ("Glosario de cocina en inglés, español y alemán", "Las palabras que se usan cada día en cocina: voces del pase, cortes, técnicas, puntos, salsas, pastelería, equipo, productos, alérgenos, higiene, servicio y costes: más de 300 términos. En inglés, español y alemán, para brigadas que trabajan en varios idiomas.", "Inglés", "Español", "Alemán"),
           "de": ("Küchenglossar auf Englisch, Spanisch und Deutsch", "Wörter, die Köche jeden Tag benutzen: Zurufe am Pass, Schnitte, Techniken, Garstufen, Saucen, Patisserie, Geräte, Produkte, Allergene, Hygiene, Service und Kosten: über 300 Begriffe. Auf Englisch, Spanisch und Deutsch, für Brigaden mit mehreren Sprachen.", "Englisch", "Spanisch", "Deutsch")}
GL_GROUPS = {"Pass calls": ("Voces del pase", "Zurufe am Pass"), "Cuts": ("Cortes", "Schnitte"), "Techniques": ("Técnicas", "Techniken"), "Doneness": ("Puntos de cocción", "Garstufen"),
             "Equipment": ("Equipo", "Geräte"), "Products": ("Productos", "Produkte"), "Hygiene & storage": ("Higiene y conservación", "Hygiene und Lagerung"),
             "Sauces & stocks": ("Salsas y fondos", "Saucen und Fonds"), "Pastry & bakery": ("Pastelería y panadería", "Patisserie und Bäckerei"), "Allergens & diets": ("Alérgenos y dietas", "Allergene und Kostformen"),
             "Service & front of house": ("Servicio y sala", "Service und Restaurant"), "Cost & management": ("Costes y gestión", "Kosten und Führung")}
GL = {
    "Order in / Fire table 5": ("Marcha / Marcha la mesa 5", "Bon kommt / Tisch 5 abrufen"), "Yes, chef / Heard": ("Oído, chef", "Ja, Chef / Gehört"), "Behind!": ("¡Detrás!", "Hinter dir!"),
    "Hot! / Hot behind": ("¡Quema! / ¡Caliente detrás!", "Heiß! / Heiß hinter dir"), "Sharp! / Knife": ("¡Cuchillo!", "Messer!"), "Corner!": ("¡Esquina!", "Ecke!"),
    "Walking in / Pick up": ("Sale / Recoger", "Kommt / Abholen"), "All day: 4 steaks": ("En total: 4 steaks", "Insgesamt: 4 Steaks"), "86 (out of)": ("Se acabó / Agotado", "Aus / Ausverkauft"),
    "On hold / Hold the sauce": ("En espera / Sin salsa", "Warten / Ohne Sauce"), "Rush / Push it": ("¡Rápido! / ¡Dale!", "Schnell! / Tempo!"), "Refire / Remake": ("Repetir / Rehacer", "Neu machen"),
    "Mise en place": ("Mise en place", "Mise en place"), "Service / Rush hour": ("Servicio / Hora punta", "Service / Stoßzeit"),
    "Brunoise (2–3 mm cube)": ("Brunoise (dados de 2–3 mm)", "Brunoise (Würfel 2–3 mm)"), "Small dice (5 mm)": ("Dados pequeños (5 mm)", "Kleine Würfel (5 mm)"), "Medium dice (1 cm)": ("Dados medianos (1 cm)", "Mittlere Würfel (1 cm)"),
    "Julienne (matchsticks)": ("Juliana (bastoncitos)", "Julienne (Streifen)"), "Chiffonade": ("Chiffonade", "Chiffonade"), "Paysanne (thin slices)": ("Paisana (láminas finas)", "Paysanne (dünne Blättchen)"),
    "Slice": ("Cortar en lonchas / rodajas", "In Scheiben schneiden"), "Chop / Mince": ("Picar", "Hacken"), "Peel": ("Pelar", "Schälen"), "Trim": ("Limpiar / Recortar", "Parieren / Putzen"),
    "Fillet (verb)": ("Filetear", "Filetieren"), "Debone": ("Deshuesar", "Entbeinen"), "Butterfly": ("Abrir en mariposa", "Schmetterlingsschnitt"), "Score": ("Hacer cortes / Marcar", "Einschneiden"),
    "Sear": ("Marcar / Sellar", "Scharf anbraten"), "Sauté": ("Saltear", "Sautieren"), "Pan-fry / Deep-fry": ("Freír en sartén / Freír en freidora", "In der Pfanne braten / Frittieren"),
    "Roast / Bake": ("Asar / Hornear", "Braten / Backen"), "Grill / Broil": ("Asar a la parrilla / Gratinar", "Grillen / Überbacken"), "Braise": ("Brasear", "Schmoren"), "Stew": ("Guisar", "Eintopf / Ragout"),
    "Poach": ("Escalfar", "Pochieren"), "Simmer": ("Cocer a fuego lento", "Sieden / Köcheln"), "Boil": ("Hervir", "Kochen"), "Blanch / Refresh": ("Blanquear / Cortar la cocción", "Blanchieren / Abschrecken"),
    "Steam": ("Cocer al vapor", "Dämpfen"), "Sous-vide": ("Sous-vide (al vacío)", "Sous-vide"), "Confit": ("Confitar", "Konfieren / Confit"), "Reduce": ("Reducir", "Reduzieren"), "Deglaze": ("Desglasar", "Ablöschen / Deglacieren"),
    "Emulsify / Mount with butter": ("Emulsionar / Montar con mantequilla", "Emulgieren / Mit Butter montieren"), "Thicken": ("Espesar / Ligar", "Binden"), "Season / Adjust seasoning": ("Sazonar / Rectificar", "Würzen / Abschmecken"),
    "Marinate": ("Marinar", "Marinieren"), "Rest (meat)": ("Reposar (carne)", "Ruhen lassen (Fleisch)"), "Baste": ("Rociar / Arrosar", "Arrosieren / Begießen"), "Glaze": ("Glasear", "Glasieren"),
    "Fold": ("Mezclar con movimientos envolventes", "Unterheben"), "Whisk / Whip": ("Batir / Montar", "Schlagen / Aufschlagen"), "Strain / Sieve": ("Colar / Tamizar", "Passieren / Sieben"),
    "Temper (eggs, chocolate)": ("Templar (huevos, chocolate)", "Temperieren (Eier, Schokolade)"), "Prove (dough)": ("Fermentar (masa)", "Gehen lassen (Teig)"), "Knead": ("Amasar", "Kneten"),
    "Plate / Garnish": ("Emplatar / Decorar", "Anrichten / Garnieren"),
    "Rare": ("Poco hecho", "Rare (blutig)"), "Medium rare": ("Al punto menos", "Medium rare"), "Medium": ("Al punto", "Medium"), "Medium well": ("Hecho", "Medium well"), "Well done": ("Muy hecho", "Durchgebraten"),
    "Al dente": ("Al dente", "Al dente"), "Crispy / Golden": ("Crujiente / Dorado", "Knusprig / Goldbraun"), "Tender / Tough": ("Tierno / Duro", "Zart / Zäh"),
    "Raw / Undercooked / Overcooked": ("Crudo / Poco cocinado / Pasado", "Roh / Nicht durch / Übergart"), "Core temperature": ("Temperatura interior", "Kerntemperatur"),
    "Chef's knife / Paring knife": ("Cuchillo cebollero / Puntilla", "Kochmesser / Officemesser"), "Boning knife / Fillet knife": ("Deshuesador / Cuchillo de filetear", "Ausbeinmesser / Filetiermesser"),
    "Cutting board": ("Tabla de corte", "Schneidebrett"), "Sauté pan / Saucepan / Stockpot": ("Sartén salteadora / Cazo / Marmita", "Sauteuse / Stieltopf / Suppentopf"),
    "Sheet pan / Gastronorm (GN)": ("Placa / Gastronorm (GN)", "Backblech / Gastronorm (GN)"), "Combi oven / Salamander": ("Horno mixto / Salamandra", "Kombidämpfer / Salamander"),
    "Blast chiller": ("Abatidor de temperatura", "Schockkühler"), "Walk-in / Reach-in fridge": ("Cámara frigorífica / Nevera", "Kühlhaus / Kühlschrank"), "Probe thermometer": ("Termómetro de sonda", "Einstichthermometer"),
    "Whisk / Ladle / Tongs": ("Varilla / Cazo / Pinzas", "Schneebesen / Schöpfkelle / Zange"), "Spatula / Fish slice": ("Espátula / Pala de pescado", "Spatel / Fischwender"),
    "Chinois / Sieve": ("Chino / Colador", "Spitzsieb / Sieb"), "Mandoline / Blender / Robot coupe": ("Mandolina / Batidora / Robot coupe", "Gemüsehobel / Mixer / Robot Coupe"),
    "Vacuum packer": ("Envasadora al vacío", "Vakuumiergerät"), "Pass / Heat lamp": ("Pase / Lámpara de calor", "Pass / Wärmelampe"),
    "Beef tenderloin / Sirloin / Ribeye": ("Solomillo / Lomo bajo / Lomo alto (ribeye)", "Rinderfilet / Roastbeef / Entrecôte (Ribeye)"), "Pork neck / Pork loin / Belly": ("Cabezada / Lomo / Panceta de cerdo", "Schweinenacken / Schweinerücken / Bauch"),
    "Lamb leg / Lamb rack": ("Pierna / Costillar de cordero", "Lammkeule / Lammkarree"), "Chicken breast / thigh / wings": ("Pechuga / Contramuslo / Alitas de pollo", "Hähnchenbrust / -\u2060schenkel / -flügel"),
    "Minced meat": ("Carne picada", "Hackfleisch"), "Bones / Stock / Broth": ("Huesos / Fondo / Caldo", "Knochen / Fond / Brühe"), "Sea bass / Sea bream / Trout / Salmon": ("Lubina / Dorada / Trucha / Salmón", "Wolfsbarsch / Dorade / Forelle / Lachs"),
    "Prawns / Mussels / Squid": ("Gambas / Mejillones / Calamar", "Garnelen / Miesmuscheln / Kalmar"), "White cheese / Yellow cheese": ("Queso fresco / Queso curado", "Weißkäse (Feta-Art) / Schnittkäse"),
    "Butter / Cream / Yoghurt": ("Mantequilla / Nata / Yogur", "Butter / Sahne / Joghurt"), "Flour / Breadcrumbs / Yeast": ("Harina / Pan rallado / Levadura", "Mehl / Semmelbrösel / Hefe"),
    "Onion / Garlic / Leek / Celery": ("Cebolla / Ajo / Puerro / Apio", "Zwiebel / Knoblauch / Lauch / Sellerie"), "Pepper (vegetable) / Chilli": ("Pimiento / Guindilla", "Paprika (Gemüse) / Chili"),
    "Parsley / Dill / Savory": ("Perejil / Eneldo / Ajedrea", "Petersilie / Dill / Bohnenkraut"), "Sunflower oil / Olive oil / Vinegar": ("Aceite de girasol / Aceite de oliva / Vinagre", "Sonnenblumenöl / Olivenöl / Essig"),
    "Salt / Black pepper / Paprika": ("Sal / Pimienta negra / Pimentón", "Salz / Schwarzer Pfeffer / Paprikapulver"),
    "Use-by / Best before": ("Fecha de caducidad / Consumo preferente", "Verbrauchsdatum / Mindesthaltbarkeitsdatum"), "Label / Date label": ("Etiqueta / Etiqueta con fecha", "Etikett / Datumsetikett"),
    "FIFO (first in, first out)": ("FIFO (primero en entrar, primero en salir)", "FIFO (first in, first out)"), "Cross-contamination": ("Contaminación cruzada", "Kreuzkontamination"),
    "Thaw (in the fridge)": ("Descongelar (en cámara)", "Auftauen (im Kühlschrank)"), "Cool down / Chill / Freeze": ("Enfriar / Refrigerar / Congelar", "Abkühlen / Kühlen / Einfrieren"),
    "Cling film / Container / Lid": ("Film transparente / Recipiente / Tapa", "Frischhaltefolie / Behälter / Deckel"), "Sanitiser / Detergent": ("Desinfectante / Detergente", "Desinfektionsmittel / Reinigungsmittel"),
    "Gloves / Apron / Hairnet": ("Guantes / Delantal / Redecilla", "Handschuhe / Schürze / Haarnetz"), "Temperature log": ("Registro de temperaturas", "Temperaturprotokoll"), "Waste / Spoilage": ("Desperdicio / Producto estropeado", "Abfall / Verderb"),
}

# ---------- articles (our own text) ----------
ARTS = [
    {"tool": "cost", "en": dict(slug="food-cost-menu-price", t="Food cost: how to price a dish so the kitchen makes money", d="How chefs calculate portion cost, food cost % and the menu price, with VAT, rounding and a worked example.",
        b=[("Start from the portion cost", ["Food cost starts with the tech card. Cost every ingredient at the price you pay, adjusted for trim: a kilo of whole salmon at €12 that yields 55 % skinless fillet really costs €21.80 per kilo of fillet. Add the cost of every component, divide by the number of portions in the batch, and you have the portion cost."]),
           ("Pick a target food cost %", ["Food cost % is portion cost divided by the net selling price. Most à la carte kitchens work between 25 and 35 %. Banquets and buffets plan for 25–30 % because volumes are known. Expensive proteins run higher, desserts and starters lower: the menu as a whole has to hit the target, not every dish."]),
           ("From cost to menu price", ["Net price = portion cost ÷ target %. With a portion cost of €3.20 and a 30 % target the net price is €10.67. Add VAT for the price the guest sees: at 10 % VAT that is €11.73, which most menus round up to €11.90 or €12.00. Always round up, so the real food cost stays at or below the target.", "Check it the other way too: if the menu says €12 with VAT, the net price is €10.91 and the food cost is 29.3 %."]),
           ("Keep it true", ["Prices change every season. Re-cost the menu when a supplier price list changes and at least every quarter, and weigh real portions at the pass from time to time: an extra 20 g of a €40/kg protein is €0.80 on every plate."])]),
     "es": dict(slug="escandallo-precio-de-un-plato", t="Escandallo: cómo poner precio a un plato para que la cocina gane dinero", d="Cómo calculan los chefs el coste por ración, el % de food cost y el precio de carta, con IVA, redondeo y un ejemplo.",
        b=[("Empieza por el coste por ración", ["El escandallo parte de la ficha técnica. Valora cada ingrediente al precio que pagas, ajustado por la merma: un kilo de salmón entero a 12 € que rinde un 55 % de lomo sin piel cuesta en realidad 21,80 € por kilo de lomo. Suma el coste de todas las elaboraciones, divide por las raciones del lote y tienes el coste por ración."]),
           ("Elige un % de food cost objetivo", ["El food cost es el coste por ración dividido por el precio de venta sin IVA. La mayoría de cocinas a la carta trabajan entre el 25 y el 35 %. Banquetes y bufés planifican un 25–30 % porque conocen los volúmenes. Las proteínas caras van más altas, postres y entrantes más bajos: es la carta en conjunto la que debe cumplir el objetivo."]),
           ("Del coste al precio de carta", ["Precio sin IVA = coste por ración ÷ % objetivo. Con un coste de 3,20 € y un objetivo del 30 %, el precio sin IVA es 10,67 €. Con un 10 % de IVA, el cliente ve 11,73 €, que la mayoría de cartas redondea a 11,90 o 12,00 €. Redondea siempre hacia arriba para que el food cost real quede en el objetivo o por debajo.", "Compruébalo al revés: si la carta dice 12 € con IVA, el precio sin IVA es 10,91 € y el food cost es del 29,3 %."]),
           ("Mantenlo al día", ["Los precios cambian cada temporada. Vuelve a escandallar cuando cambie la tarifa de un proveedor y como mínimo cada trimestre, y pesa raciones reales en el pase de vez en cuando: 20 g de más de una proteína a 40 €/kg son 0,80 € en cada plato."])]),
     "de": dict(slug="wareneinsatz-preis-kalkulieren", t="Wareneinsatz: ein Gericht so kalkulieren, dass die Küche Geld verdient", d="Wie Köche Portionskosten, Wareneinsatz in % und den Kartenpreis berechnen, mit Mehrwertsteuer, Rundung und einem Rechenbeispiel.",
        b=[("Mit den Portionskosten anfangen", ["Die Kalkulation beginnt mit der Rezeptur. Jede Zutat wird zum Einkaufspreis bewertet, bereinigt um den Putzverlust: ein Kilo ganzer Lachs für 12 €, der 55 % Filet ohne Haut ergibt, kostet in Wahrheit 21,80 € pro Kilo Filet. Alle Komponenten addieren, durch die Portionen der Charge teilen, und du hast die Portionskosten."]),
           ("Einen Ziel-Wareneinsatz wählen", ["Wareneinsatz in % sind die Portionskosten geteilt durch den Nettoverkaufspreis. Die meisten À-la-carte-Küchen arbeiten mit 25 bis 35 %. Bankett und Buffet planen mit 25–30 %, weil die Mengen bekannt sind. Teure Proteine liegen höher, Desserts und Vorspeisen niedriger: die Karte als Ganzes muss das Ziel erreichen."]),
           ("Von den Kosten zum Kartenpreis", ["Nettopreis = Portionskosten ÷ Ziel-%. Bei 3,20 € Portionskosten und 30 % Ziel liegt der Nettopreis bei 10,67 €. Mit 7 % MwSt. sieht der Gast 11,42 €, auf der Karte meist 11,50 oder 11,90 €. Immer aufrunden, damit der echte Wareneinsatz beim Ziel oder darunter bleibt.", "Auch umgekehrt prüfen: steht 12 € brutto auf der Karte, sind das bei 7 % MwSt. 11,21 € netto und 28,5 % Wareneinsatz."]),
           ("Aktuell bleiben", ["Preise ändern sich mit jeder Saison. Kalkuliere neu, wenn sich eine Lieferantenpreisliste ändert, mindestens aber jedes Quartal, und wiege ab und zu echte Portionen am Pass: 20 g zu viel von einem Protein für 40 €/kg sind 0,80 € auf jedem Teller."])])},
    {"tool": "trim", "en": dict(slug="gross-net-weight-order", t="Gross and net weight: how much to order for a banquet", d="Trim loss and cooking loss in two steps: how chefs work out the raw quantity to order for the cooked portions they serve.",
        b=[("Two losses, two steps", ["Between the delivery and the plate a product loses weight twice. First the trim: peel, bones, skin, cores and the parts you cut away. Then the cooking loss: water and fat that leave in the pan or the oven. Work them out one after the other, never as one guess."]),
           ("A worked example", ["A banquet for 120 guests with 150 g of cooked beef tenderloin each needs 18 kg cooked. Roasted tenderloin yields about 77 %, so you need 18 ÷ 0.77 = 23.4 kg trimmed raw meat. Trimming loses about 22 %, so you order 23.4 ÷ 0.78 = 30 kg as bought. Ordering 18 kg plus \"a bit\" would leave a third of the room without a main course."]),
           ("Measure your own numbers", ["Published yields are averages. Your supplier, the size of the pieces and the cook all change them. Run a yield test: weigh the product as delivered, after trimming and after cooking, write the % on the tech card, and repeat it when you change supplier."]),
           ("Then add a small reserve", ["For banquets add 3–5 % on top for replacements and the pass. On a buffet, where guests serve themselves, plan by the portion weights of your buffet standard rather than per plate."])]),
     "es": dict(slug="peso-bruto-neto-cuanto-pedir", t="Peso bruto y neto: cuánto pedir para un banquete", d="Merma y pérdida por cocción en dos pasos: cómo calculan los chefs la cantidad en crudo para las raciones cocinadas que sirven.",
        b=[("Dos pérdidas, dos pasos", ["Entre la entrega y el plato un producto pierde peso dos veces. Primero la merma: piel, huesos, espinas, corazones y todo lo que se recorta. Después la pérdida por cocción: agua y grasa que se quedan en la sartén o el horno. Calcúlalas una tras otra, nunca a ojo."]),
           ("Un ejemplo", ["Un banquete de 120 comensales con 150 g de solomillo cocinado por persona necesita 18 kg cocinados. El solomillo asado rinde un 77 %, así que necesitas 18 ÷ 0,77 = 23,4 kg de carne limpia en crudo. La limpieza pierde un 22 %, así que pides 23,4 ÷ 0,78 = 30 kg en bruto. Pedir 18 kg y \"un poco más\" dejaría a un tercio de la sala sin plato principal."]),
           ("Mide tus propios números", ["Los rendimientos publicados son medias. Tu proveedor, el tamaño de las piezas y el cocinero los cambian. Haz una prueba de rendimiento: pesa el producto tal como llega, después de limpiarlo y después de cocinarlo, anota el % en la ficha técnica y repítelo cuando cambies de proveedor."]),
           ("Y añade una pequeña reserva", ["En banquetes suma un 3–5 % para reposiciones y el pase. En un bufé, donde el cliente se sirve solo, planifica según los gramajes de tu estándar de bufé y no por plato."])]),
     "de": dict(slug="brutto-netto-bestellmenge", t="Brutto und netto: wie viel du für ein Bankett bestellst", d="Putzverlust und Garverlust in zwei Schritten: wie Köche die Rohware für die gegarten Portionen berechnen, die sie servieren.",
        b=[("Zwei Verluste, zwei Schritte", ["Zwischen Lieferung und Teller verliert ein Produkt zweimal Gewicht. Zuerst beim Putzen: Schale, Knochen, Haut, Strunk und alles, was weggeschnitten wird. Dann beim Garen: Wasser und Fett, die in Pfanne oder Ofen bleiben. Rechne beides nacheinander, nie als eine Schätzung."]),
           ("Ein Rechenbeispiel", ["Ein Bankett für 120 Gäste mit 150 g gegartem Rinderfilet pro Person braucht 18 kg gegart. Gebratenes Filet ergibt etwa 77 %, du brauchst also 18 ÷ 0,77 = 23,4 kg pariertes Rohfleisch. Beim Parieren gehen etwa 22 % verloren, also bestellst du 23,4 ÷ 0,78 = 30 kg brutto. Wer 18 kg und \"etwas mehr\" bestellt, lässt ein Drittel des Saals ohne Hauptgang."]),
           ("Eigene Zahlen messen", ["Veröffentlichte Ausbeuten sind Durchschnittswerte. Lieferant, Stückgröße und Koch verändern sie. Mach einen Ausbeutetest: Ware wie geliefert wiegen, nach dem Putzen und nach dem Garen, den Prozentwert in die Rezeptur schreiben und bei einem Lieferantenwechsel wiederholen."]),
           ("Dann eine kleine Reserve", ["Beim Bankett 3–5 % für Nachlieferungen und den Pass dazurechnen. Beim Buffet, wo sich die Gäste selbst bedienen, nach den Portionsgewichten deines Buffetstandards planen und nicht pro Teller."])])},
    {"tool": "done", "en": dict(slug="cooling-cooked-food-safely", t="Cooling cooked food safely: cook-chill in a professional kitchen", d="Why cooked food must cool fast, the usual HACCP limits, how to cool big batches, labelling and reheating.",
        b=[("Why speed matters", ["Bacteria grow fastest between about 10 and 60 °C. A stockpot of soup left to cool on the stove can sit in that range for many hours, and some bacteria form spores and toxins that reheating does not destroy. Cooling is a critical control point in every HACCP plan."]),
           ("The usual limits", ["The rule in this book: the core goes from 60 °C to below 10 °C within 90 minutes, and the food is then stored at 0–4 °C. Some HACCP plans allow up to 2 hours for the first step; the 90-minute target leaves a margin. If your own plan is stricter, follow it, and write the times and temperatures in the cooling log."]),
           ("How to cool big batches", ["Use a blast chiller when you have one. Without it, divide the batch: shallow gastronorm pans no deeper than 5 cm, joints cut into pieces under 2.5 kg, stocks and sauces in an ice bath with stirring. Never put a hot full pot into the walk-in: it warms everything around it."]),
           ("Label and reheat", ["Cover, label with the product, the date and time, and the use-by. Most cooked and chilled items keep 3 days at 0–4 °C unless your plan says otherwise. Reheat once, quickly, to at least 75 °C in the core, and do not cool the same food a second time."])]),
     "es": dict(slug="enfriar-alimentos-cocinados", t="Enfriar alimentos cocinados con seguridad: cocinar-enfriar en cocina profesional", d="Por qué lo cocinado debe enfriarse rápido, los límites APPCC habituales, cómo enfriar lotes grandes, el etiquetado y la regeneración.",
        b=[("Por qué importa la rapidez", ["Las bacterias crecen más rápido entre unos 10 y 60 °C. Una marmita de sopa que se enfría sobre el fogón puede pasar muchas horas en ese rango, y algunas bacterias forman esporas y toxinas que el recalentado no destruye. El enfriamiento es un punto de control crítico en todo plan APPCC."]),
           ("Los límites habituales", ["La regla de este libro: el interior pasa de 60 °C a menos de 10 °C en 90 minutos y después el alimento se guarda a 0–4 °C. Algunos planes APPCC permiten hasta 2 horas para la primera fase; el objetivo de 90 minutos deja margen. Si tu propio plan es más estricto, síguelo, y anota horas y temperaturas en el registro de enfriamiento."]),
           ("Cómo enfriar lotes grandes", ["Usa el abatidor si lo tienes. Si no, divide el lote: bandejas gastronorm planas de no más de 5 cm, piezas de carne de menos de 2,5 kg, fondos y salsas en baño de hielo removiendo. Nunca metas una olla llena y caliente en la cámara: calienta todo lo que tiene alrededor."]),
           ("Etiqueta y regenera", ["Tapa y etiqueta con el producto, la fecha y la hora, y la fecha de consumo. La mayoría de elaboraciones cocinadas y enfriadas duran 3 días a 0–4 °C salvo que tu plan diga otra cosa. Regenera una sola vez, rápido, hasta al menos 75 °C en el interior, y no vuelvas a enfriar el mismo alimento."])]),
     "de": dict(slug="gegarte-speisen-sicher-abkuehlen", t="Gegarte Speisen sicher abkühlen: Cook & Chill in der Profiküche", d="Warum Gegartes schnell abkühlen muss, die üblichen HACCP-Grenzwerte, wie man große Mengen kühlt, Etikettierung und Regenerieren.",
        b=[("Warum Tempo zählt", ["Bakterien vermehren sich am schnellsten zwischen etwa 10 und 60 °C. Ein Topf Suppe, der auf dem Herd abkühlt, kann viele Stunden in diesem Bereich bleiben, und manche Bakterien bilden Sporen und Toxine, die beim Aufwärmen nicht zerstört werden. Das Abkühlen ist in jedem HACCP-Konzept ein kritischer Kontrollpunkt."]),
           ("Die üblichen Grenzwerte", ["Die Regel in diesem Buch: der Kern geht innerhalb von 90 Minuten von 60 °C auf unter 10 °C, danach wird bei 0–4 °C gelagert. Manche HACCP-Konzepte erlauben für die erste Stufe bis zu 2 Stunden; das Ziel von 90 Minuten lässt Reserve. Ist dein eigenes Konzept strenger, folge ihm, und trage Zeiten und Temperaturen ins Abkühlprotokoll ein."]),
           ("Große Mengen abkühlen", ["Wenn vorhanden, den Schockkühler nutzen. Sonst die Menge teilen: flache GN-Behälter, höchstens 5 cm hoch, Fleischstücke unter 2,5 kg, Fonds und Saucen im Eisbad unter Rühren. Nie einen vollen heißen Topf ins Kühlhaus stellen: er erwärmt alles um sich herum."]),
           ("Etikettieren und regenerieren", ["Abdecken, mit Produkt, Datum und Uhrzeit und Verbrauchsdatum etikettieren. Die meisten gegarten und gekühlten Speisen halten 3 Tage bei 0–4 °C, sofern dein Konzept nichts anderes sagt. Nur einmal regenerieren, schnell, auf mindestens 75 °C Kerntemperatur, und dieselbe Speise nicht ein zweites Mal abkühlen."])])},
    {"tool": "done", "en": dict(slug="core-temperatures-meat-poultry-fish", t="Core temperatures for meat, poultry and fish: a chef's reference", d="The core temperatures a professional kitchen works to: poultry, mince, pork, beef and lamb, fish, reheating and hot holding, and how to probe.",
        b=[("Why the core", ["Bacteria on a whole muscle sit on the surface, and searing kills them. Inside mince, sausages, rolled and stuffed meat and poultry they are spread through the meat, so the centre has to reach a safe temperature. A probe thermometer in the thickest part is the only proof; colour and juices are not."]),
           ("The numbers in this book", ["Chicken, turkey and other poultry: 75 °C. Minced meat, burgers, meatballs and sausages: 75 °C. Pork loin and chops: 63–65 °C, then 5 minutes rest; neck and shoulder 68–70 °C or braised until tender. Whole beef, lamb and venison cuts: to the doneness ordered, from 52 °C rare. Fish: 63 °C, or the doneness of the dish for sashimi-grade fish bought for raw service. Reheating: 75 °C. Hot holding: 63 °C or above, for up to 2 hours."]),
           ("The exceptions", ["Duck breast, pigeon, quail and game-bird breasts can be served pink, at 52–57 °C, as whole muscle cooked to order. Never mince them and never hold them. Sous-vide cooking works with lower temperatures held for a set time; follow the time and temperature table of your HACCP plan, not the figures above."]),
           ("How to probe", ["Clean and disinfect the probe between products. Push it into the thickest part, away from bone, and wait until the reading stops moving. Check the thermometer in iced water (0 °C) and boiling water (100 °C at sea level) once a week, and write the result in the log."])]),
     "es": dict(slug="temperaturas-nucleo-carne-ave-pescado", t="Temperaturas en el núcleo de carne, ave y pescado: referencia para cocineros", d="Las temperaturas en el núcleo de una cocina profesional: aves, picada, cerdo, ternera y cordero, pescado, regeneración y mantenimiento en caliente.",
        b=[("Por qué el núcleo", ["En una pieza entera las bacterias están en la superficie, y el marcado las elimina. En la carne picada, las salchichas, las piezas rellenas o enrolladas y las aves están repartidas por dentro, así que el centro tiene que llegar a una temperatura segura. La única prueba es una sonda en la parte más gruesa; el color y los jugos no lo son."]),
           ("Los valores de este libro", ["Pollo, pavo y otras aves: 75 °C. Carne picada, hamburguesas, albóndigas y salchichas: 75 °C. Lomo y chuletas de cerdo: 63–65 °C y 5 minutos de reposo; cuello y paleta 68–70 °C o guisados hasta que estén tiernos. Piezas enteras de ternera, cordero y venado: al punto pedido, desde 52 °C poco hecho. Pescado: 63 °C, o el punto del plato si es pescado apto para consumo crudo. Regeneración: 75 °C. Mantenimiento en caliente: 63 °C o más, hasta 2 horas."]),
           ("Las excepciones", ["El magret de pato, el pichón, la codorniz y las pechugas de caza de pluma pueden servirse rosados, a 52–57 °C, como pieza entera cocinada al momento. Nunca se pican ni se mantienen. La cocina al vacío trabaja con temperaturas más bajas durante un tiempo fijado: sigue la tabla de tiempo y temperatura de tu plan APPCC, no estos valores."]),
           ("Cómo medir", ["Limpia y desinfecta la sonda entre productos. Clávala en la parte más gruesa, lejos del hueso, y espera a que la lectura se detenga. Comprueba el termómetro una vez por semana en agua con hielo (0 °C) y en agua hirviendo (100 °C a nivel del mar) y anota el resultado."])]),
     "de": dict(slug="kerntemperaturen-fleisch-gefluegel-fisch", t="Kerntemperaturen für Fleisch, Geflügel und Fisch: die Referenz für Köche", d="Die Kerntemperaturen einer Profiküche: Geflügel, Hackfleisch, Schwein, Rind und Lamm, Fisch, Regenerieren und Heißhalten, und richtig messen.",
        b=[("Warum der Kern", ["Bei einem ganzen Muskelstück sitzen die Bakterien an der Oberfläche, und das Anbraten tötet sie ab. In Hackfleisch, Würsten, gefüllten und gerollten Stücken und Geflügel sind sie im ganzen Fleisch verteilt, also muss die Mitte eine sichere Temperatur erreichen. Der einzige Beweis ist ein Einstichthermometer an der dicksten Stelle; Farbe und Saft sind es nicht."]),
           ("Die Werte in diesem Buch", ["Huhn, Pute und anderes Geflügel: 75 °C. Hackfleisch, Burger, Fleischbällchen und Würste: 75 °C. Schweinerücken und Koteletts: 63–65 °C, dann 5 Minuten ruhen; Nacken und Schulter 68–70 °C oder weich geschmort. Ganze Stücke von Rind, Lamm und Wild: auf den bestellten Garpunkt, ab 52 °C für rare. Fisch: 63 °C, oder der Garpunkt des Gerichts bei Fisch in Rohverzehrqualität. Regenerieren: 75 °C. Heißhalten: 63 °C oder mehr, bis zu 2 Stunden."]),
           ("Die Ausnahmen", ["Entenbrust, Taube, Wachtel und Brüste von Federwild dürfen rosa serviert werden, bei 52–57 °C, als ganzes Stück à la minute gegart. Nie hacken und nie warmhalten. Sous-vide arbeitet mit niedrigeren Temperaturen über eine festgelegte Zeit: folge der Zeit-Temperatur-Tabelle deines HACCP-Konzepts, nicht diesen Werten."]),
           ("Richtig messen", ["Die Sonde zwischen den Produkten reinigen und desinfizieren. In die dickste Stelle stechen, weg vom Knochen, und warten, bis der Wert stehen bleibt. Das Thermometer einmal pro Woche in Eiswasser (0 °C) und kochendem Wasser (100 °C auf Meereshöhe) prüfen und das Ergebnis eintragen."])])},
    {"tool": "salt", "en": dict(slug="brine-cure-salt-percentage", t="Brines and cures: salt as a percentage of the weight", d="How chefs dose salt for brines, dry cures and equilibrium seasoning as a percentage of weight, with times and a worked example.",
        b=[("Work in percent", ["A recipe that says \"a handful of salt\" gives a different result every time. Salt as a percentage of the weight of the food, or of the food plus the water, scales to any batch and gives the same seasoning on every shift."]),
           ("Brines", ["A wet brine of 5–8 % salt in the water seasons poultry and pork in 6–24 hours, depending on the size of the piece. A light 3 % brine suits fish fillets for 10–20 minutes. Keep brining food at 0–4 °C, fully covered, and weigh the water and the salt rather than measuring with cups."]),
           ("Equilibrium brine and dry cure", ["For an equilibrium brine, weigh the food and the water together and add 1.5–2 % of that total weight in salt: the food can never become saltier than the target, however long it stays. A dry cure for bacon or pancetta uses about 2.5–3 % salt on the weight of the meat, plus curing salt at the dose on the label, for 7–14 days."]),
           ("A worked example", ["2 kg chicken thighs in 2 kg water for an equilibrium brine at 1.8 %: 4,000 g × 0.018 = 72 g salt. Twelve hours at 0–4 °C later the meat is seasoned right through, and the brine is thrown away, never reused."])]),
     "es": dict(slug="salmuera-curado-porcentaje-sal", t="Salmueras y curados: la sal como porcentaje del peso", d="Cómo dosifican la sal los cocineros en salmueras, curados en seco y salmueras de equilibrio, en porcentaje del peso, con tiempos y un ejemplo.",
        b=[("Trabaja en porcentaje", ["Una receta que dice \"un puñado de sal\" da un resultado distinto cada vez. La sal como porcentaje del peso del alimento, o del alimento más el agua, se escala a cualquier lote y sala igual en cada turno."]),
           ("Salmueras", ["Una salmuera del 5–8 % de sal en el agua sazona aves y cerdo en 6–24 horas, según el tamaño de la pieza. Una salmuera ligera del 3 % sirve para filetes de pescado durante 10–20 minutos. Mantén el alimento en salmuera a 0–4 °C, cubierto, y pesa el agua y la sal en lugar de medir con vasos."]),
           ("Salmuera de equilibrio y curado en seco", ["Para una salmuera de equilibrio, pesa juntos el alimento y el agua y añade un 1,5–2 % de ese peso total en sal: el alimento nunca quedará más salado que el objetivo, por mucho tiempo que pase. Un curado en seco para panceta usa un 2,5–3 % de sal sobre el peso de la carne, más sal de curado en la dosis de la etiqueta, durante 7–14 días."]),
           ("Un ejemplo", ["2 kg de contramuslos de pollo en 2 kg de agua para una salmuera de equilibrio al 1,8 %: 4.000 g × 0,018 = 72 g de sal. Doce horas a 0–4 °C después la carne está sazonada por dentro, y la salmuera se desecha, nunca se reutiliza."])]),
     "de": dict(slug="lake-pokel-salz-prozent", t="Laken und Pökeln: Salz in Prozent vom Gewicht", d="Wie Köche Salz für Laken, Trockenpökeln und Gleichgewichtslaken in Prozent vom Gewicht dosieren, mit Zeiten und einem Rechenbeispiel.",
        b=[("In Prozent arbeiten", ["Ein Rezept mit \"einer Handvoll Salz\" gibt jedes Mal ein anderes Ergebnis. Salz in Prozent vom Gewicht des Lebensmittels, oder von Lebensmittel plus Wasser, lässt sich auf jede Menge skalieren und würzt in jeder Schicht gleich."]),
           ("Laken", ["Eine Lake mit 5–8 % Salz im Wasser würzt Geflügel und Schwein in 6–24 Stunden, je nach Größe des Stücks. Eine leichte 3-%-Lake passt für Fischfilets, 10–20 Minuten. Das Lebensmittel in der Lake bei 0–4 °C halten, ganz bedeckt, und Wasser und Salz wiegen statt mit Bechern zu messen."]),
           ("Gleichgewichtslake und Trockenpökeln", ["Für eine Gleichgewichtslake Lebensmittel und Wasser zusammen wiegen und 1,5–2 % dieses Gesamtgewichts als Salz zugeben: das Lebensmittel wird nie salziger als das Ziel, egal wie lange es liegt. Trockenpökeln für Bauchspeck nimmt etwa 2,5–3 % Salz auf das Fleischgewicht, dazu Pökelsalz nach der Dosierung auf dem Etikett, für 7–14 Tage."]),
           ("Ein Rechenbeispiel", ["2 kg Hähnchenkeulen in 2 kg Wasser als Gleichgewichtslake mit 1,8 %: 4.000 g × 0,018 = 72 g Salz. Nach zwölf Stunden bei 0–4 °C ist das Fleisch durchgewürzt, und die Lake wird weggeworfen, nie wiederverwendet."])])},
    # 14.12 item 10: searches that already find Toquebook (Search Console 28 days: "temper chocolate on marble" 165 impressions,
    # "water biscuit" 121, "beurre noisette" 50) get a short guide that leads to the tech card
    {"card": "1f6ddcbf", "en": dict(slug="temper-chocolate-on-marble", st="Temper chocolate on marble: dark, milk, white temps", t="How to temper chocolate on marble (tabling): temperatures for dark, milk and white", d="Tabling step by step: melting, cooling and working temperatures for dark, milk and white couverture, the knife test, and how to fix chocolate that will not set.",
        b=[("Why marble", ["Tempering makes the cocoa butter set in its stable crystal form, so the chocolate is glossy, snaps cleanly and shrinks out of moulds. Marble is heavy and stays cool, so it takes heat out of the chocolate fast and evenly. Work in a room at 18–20 °C, on a slab that is clean, dry and at room temperature: one drop of water makes the chocolate seize."]),
           ("The three temperatures", ["Melt: dark 50–55 °C, milk 45–50 °C, white 40–45 °C. This melts every crystal, including the unstable ones.", "Cool on the marble: pour about two thirds of the chocolate onto the slab and keep it moving with a palette knife and a scraper, spreading and gathering, until it thickens slightly: dark 27–28 °C, milk 26–27 °C, white 25–26 °C.", "Work: scrape it back into the remaining third and stir to working temperature: dark 31–32 °C, milk 29–30 °C, white 28–29 °C. Check the label of your couverture: every brand gives its own curve, and it wins over any table."]),
           ("The knife test", ["Dip the tip of a knife or a strip of paper and leave it at 20 °C. Tempered chocolate sets in 3–5 minutes, glossy and even, and snaps. Streaks, a dull surface or a soft set mean it is not in temper: cool it a little more on the marble and test again."]),
           ("When it goes wrong", ["Too thick to work: warm it by 1 °C at a time with a heat gun or a few seconds over a bain-marie, never above the working temperature. Above it, the stable crystals melt and you start again from cooling. Grey streaks after setting are fat bloom from chocolate out of temper; a white, dusty film is sugar bloom from moisture or a fridge. Without marble, use the seeding method or 1 % cocoa butter powder added at 34–35 °C."])]),
     "es": dict(slug="templar-chocolate-en-marmol", st="Templar chocolate en mármol: temperaturas", t="Cómo templar chocolate en mármol: temperaturas para negro, con leche y blanco", d="El templado en mármol paso a paso: temperaturas de fundido, enfriado y trabajo para cobertura negra, con leche y blanca, la prueba del cuchillo y qué hacer si no cristaliza.",
        b=[("Por qué mármol", ["Templar hace que la manteca de cacao cristalice en su forma estable: el chocolate queda brillante, se parte limpio y se despega de los moldes. El mármol es pesado y se mantiene frío, así que retira el calor del chocolate rápido y de forma pareja. Trabaja en una sala a 18–20 °C, con la losa limpia, seca y a temperatura ambiente: una gota de agua y el chocolate se espesa sin remedio."]),
           ("Las tres temperaturas", ["Fundir: negro 50–55 °C, con leche 45–50 °C, blanco 40–45 °C. Así se funden todos los cristales, también los inestables.", "Enfriar en el mármol: vierte unas dos terceras partes en la losa y muévelo sin parar con espátula y rasqueta, extendiendo y recogiendo, hasta que espese un poco: negro 27–28 °C, con leche 26–27 °C, blanco 25–26 °C.", "Trabajar: devuélvelo al tercio restante y mezcla hasta la temperatura de trabajo: negro 31–32 °C, con leche 29–30 °C, blanco 28–29 °C. Mira la etiqueta de tu cobertura: cada marca da su curva y manda sobre cualquier tabla."]),
           ("La prueba del cuchillo", ["Moja la punta de un cuchillo o una tira de papel y déjala a 20 °C. El chocolate templado cristaliza en 3–5 minutos, brillante y uniforme, y se parte. Vetas, superficie mate o un cuajado blando indican que no está templado: enfríalo un poco más en el mármol y repite la prueba."]),
           ("Cuando sale mal", ["Demasiado espeso: caliéntalo de 1 °C en 1 °C con decapador o unos segundos al baño maría, nunca por encima de la temperatura de trabajo. Si la pasas, los cristales estables se funden y vuelves a empezar desde el enfriado. Vetas grises tras cristalizar son fat bloom por falta de templado; una película blanca y polvorienta es sugar bloom por humedad o nevera. Sin mármol, usa el método de siembra o un 1 % de manteca de cacao en polvo a 34–35 °C."])]),
     "de": dict(slug="schokolade-temperieren-marmor", st="Schokolade auf Marmor temperieren: Temperaturen", t="Schokolade auf Marmor temperieren (Tablieren): Temperaturen für Zartbitter, Vollmilch und Weiß", d="Tablieren Schritt für Schritt: Schmelz-, Abkühl- und Arbeitstemperaturen für Zartbitter-, Vollmilch- und weiße Kuvertüre, die Messerprobe und was hilft, wenn die Schokolade nicht anzieht.",
        b=[("Warum Marmor", ["Beim Temperieren kristallisiert die Kakaobutter in ihrer stabilen Form: die Schokolade glänzt, bricht sauber und löst sich aus der Form. Marmor ist schwer und bleibt kühl, er nimmt der Schokolade schnell und gleichmäßig die Wärme. Arbeite in einem Raum mit 18–20 °C, auf einer sauberen, trockenen Platte bei Raumtemperatur: ein Tropfen Wasser, und die Schokolade stockt."]),
           ("Die drei Temperaturen", ["Schmelzen: Zartbitter 50–55 °C, Vollmilch 45–50 °C, Weiß 40–45 °C. So schmelzen alle Kristalle, auch die instabilen.", "Auf dem Marmor abkühlen: etwa zwei Drittel auf die Platte gießen und mit Palette und Spachtel ständig bewegen, verstreichen und zusammenschieben, bis sie leicht andickt: Zartbitter 27–28 °C, Vollmilch 26–27 °C, Weiß 25–26 °C.", "Arbeiten: zurück zum restlichen Drittel geben und auf Arbeitstemperatur rühren: Zartbitter 31–32 °C, Vollmilch 29–30 °C, Weiß 28–29 °C. Schau auf das Etikett deiner Kuvertüre: jeder Hersteller gibt seine eigene Kurve an, und die gilt vor jeder Tabelle."]),
           ("Die Messerprobe", ["Eine Messerspitze oder einen Papierstreifen eintauchen und bei 20 °C liegen lassen. Temperierte Schokolade zieht in 3–5 Minuten an, glänzend und gleichmäßig, und bricht. Schlieren, eine matte Oberfläche oder ein weiches Anziehen heißen: nicht temperiert. Auf dem Marmor etwas weiter abkühlen und neu testen."]),
           ("Wenn es schiefgeht", ["Zu dick zum Arbeiten: um jeweils 1 °C mit dem Heißluftfön oder wenige Sekunden über dem Wasserbad erwärmen, nie über die Arbeitstemperatur. Darüber schmelzen die stabilen Kristalle, und du beginnst wieder beim Abkühlen. Graue Schlieren nach dem Anziehen sind Fettreif aus nicht temperierter Schokolade, ein weißer, staubiger Film ist Zuckerreif durch Feuchtigkeit oder Kühlschrank. Ohne Marmor geht es mit der Impfmethode oder mit 1 % Kakaobutterpulver bei 34–35 °C."])])},
    {"card": "c55e103e", "en": dict(slug="water-biscuits-crackers-for-cheese", t="Water biscuits: thin crackers for the cheese board, in grams", d="A professional water biscuit recipe in grams: the dough ratio, rolling to 1 mm, docking, baking at 190 °C, and how long they keep crisp.",
        b=[("What a water biscuit is", ["A thin, plain cracker of flour, water, a little fat and salt, made to carry cheese without competing with it. Bought ones are flat; made in house they blister, snap and taste of baked flour and butter. They cost cents a portion and keep for weeks, so one batch covers a cheese trolley for a month."]),
           ("The dough", ["For 30 portions of 20 g: 400 g plain flour, 50 g butter, 170 g cold water, 4 g baking powder and 6 g salt, plus 6 g sea salt flakes for the top. Rub the butter into the dry ingredients, add the water and knead for 5 minutes to a firm dough. Wrap it and rest it for 30 minutes at 18–22 °C, so the gluten relaxes and the sheets do not shrink."]),
           ("Rolling, docking, baking", ["Roll through a pasta machine down to 1 mm: thicker sheets bake hard instead of crisp. Cut 6 cm rounds and dock them well with a fork, or they puff into pillows. Brush very lightly with water, sprinkle with salt flakes and bake at 190 °C for 8–10 minutes, until blistered and pale golden at the edges. Cool on a rack; a finished biscuit snaps, it does not bend."]),
           ("Keeping them crisp", ["Store airtight for up to 3 weeks. If they soften, re-crisp for 3 minutes at 150 °C and cool again. Serve about four biscuits, 20 g, per cheese portion. They contain gluten and milk."])]),
     "es": dict(slug="water-biscuits-crackers-para-queso", t="Water biscuits: crackers finos para la tabla de quesos, en gramos", d="Receta profesional de water biscuits en gramos: proporción de la masa, laminado a 1 mm, pinchado, horneado a 190 °C y cuánto tiempo se mantienen crujientes.",
        b=[("Qué es un water biscuit", ["Un cracker fino y sencillo de harina, agua, un poco de grasa y sal, pensado para acompañar el queso sin competir con él. Los comprados son planos; hechos en casa forman ampollas, se parten limpios y saben a harina horneada y mantequilla. Cuestan céntimos por ración y aguantan semanas: una tanda cubre el carro de quesos de un mes."]),
           ("La masa", ["Para 30 raciones de 20 g: 400 g de harina común, 50 g de mantequilla, 170 g de agua fría, 4 g de levadura química y 6 g de sal, más 6 g de escamas de sal para la superficie. Arena la mantequilla con los secos, añade el agua y amasa 5 minutos hasta una masa firme. Envuélvela y déjala reposar 30 minutos a 18–22 °C, para que el gluten se relaje y las láminas no encojan."]),
           ("Laminar, pinchar, hornear", ["Lamina con la máquina de pasta hasta 1 mm: más grueso sale duro, no crujiente. Corta discos de 6 cm y pínchalos bien con un tenedor, o se inflarán. Pinta muy ligeramente con agua, espolvorea las escamas de sal y hornea a 190 °C 8–10 minutos, hasta que tengan ampollas y los bordes dorado claro. Enfría en rejilla: un biscuit bien hecho se parte, no se dobla."]),
           ("Mantenerlos crujientes", ["Guárdalos en recipiente hermético hasta 3 semanas. Si se ablandan, recupéralos 3 minutos a 150 °C y deja enfriar. Sirve unos cuatro, 20 g, por ración de queso. Contienen gluten y leche."])]),
     "de": dict(slug="water-biscuits-cracker-zu-kaese", st="Water Biscuits: Cracker zu Käse, in Gramm", t="Water Biscuits: dünne Cracker für die Käseplatte, in Gramm", d="Professionelles Rezept für Water Biscuits in Gramm: Teigverhältnis, Ausrollen auf 1 mm, Stippen, Backen bei 190 °C und wie lange sie knusprig bleiben.",
        b=[("Was ein Water Biscuit ist", ["Ein dünner, schlichter Cracker aus Mehl, Wasser, etwas Fett und Salz, gemacht, um Käse zu tragen, ohne mit ihm zu konkurrieren. Gekaufte sind flach; selbst gemacht bekommen sie Blasen, brechen sauber und schmecken nach gebackenem Mehl und Butter. Sie kosten Cent pro Portion und halten Wochen: eine Charge reicht für einen Monat Käsewagen."]),
           ("Der Teig", ["Für 30 Portionen à 20 g: 400 g Weizenmehl, 50 g Butter, 170 g kaltes Wasser, 4 g Backpulver und 6 g Salz, dazu 6 g Salzflocken zum Bestreuen. Die Butter mit den trockenen Zutaten verreiben, das Wasser zugeben und 5 Minuten zu einem festen Teig kneten. Eingewickelt 30 Minuten bei 18–22 °C ruhen lassen, damit sich das Gluten entspannt und die Platten nicht schrumpfen."]),
           ("Ausrollen, stippen, backen", ["Mit der Nudelmaschine auf 1 mm ausrollen: dickere Platten werden hart statt knusprig. Runde Taler von 6 cm ausstechen und gut mit der Gabel stippen, sonst gehen sie wie Kissen auf. Ganz leicht mit Wasser bestreichen, mit Salzflocken bestreuen und bei 190 °C 8–10 Minuten backen, bis sie Blasen werfen und die Ränder hellgolden sind. Auf dem Gitter abkühlen; ein fertiger Biscuit bricht, er biegt sich nicht."]),
           ("Knusprig halten", ["Luftdicht bis zu 3 Wochen lagern. Wenn sie weich werden, 3 Minuten bei 150 °C aufbacken und wieder abkühlen. Etwa vier Stück, 20 g, pro Käseportion servieren. Enthält Gluten und Milch."])])},
    {"card": "3a759329", "en": dict(slug="beurre-noisette-brown-butter", st="Beurre noisette (brown butter): temperature, yield", t="Beurre noisette (brown butter): temperature, yield and how chefs use it", d="How to make beurre noisette in a professional kitchen: when to take it off the heat, why 1 kg of butter gives about 800 g, straining, storage and allergens.",
        b=[("What happens in the pan", ["Butter is about 82 % fat, 16 % water and 2 % milk solids. Over medium heat the water boils off under a layer of foam. Once it has gone, the temperature climbs and the milk solids sink and toast. At 150–160 °C they turn amber and the butter smells of hazelnuts: that is beurre noisette. A few seconds later it is beurre noir, bitter and burnt."]),
           ("Method", ["Dice the butter evenly so it melts at the same pace, and use a heavy, light-coloured pan so you can see the colour. Melt over medium heat and let it foam. When the foam settles and the solids are amber, take the pan off the heat at once and pour into a cold container, because the pan keeps cooking it. Strain through muslin or a fine filter if you need a clear butter; leave the solids in for financiers and sauces where the toasted flavour matters."]),
           ("Yield and cost", ["Count on about 800 g of brown butter from 1 kg of butter: the water goes, the fat stays. Cost your tech card on the 800 g, not the 1 kg, or every portion that uses it is undercosted by a fifth."]),
           ("Storage and service", ["Chill to 4 °C or below in a closed container, label it with the name, date and use-by, and keep it 7 days at 0–4 °C or 3 months at −18 °C. Warm to liquid for service: 10 g a portion over fish, vegetables or pasta. Allergen: milk (7)."])]),
     "es": dict(slug="beurre-noisette-mantequilla-avellana", st="Beurre noisette: temperatura y rendimiento", t="Beurre noisette (mantequilla avellana): temperatura, rendimiento y usos en cocina profesional", d="Cómo hacer beurre noisette en una cocina profesional: cuándo retirarla del fuego, por qué 1 kg de mantequilla da unos 800 g, colado, conservación y alérgenos.",
        b=[("Qué pasa en el cazo", ["La mantequilla tiene un 82 % de grasa, un 16 % de agua y un 2 % de sólidos lácteos. A fuego medio el agua se evapora bajo una capa de espuma. Cuando se ha ido, la temperatura sube y los sólidos lácteos caen al fondo y se tuestan. A 150–160 °C se vuelven ámbar y la mantequilla huele a avellana: es la beurre noisette. Unos segundos después es beurre noir, amarga y quemada."]),
           ("Elaboración", ["Corta la mantequilla en dados iguales para que se funda al mismo ritmo y usa un cazo de fondo grueso y claro para ver el color. Funde a fuego medio y deja que espume. Cuando la espuma baje y los sólidos estén ámbar, retira del fuego enseguida y vierte en un recipiente frío, porque el cazo sigue cocinándola. Cuela por estameña o filtro fino si necesitas una mantequilla limpia; deja los sólidos para financiers y salsas donde importa el sabor tostado."]),
           ("Rendimiento y escandallo", ["Cuenta con unos 800 g de mantequilla avellana por 1 kg de mantequilla: el agua se va, la grasa queda. Escandalla la ficha con los 800 g, no con el kilo, o cada ración que la use quedará infravalorada en una quinta parte."]),
           ("Conservación y servicio", ["Enfría a 4 °C o menos en recipiente cerrado, etiqueta con nombre, fecha y consumo preferente, y conserva 7 días a 0–4 °C o 3 meses a −18 °C. Para el servicio, calienta hasta que esté líquida: 10 g por ración sobre pescado, verduras o pasta. Alérgeno: leche (7)."])]),
     "de": dict(slug="beurre-noisette-braune-butter", st="Beurre noisette (braune Butter): Temperatur", t="Beurre noisette (braune Butter): Temperatur, Ausbeute und Einsatz in der Profiküche", d="Beurre noisette in der Profiküche: wann sie vom Herd muss, warum 1 kg Butter etwa 800 g ergibt, Passieren, Lagerung und Allergene.",
        b=[("Was im Topf passiert", ["Butter besteht aus etwa 82 % Fett, 16 % Wasser und 2 % Milcheiweiß. Bei mittlerer Hitze verdampft das Wasser unter einer Schaumschicht. Ist es weg, steigt die Temperatur, das Milcheiweiß sinkt ab und röstet. Bei 150–160 °C wird es bernsteinfarben und die Butter riecht nach Haselnuss: das ist Beurre noisette. Wenige Sekunden später ist es Beurre noir, bitter und verbrannt."]),
           ("Zubereitung", ["Die Butter gleichmäßig würfeln, damit sie gleich schnell schmilzt, und einen schweren, hellen Topf nehmen, um die Farbe zu sehen. Bei mittlerer Hitze schmelzen und schäumen lassen. Wenn der Schaum zusammenfällt und das Eiweiß bernsteinfarben ist, sofort vom Herd nehmen und in ein kaltes Gefäß gießen, denn der Topf gart weiter. Für klare Butter durch ein Passiertuch oder einen feinen Filter gießen; für Financiers und Saucen, bei denen das Röstaroma zählt, das Eiweiß drinlassen."]),
           ("Ausbeute und Kalkulation", ["Aus 1 kg Butter werden etwa 800 g braune Butter: das Wasser geht, das Fett bleibt. Kalkuliere die Rezeptur mit den 800 g, nicht mit dem Kilo, sonst ist jede Portion, die sie verwendet, um ein Fünftel zu billig gerechnet."]),
           ("Lagerung und Service", ["Im geschlossenen Behälter auf 4 °C oder darunter kühlen, mit Name, Datum und Verbrauchsdatum beschriften, 7 Tage bei 0–4 °C oder 3 Monate bei −18 °C lagern. Für den Service flüssig erwärmen: 10 g pro Portion über Fisch, Gemüse oder Pasta. Allergen: Milch (7)."])])},
]
TG.extend(ARTS)
TG.GUIDE.update(FQ.GUIDE_ADD)  # 22.12: how-to for the unit converter and the gastronorm pans  # 15.12: longer cook-chill article, new laminated dough article
CARD_LINK = {"en": "The tech card", "es": "La ficha técnica", "de": "Die Rezeptur"}
# what the reader of one article needs next
# the day each article went on the site
ART_DATE = {"food-cost-menu-price": "2026-11-30", "gross-net-weight-order": "2026-11-30", "cooling-cooked-food-safely": "2026-11-30", "brine-cure-salt-percentage": "2026-12-04", "core-temperatures-meat-poultry-fish": "2026-12-04",
            "beurre-noisette-brown-butter": "2026-12-14", "temper-chocolate-on-marble": "2026-12-14", "water-biscuits-crackers-for-cheese": "2026-12-14", "laminated-dough-croissant-puff-pastry": "2026-12-15"}
ART_NEXT = {"food-cost-menu-price": "gross-net-weight-order core-temperatures-meat-poultry-fish", "gross-net-weight-order": "food-cost-menu-price cooling-cooked-food-safely",
            "cooling-cooked-food-safely": "core-temperatures-meat-poultry-fish brine-cure-salt-percentage", "core-temperatures-meat-poultry-fish": "cooling-cooked-food-safely brine-cure-salt-percentage",
            "brine-cure-salt-percentage": "core-temperatures-meat-poultry-fish gross-net-weight-order", "temper-chocolate-on-marble": "laminated-dough-croissant-puff-pastry beurre-noisette-brown-butter",
            "water-biscuits-crackers-for-cheese": "laminated-dough-croissant-puff-pastry food-cost-menu-price", "beurre-noisette-brown-butter": "laminated-dough-croissant-puff-pastry temper-chocolate-on-marble",
            "laminated-dough-croissant-puff-pastry": "temper-chocolate-on-marble beurre-noisette-brown-butter"}
ART_HEAD = {"en": ("Articles for professional cooks", "Short, practical articles on costing, ordering and food safety, written by a working chef."),
            "es": ("Artículos para cocineros profesionales", "Artículos cortos y prácticos sobre escandallos, pedidos y seguridad alimentaria, escritos por un chef en activo."),
            "de": ("Artikel für Profiköche", "Kurze, praktische Artikel über Kalkulation, Bestellung und Lebensmittelsicherheit, geschrieben von einem aktiven Küchenchef.")}

# ---------- schools and kitchen teams ----------
SCHOOLS = {
    "en": dict(t="Toquebook for culinary schools: lessons, tests and {n} tech cards | Toquebook", h1="For culinary schools and apprenticeships",
               lead="A free kitchen app your students keep after the course: lessons with tests and certificates, a glossary, kitchen calculators and {n} professional tech cards in grams.",
               f=[("{m} training modules", "From knife skills, food safety and allergens to sauces, butchery, pastry, bread, banquets and modern techniques. Each lesson has key points, tables and common mistakes."),
                  ("Three levels, tests and certificates", "Commis, chef de partie and sous chef. Every module ends with a test; students who pass get a certificate with a QR code that anyone can check."),
                  ("Classes for teachers", "Start a class and share a code: students join with the code and their name, no Google account needed. Give modules, single lessons, station practice and timed class exams, then see every student's progress and the questions the class gets wrong. A second teacher can join, CSV export included."),
                  ("Print for the classroom", "Every lesson prints as an A4 handout, a worksheet with an answer key and a wall chart; every module test and class exam prints as a paper test with an answer key."),
                  ("Real tech cards", "Batch recipes in grams with yields, methods, storage, 14 allergens and nutrition. Students scale them, cost them and cook from them in class."),
                  ("Kitchen maths", "Food cost, trim loss, cooking yield, brines, baker's %, gastronorm pans and unit conversion: the numbers every cook needs at the station."),
                  ("Works offline, free", "No accounts needed, no ads. It runs on any phone or tablet and in the browser, so it works in a teaching kitchen with poor signal.")],
               cta="Using Toquebook with a class?", ctap="Write to me: I can set up modules and tech cards for your course plan and help you start.", btn="Write to me"),
    "es": dict(t="Toquebook para escuelas de cocina: lecciones, tests y {n} fichas técnicas | Toquebook", h1="Para escuelas de cocina y formación profesional",
               lead="Una app de cocina gratuita que tus alumnos conservan después del curso: lecciones con tests y certificados, glosario, calculadoras y {n} fichas técnicas profesionales en gramos.",
               f=[("{m} módulos de formación", "De cortes, seguridad alimentaria y alérgenos a salsas, despiece, pastelería, panadería, banquetes y técnicas modernas. Cada lección tiene puntos clave, tablas y errores frecuentes."),
                  ("Tres niveles, tests y certificados", "Commis, jefe de partida y segundo de cocina. Cada módulo termina con un test; quien lo aprueba obtiene un certificado con un código QR que cualquiera puede comprobar."),
                  ("Clases para profesores", "Crea una clase y comparte un código: los alumnos se unen con el código y su nombre, sin cuenta de Google. Asigna módulos, lecciones sueltas, prácticas de partida y exámenes de clase con tiempo, y ve el progreso de cada alumno y las preguntas que más falla la clase. Puede unirse un segundo profesor; con exportación CSV."),
                  ("Para imprimir en clase", "Cada lección se imprime como ficha A4, hoja de trabajo con soluciones y cartel de pared; cada test de módulo y examen de clase, como test en papel con hoja de respuestas."),
                  ("Fichas técnicas reales", "Recetas por lotes en gramos con rendimientos, elaboración, conservación, 14 alérgenos y nutrición. Los alumnos las escalan, las escandallan y cocinan con ellas en clase."),
                  ("Matemáticas de cocina", "Escandallo, merma, rendimiento, salmueras, porcentaje panadero, bandejas gastronorm y conversión de medidas: los números que todo cocinero necesita en su partida."),
                  ("Sin conexión y gratis", "Sin cuentas ni anuncios. Funciona en cualquier móvil, tableta y en el navegador, también en un aula-cocina con mala cobertura.")],
               cta="¿Usas Toquebook con un grupo?", ctap="Escríbeme: puedo preparar módulos y fichas técnicas según tu programa y ayudarte a empezar.", btn="Escríbeme"),
    "de": dict(t="Toquebook für Kochschulen: Lektionen, Tests und {n} Rezepturen | Toquebook", h1="Für Kochschulen und die Ausbildung",
               lead="Eine kostenlose Küchen-App, die deine Auszubildenden nach dem Kurs behalten: Lektionen mit Tests und Zertifikaten, Glossar, Küchenrechner und {n} professionelle Rezepturen in Gramm.",
               f=[("{m} Schulungsmodule", "Von Messertechnik, Lebensmittelsicherheit und Allergenen bis zu Saucen, Zerlegen, Patisserie, Brot, Bankett und modernen Techniken. Jede Lektion hat Kernpunkte, Tabellen und typische Fehler."),
                  ("Drei Stufen, Tests und Zertifikate", "Commis, Chef de Partie und Sous-Chef. Jedes Modul endet mit einem Test; wer besteht, bekommt ein Zertifikat mit QR-Code, den jeder prüfen kann."),
                  ("Klassen für Lehrkräfte", "Klasse anlegen und Code teilen: Auszubildende treten mit Code und Namen bei, ohne Google-Konto. Module, einzelne Lektionen, Postenübungen und Klassenprüfungen mit Zeitlimit zuweisen, den Fortschritt aller sehen und die Fragen, bei denen die Klasse Fehler macht. Eine zweite Lehrkraft kann beitreten; mit CSV-Export."),
                  ("Zum Ausdrucken", "Jede Lektion als A4-Handout, Arbeitsblatt mit Lösungen und Wandtafel; jeder Modultest und jede Klassenprüfung als Papiertest mit Lösungsschlüssel."),
                  ("Echte Rezepturen", "Chargenrezepte in Gramm mit Ausbeute, Zubereitung, Lagerung, 14 Allergenen und Nährwerten. Die Auszubildenden skalieren, kalkulieren und kochen damit im Unterricht."),
                  ("Küchenmathe", "Wareneinsatz, Putzverlust, Garausbeute, Laken, Bäckerprozent, GN-Behälter und Einheiten: die Zahlen, die jeder Koch am Posten braucht."),
                  ("Offline und kostenlos", "Keine Konten, keine Werbung. Läuft auf jedem Handy, Tablet und im Browser, auch in einer Lehrküche mit schlechtem Empfang.")],
               cta="Toquebook mit einer Klasse nutzen?", ctap="Schreib mir: ich richte Module und Rezepturen nach deinem Lehrplan ein und helfe beim Start.", btn="Schreib mir"),
}
F_PIC = {"schools": ("l-knife-safety", "l-kitchen-career", "l-briefing", "k-mine", "t-yield", "t-cost", "chef"),  # one drawing for each point
         "teams": ("l-kitchen-standards", "k-season", "fridge", "l-first-month", "l-people")}
TEAMS = {
    "en": dict(t="Toquebook for kitchen teams: tech cards, order lists, HACCP logs | Toquebook", h1="For kitchen teams in hotels, banquets and restaurants",
               lead="One standard for the whole brigade: the same tech cards, the same portions, the same order list. Free for every cook.",
               f=[("Your tech cards, one standard", "Write your own tech cards or start from {n} professional ones. Everyone cooks the same grams, the same method and the same plating."),
                  ("Order lists in a minute", "Pick the dishes and the number of guests: the order list adds up every product with trim losses, grouped by section and supplier. Send it as PDF or CSV."),
                  ("HACCP logs", "Fridge temperatures, cooling and deliveries with a monthly PDF for the inspector. Turn it on in Settings when your kitchen needs it."),
                  ("Onboarding new cooks", "A first-week plan, short lessons and tests, a glossary for cooks who speak another language, and an allergen matrix with a QR for guests."),
                  ("Shared kitchen (pilot)", "A shared space for the team with roles and the same recipes on every phone. We are testing it with a few kitchens in spring 2027.")],
               cta="Want your kitchen in the pilot?", ctap="Free for pilot kitchens. Tell me what you cook and how big the team is.", btn="Join the pilot"),
    "es": dict(t="Toquebook para equipos de cocina: fichas técnicas, pedidos, registros APPCC | Toquebook", h1="Para equipos de cocina de hoteles, banquetes y restaurantes",
               lead="Un estándar para toda la brigada: las mismas fichas, las mismas raciones, la misma lista de pedido. Gratis para cada cocinero.",
               f=[("Tus fichas, un estándar", "Escribe tus propias fichas técnicas o parte de {n} fichas profesionales. Todos cocinan los mismos gramos, la misma elaboración y el mismo emplatado."),
                  ("Pedidos en un minuto", "Elige los platos y el número de comensales: la lista de pedido suma cada producto con mermas, agrupado por partida y proveedor. Envíala en PDF o CSV."),
                  ("Registros APPCC", "Temperaturas de cámaras, enfriamiento y recepción, con un PDF mensual para la inspección. Actívalo en Ajustes cuando tu cocina lo necesite."),
                  ("Incorporar cocineros", "Un plan para la primera semana, lecciones cortas y tests, un glosario para cocineros de otros idiomas y una matriz de alérgenos con QR para los clientes."),
                  ("Cocina compartida (piloto)", "Un espacio común para el equipo con roles y las mismas recetas en cada móvil. Lo probamos con algunas cocinas en primavera de 2027.")],
               cta="¿Quieres tu cocina en el piloto?", ctap="Gratis para las cocinas piloto. Cuéntame qué cocinas y cuántos sois.", btn="Unirme al piloto"),
    "de": dict(t="Toquebook für Küchenteams: Rezepturen, Bestelllisten, HACCP-Protokolle | Toquebook", h1="Für Küchenteams in Hotel, Bankett und Restaurant",
               lead="Ein Standard für die ganze Brigade: dieselben Rezepturen, dieselben Portionen, dieselbe Bestellliste. Kostenlos für jeden Koch.",
               f=[("Deine Rezepturen, ein Standard", "Schreib eigene Rezepturen oder starte mit {n} professionellen. Alle kochen dieselben Gramm, dieselbe Zubereitung und dasselbe Anrichten."),
                  ("Bestellliste in einer Minute", "Gerichte und Gästezahl wählen: die Bestellliste summiert jedes Produkt mit Putzverlust, nach Posten und Lieferant gruppiert. Als PDF oder CSV senden."),
                  ("HACCP-Protokolle", "Kühltemperaturen, Abkühlen und Wareneingang mit Monats-PDF für die Kontrolle. In den Einstellungen einschalten, wenn deine Küche es braucht."),
                  ("Neue Köche einarbeiten", "Ein Plan für die erste Woche, kurze Lektionen und Tests, ein Glossar für Köche mit anderer Sprache und eine Allergenmatrix mit QR für Gäste."),
                  ("Gemeinsame Küche (Pilot)", "Ein gemeinsamer Bereich für das Team mit Rollen und denselben Rezepten auf jedem Handy. Wir testen ihn im Frühjahr 2027 mit einigen Küchen.")],
               cta="Deine Küche im Pilot?", ctap="Kostenlos für Pilotküchen. Erzähl mir, was du kochst und wie groß das Team ist.", btn="Beim Pilot mitmachen"),
}
TOOL_HEAD = {"en": ("Free kitchen calculators for chefs", "Food cost, trim loss, cooking yield, brines, units and gastronorm pans. They work in the browser, on the phone, with no sign-up."),
             "es": ("Calculadoras de cocina gratuitas para chefs", "Escandallo, merma, rendimiento, salmueras, medidas y bandejas gastronorm. Funcionan en el navegador y en el móvil, sin registro."),
             "de": ("Kostenlose Küchenrechner für Köche", "Wareneinsatz, Putzverlust, Garausbeute, Laken, Einheiten und GN-Behälter. Im Browser und auf dem Handy, ohne Anmeldung.")}
SYL_HEAD = {"en": ("Syllabus map", "Where the topics of each unit are taught in Toquebook. Toquebook is not accredited by City & Guilds, Skills England or the French Ministry of Education: the map is a study and planning aid and does not replace the official specification or its assessments.", "Unit", "Topic", "Toquebook modules", "Partly covered"),
            "es": ("Mapa de programas", "Dónde se enseñan en Toquebook los temas de cada unidad (en inglés). Toquebook no está acreditado por City & Guilds, Skills England ni el Ministerio de Educación francés: el mapa es una ayuda para estudiar y planificar y no sustituye al programa oficial ni a sus evaluaciones.", "Unidad", "Tema", "Módulos de Toquebook", "Parcialmente"),
            "de": ("Lehrplan-Abgleich", "Wo die Themen jeder Einheit in Toquebook behandelt werden (auf Englisch). Toquebook ist nicht von City & Guilds, Skills England oder dem französischen Bildungsministerium akkreditiert: der Abgleich ist eine Lern- und Planungshilfe und ersetzt nicht den offiziellen Lehrplan oder seine Prüfungen.", "Einheit", "Thema", "Toquebook-Module", "Teilweise")}
PROG_LINK = {"en": "The full course programme", "es": "Programa completo del curso (EN)", "de": "Der ganze Lehrplan (EN)"}
TOOL_FOR_LESSON = {"cost": "cost", "yield": "yield", "salt": "salt", "doneness": "done"}
LESSON_TOOL = {"yield-method": "yield", "salt-tables": "salt", "grill-doneness": "done", "buffet-salt": "salt", "laminated": "lam", "blast-chiller": "cool", "hold-regen": "cool",
               "bakers-percent": "bak", "preferments": "bak", "enriched-doughs": "bak", "flatbreads-pizza": "bak", "bread-faults": "bak"}


REF_KEEP = {"laminated", "spherification"}  # 21.12: reference pages with the most Google impressions keep their own address
LESSONS = []  # (title, address, words) of every lesson with tables, for the search
REF_REDIR = []  # (old lesson address, its module guide), written to _redirects by build_site.py


HOL_PLAN = {"christmas": ("christmas-lunch", (50, 100, 200)), "new-year": ("new-year-gala", (50, 100, 200)), "thanksgiving": ("thanksgiving-dinner", (50, 100, 200)), "ramadan": ("iftar-buffet", (100, 200, 300)), "easter": ("easter-lunch", (50, 100, 150))}  # site_global.HOLIDAY_PLANS
# the drawing of each module of the course, by its number
MOD_ART = dict(zip(range(1, 27), "chef knife fridge pan pasta vegplate egg roast fish sauce soup cake cloche smoker meat terrine platedsweet bread pickle tagine dietplate shaker steamer t-cost canteen celebrate".split()))
def mod_pic(m, size=64, eager=False):
    a = MOD_ART.get(m["n"], "chef"); src = f"/img/tool/{a[2:]}.webp" if a.startswith("t-") else f"/img/dish/{a}.webp"
    return f'<img src="{src}" alt="" width="{size}" height="{size}"{"" if eager else ' loading="lazy"'} decoding="async">'


# five questions from the tests: [lesson, number of the question in it, how far the answers are turned round (in the data the right one is mostly the second)]
QUIZ = [("core-temps", 1, 1), ("allergy-orders", 1, 3), ("emulsions", 1, 0), ("steak-salting", 0, 2), ("food-cost", 0, 0)]
def course_quiz(mods, ctx, n_q, picks=QUIZ, head="Try the tests", end="The tests in the app have {q} questions. The ones you miss come back until you know them.", go=("learn", "Open the course")):
    """Try the course before opening it: pass/quiz.js shows one question at a time. Without JavaScript all five stand there with their answers."""
    at = {x["id"]: (m, x) for m in mods.values() for x in m["L"]}; out = ""; e = html.escape
    for lid, i, turn in picks:
        if lid not in at or len(at[lid][1].get("lq") or []) <= i: continue
        m, x = at[lid]; q, opts, ok, *why = x["lq"][i]; order = [(k + turn) % len(opts) for k in range(len(opts))]
        out += (f'<li class="qz"><h3>{e(q)}</h3><div class="qo">{"".join(f'<button type="button"{" data-ok" if k == ok else ""}>{e(opts[k])}</button>' for k in order)}</div>'
                f'<div class="qk" role="status"><p><b data-ok="Right." data-no="Not quite.">Answer: {e(opts[ok])}.</b> {e(why[0] if why else x["k"])}</p><p class="qf"><button class="btn p qn" type="button">Next question</button><a href="{ctx["app"] + "#m-" + m["id"] if picks is QUIZ else "#" + lid}">Lesson: {e(x["t"])}</a></p></div></li>')
    return (f'<section class="quiz" aria-labelledby="qh"><div class="qh"><h2 id="qh">{e(head)}</h2><span class="qno" data-t="{{n}} of {{m}}"></span></div><ol>{out}</ol>'
            f'<div class="qend" data-t="{{n}} of {{m}} right" hidden><b></b><p>{end.format(q=n_q)}</p><div class="acts"><a class="btn p" href="{ctx["app"]}#{go[0]}">{go[1]}</a><button class="btn" type="button">Try again</button></div></div></section>')


def LEARN_FAQ(n_mod, n_les, n_q):
    """What people ask before they start a free course. Facts from the app: app/src/core/learnProgress.svelte.ts (pass mark, certificate)."""
    return [
        ("Is the cooking course free?", f"Yes. All {n_mod} modules, {n_les} lessons, the tests and the certificates are free. There are no ads and you do not need an account."),
        ("Do I get a certificate?", "Yes. Each module ends with a test of 15 questions, and 80 % is a pass. You put your name on a PDF certificate for the module, the level or the whole course. It is a training record you can show a chef, not a formal or accredited qualification."),
        ("Can I start with no experience?", "Yes. Level 1 (commis) starts with your first month in a kitchen, hygiene, safety and knife skills. Level 2 is for running a section and level 3 for running a shift, costs and banquets."),
        ("What do the lessons teach?", f"Professional kitchen work: cooking methods, meat, fish, sauces, pastry, bread, food safety and allergens, food cost, team work and banquets. Each lesson gives one key rule, the numbers in tables and the common mistakes. {n_q} test questions check it."),
        ("Which language is the course in?", 'The lessons are in English. The app menus are in English and Spanish, and the <a href="/glossary/">kitchen glossary</a> is in English, Spanish and German.'),
        ("Does it work on a phone?", 'Yes. It opens in the browser on any phone, tablet or computer. Android has an app on Google Play, and on an iPhone you <a href="/app/#iphone">add the web app to the Home Screen</a>. After that it works offline.'),
        ("Does it replace culinary school?", 'No. It gives the theory, the numbers and practice tasks to cook at your station, but nobody tastes your food. Culinary teachers use it beside their classes: see <a href="/schools/">Toquebook for schools</a>.'),
    ]


def build(ctx):
    page, e, buttons, contact = ctx["page"], ctx["e"], ctx["buttons"], ctx["contact"]
    learn, recipe_url, names, out = ctx["learn"], ctx["recipe_url"], ctx["names"], ctx["out"]
    n_rec = f'{len(recipe_url):,}'; n_mod = len(learn["mods"])
    urls = []
    with open(os.path.join(out, "t.js"), "w") as f: f.write(CALC_JS)
    calc_url = {k: {l: sp("tools", l) + C_TXT[k][l]["slug"] + "/" for l in LANGS} for k in C_ORDER}
    rlink = lambda i: f'<a href="{recipe_url[i]}">{e(names[i])}</a>' if i in recipe_url else e(names.get(i, ""))

    # 15.12: a how-to under each calculator (tools/site_tools_guide.py) and the article on the same subject
    art_by = {a[l_]["slug"]: a for a in ARTS for l_ in ("en",)}
    def guide_read(k, lang):
        a = art_by.get(TG.ARTICLE.get(k, ""))
        if not a: return ""
        A = a[lang]
        return f'<p class="note">{TG.READ[lang]}: <a href="{sp("arts", lang)}{A["slug"]}/">{e(A["t"])}</a></p>'

    # 22.12: a table to read without typing (from the calculator's own data where it has one) and a line to the app
    def ref_table(k, lang):
        t = lambda x: tr(x, lang)
        if k in FQ.TABLE: return FQ.table_html(*FQ.TABLE[k][lang], e)
        if k == "trim":
            h, c = FQ.H["trim"][lang]; return FQ.table_html(h, c, [[t(n), f"{p} %", f"{100 - p} %"] for n, p in TRIM], e)
        if k == "yield":
            h, c = FQ.H["yield"][lang]; return FQ.table_html(h, c, [[t(r[0])] + [x.replace(".", ",") if lang != "en" else x for x in r[1:5]] for r in rows_of(learn, "yield-method", 0)], e)
        if k == "salt":
            out = ""
            for n, key in ((0, "salt_dry"), (1, "salt_wet")):
                h, c = FQ.H[key][lang]
                rows = [[t(r[0]), r[1].replace(".", ",") if lang != "en" else r[1], re.sub(r"(\d)\.(\d)", r"\1,\2", t(r[2])) if lang != "en" else t(r[2])] for r in rows_of(learn, "salt-tables", n)]
                out += FQ.table_html(h, c, rows, e)
            return out
        if k == "conv":
            h, c = FQ.H["conv"][lang]
            num = lambda v: (f"{v:.0f}" if v >= 10 else f"{v:.1f}").replace(".", "," if lang != "en" else ".")
            return FQ.table_html(h, c, [[t(n), num(236.59 * d) + " g", num(14.787 * d) + " g", num(4.929 * d) + " g"] for n, d in DENS], e)
        if k == "pans":
            h, c = FQ.H["pans"][lang]; base = 510 * 305
            return FQ.table_html(h, c, [[n.split(" · ")[0], n.split(" · ")[1] if " · " in n else "600×400", ("×" + f"{a / base:.2f}").replace(".", "," if lang != "en" else ".")] for n, a in PANS], e)
        return ""
    APP_LINE = {"en": "The same calculator is in the free Toquebook app, offline, with your own products and prices",
                "es": "La misma calculadora está en la app gratuita Toquebook, sin conexión, con tus productos y precios",
                "de": "Derselbe Rechner ist in der kostenlosen Toquebook-App, offline, mit deinen Produkten und Preisen"}
    def app_link(k, lang):
        if not ctx.get("play_ref"): return ""
        return f'<p class="note"><a href="{ctx["play_ref"]("tool", C_TXT[k]["en"]["slug"])}" rel="noopener">{APP_LINE[lang]}</a></p>'

    # calculators
    for lang in LANGS:
        cards = ""
        for k in C_ORDER:
            T = C_TXT[k][lang]
            others = "".join(f'<li><a href="{calc_url[o][lang]}"><img src="/img/tool/{TOOL_PIC[o]}.webp" alt="" width="44" height="44" loading="lazy" decoding="async">{C_TXT[o][lang]["h1"].split(":")[0]}</a></li>' for o in C_ORDER if o != k)
            fz = '' if k == "done" else '<span class="fgo" role="img" aria-label="Fuego, the Toquebook kitchen flame"><img src="/fuego/fuego.webp" alt="" width="180" height="180" decoding="async"></span>'
            body = f'<p class="crumb"><a href="{sp("tools", lang)}">{sn("tools", lang)}</a></p><div class="ch"><div><h1>{T["h1"]}</h1><p class="lead">{T["lead"]}</p></div><div class="chs"><img src="/img/big/t-{TOOL_ICON[k]}.webp" alt="" width="384" height="384" decoding="async">{fz}</div></div><div class="cl"><div class="clm">{calc_body(k, lang, learn, e)}' \
                   f'<p class="note">{T["note"]}</p>{app_link(k, lang)}{ref_table(k, lang)}{TG.html(k, lang, e)}{FQ.faq_html(k, lang, e)}{guide_read(k, lang)}<div class="cta"><h2>{W[lang]["in_app"]}</h2><p>{W[lang]["app_line"]}</p>{buttons(lang=lang, medium="tool", campaign=C_TXT[k]["en"]["slug"])}</div></div>' \
                   f'<aside class="cla"><h2>{W[lang]["more_tools"]}</h2><ul>{others}</ul></aside></div>{"" if k == "done" else "<script src=/t.js defer></script><script src=\"/fuego/f.js\" defer></script>"}'
            ld = {"@context": "https://schema.org", "@type": "WebApplication", "name": T["h1"].split(":")[0], "description": T["desc"], "url": "https://toquebook.app" + calc_url[k][lang],
                  "inLanguage": lang, "applicationCategory": "UtilitiesApplication", "operatingSystem": "Any", "isAccessibleForFree": True,
                  "offers": {"@type": "Offer", "price": "0", "priceCurrency": "EUR"}, "publisher": {"@type": "Organization", "name": "Toquebook", "url": "https://toquebook.app"}}
            fq = FQ.faq_ld(k, lang)
            if k == "done": ld = None; ld = {"@context": "https://schema.org", **fq} if fq else None
            elif fq: ld = {"@context": "https://schema.org", "@graph": [{x: y for x, y in ld.items() if x != "@context"}, fq]}
            page(calc_url[k][lang], T["h1"] + " | Toquebook", T["desc"], body, ld, lang, calc_url[k])
            urls.append(calc_url[k][lang])
        h, ld = TOOL_HEAD[lang]
        def two(t):  # "Food cost calculator: recipe costing and menu price": the name, and on a phone the rest under it
            a, _, b = t.partition(": ")
            return f"<b>{a}</b>" + (f'<small class="s1">{b[:1].upper() + b[1:]}</small>' if b else "")
        for gname, keys in TOOL_GROUPS[lang]:
            cards += "".join(f'<li><a href="{calc_url[k][lang]}"><img src="/img/big/t-{TOOL_ICON[k]}.webp" alt="" width="384" height="384" decoding="async">{two(C_TXT[k][lang]["h1"])}<small>{C_TXT[k][lang]["lead"]}</small></a></li>' for k in keys)
        cards = f'<ul class="shg">{cards}</ul>'
        extra = f'<p class="ln"><a href="/reference/">{sn("ref", lang)}</a><a href="{sp("gloss", lang)}">{sn("gloss", lang)}</a></p>'
        page(sp("tools", lang), h + " | Toquebook", ld, f'<h1>{h}</h1><p class="lead">{ld}</p>{cards}{extra}', None, lang, alts_of("tools"))
        urls.append(sp("tools", lang))

    # glossary
    for lang in LANGS:
        h1, lead, ce, cs, cd = GL_HEAD[lang]
        gi = 0 if lang == "es" else 1
        secs = ""
        for g, items in learn["gloss"]:
            gname = g if lang == "en" else GL_GROUPS.get(g, (g, g))[gi]
            trs = "".join(f'<tr><td lang="en"><b>{e(x[0])}</b></td><td lang="es">{e(x[3] if len(x) > 4 else GL.get(x[0], ("", ""))[0])}</td><td lang="de">{e(x[4] if len(x) > 4 else GL.get(x[0], ("", ""))[1])}</td></tr>' for x in items)
            secs += f'<section class="tfs"><h2 id="{re.sub(r"[^a-z]+", "-", g.lower())}">{e(gname)}</h2><div class="tw"><table class="rt g3"><thead><tr><th>{ce}</th><th>{cs}</th><th>{cd}</th></tr></thead><tbody>{trs}</tbody></table></div></section>'
        jmp = "".join(f'<a href="#{re.sub(r"[^a-z]+", "-", g.lower())}">{e(g if lang == "en" else GL_GROUPS.get(g, (g, g))[gi])}</a>' for g, _ in learn["gloss"])
        page(sp("gloss", lang), h1 + " | Toquebook", lead, f'<h1>{h1}</h1><p class="lead">{lead}</p><input class="cf tf" type="search" placeholder="{FILT[lang][0]}" aria-label="{FILT[lang][0]}"><nav class="wbar np" aria-label="{dict(en="On this page", es="En esta página", de="Auf dieser Seite")[lang]}">{jmp}</nav><div data-tf>{secs}</div><div class="cta"><h2>{W[lang]["in_app"]}</h2><p>{lead}</p>{buttons(lang=lang)}</div>', None, lang, alts_of("gloss"))
        urls.append(sp("gloss", lang))

    # articles
    def art_row(a, lang):
        A = a[lang]
        return f'<li><a href="{sp("arts", lang)}{A["slug"]}/">{LK.small_pic(LK.SUBJECT_PIC["articles"][a["en"]["slug"]], 96)}<b>{e(A["t"])}</b><small>{e(A["d"])}</small></a></li>'
    by_slug = {a["en"]["slug"]: a for a in ARTS}
    for lang in LANGS:
        lst = ""
        for a in ARTS:
            A = a[lang]; u = sp("arts", lang) + A["slug"] + "/"
            body = "".join(f"<h2>{e(h)}</h2>" + "".join(f"<p>{e(p)}</p>" for p in ps) for h, ps in A["b"])
            ld = {"@context": "https://schema.org", "@type": "Article", "headline": A["t"], "description": A["d"], "inLanguage": lang, "datePublished": ART_DATE[a["en"]["slug"]], "author": {"@type": "Organization", "name": "Toquebook"}}
            if "tool" in a: link = f'<a class="btn p" href="{calc_url[a["tool"]][lang]}">{W[lang]["tool_link"]}: {C_TXT[a["tool"]][lang]["h1"].split(":")[0]}</a>'
            else: link = f'<a class="btn p" href="{recipe_url[a["card"]]}">{CARD_LINK[lang]}: {e(names[a["card"]])}</a>'
            nxt = "".join(art_row(by_slug[x], lang) for x in ART_NEXT[a["en"]["slug"]].split())
            page(u, A.get("st", A["t"]) + " | Toquebook", A["d"], f'<p class="crumb"><a href="{sp("arts", lang)}">{sn("arts", lang)}</a></p><article class="art"><h1>{e(A["t"])}</h1><p class="lead">{e(A["d"])}</p>{body}</article>'
                 f'<p class="np">{link}</p><div class="cta"><h2>{W[lang]["in_app"]}</h2><p>{W[lang]["app_read"]}</p>{buttons(lang=lang)}</div><div class="np"><h2>{dict(en="Read next", es="Sigue leyendo", de="Weiterlesen")[lang]}</h2><ul class="list arl">{nxt}</ul></div>',
                 ld, lang, {l: sp("arts", l) + a[l]["slug"] + "/" for l in LANGS})
            urls.append(u)
            lst += art_row(a, lang)
        h, d = ART_HEAD[lang]
        page(sp("arts", lang), h + " | Toquebook", d, f'<h1>{h}</h1><p class="lead">{d}</p><ul class="list arl">{lst}</ul>', None, lang, alts_of("arts"))
        urls.append(sp("arts", lang))

    # schools and teams
    for key, D in (("schools", SCHOOLS), ("teams", TEAMS)):
        for lang in LANGS:
            T = D[lang]; n_ = n_rec if lang == "en" else n_rec.replace(",", ".")
            fs = "".join(f'<li>{LK.small_pic(k, 84)}<div><h2>{h.format(n=n_, m=n_mod)}</h2><p>{x.format(n=n_, m=n_mod)}</p></div></li>' for k, (h, x) in zip(F_PIC[key], T["f"]))
            subj = "Toquebook%20for%20schools" if key == "schools" else "Toquebook%20kitchen%20pilot"
            prog = f'<p><a class="btn" href="/learn/">{PROG_LINK[lang]}</a></p>' if key == "schools" else ""
            if key == "schools" and learn.get("syl"):
                sh = SYL_HEAD[lang]; mt = {m["id"]: m for m in learn["mods"]}
                prog += f'<h2 id="syllabus">{sh[0]}</h2><p>{e(sh[1])}</p>' + "".join(
                    f'<details class="lmod"><summary><h3>{e(p_["t"])}</h3><span class="note">{e(p_["s"])}</span></summary><div class="tw"><table class="rt"><thead><tr><th>{sh[2]}</th><th>{sh[3]}</th><th>{sh[4]}</th></tr></thead><tbody>'
                    + "".join(f'<tr><td><b>{e(u[0])}</b></td><td>{e(u[1])}{"" if u[3] else f"<br><small>{sh[5]}: {e(u[4])}</small>"}</td><td>{"<br>".join(e(str(mt[i]["n"]) + ". " + mt[i]["t"]) for i in u[2] if i in mt)}</td></tr>' for u in p_["u"])
                    + '</tbody></table></div></details>' for p_ in learn["syl"])
            page(sp(key, lang), T["t"].format(n=n_), T["lead"].format(n=n_), f'<h1>{T["h1"]}</h1><p class="lead">{T["lead"].format(n=n_)}</p>{buttons(lang=lang, learn="learn" if key == "schools" else None)}<ul class="abr">{fs}</ul>{prog}'
                 f'<div class="cta"><h2>{T["cta"]}</h2><p>{T["ctap"]}</p><div class="acts"><a class="btn p" href="{contact}?subject={subj}">{T["btn"]}</a></div></div>', None, lang, alts_of(key))
            urls.append(sp(key, lang))

    # reference tables (English). 21.12 site cleanup (item 4): 158 short pages, one per lesson, became one guide per module
    # (/reference/<module>/, each lesson a section); the old lesson addresses 301 to their guide. The lessons Google
    # showed most keep their own page (REF_KEEP), and their guide links to it.
    idx = ""
    ref_at = {}
    def ref_tables(x, h):
        tabs = ""
        for tb in x.get("tb") or []:
            th = "".join(f"<th>{e(c)}</th>" for c in tb["h"])
            trs = "".join("<tr>" + "".join(f"<td>{e(c)}</td>" for c in r) + "</tr>" for r in tb["r"])
            tabs += f'<{h}>{e(tb["c"])}</{h}><div class="tw"><table class="rt"><thead><tr>{th}</tr></thead><tbody>{trs}</tbody></table></div>'
        mist = (f"<{h}>Common mistakes</{h}><ul>" + "".join(f"<li>{e(z)}</li>" for z in x["x"]) + "</ul>") if x.get("x") else ""
        tk = LESSON_TOOL.get(x["id"]) or TOOL_FOR_LESSON.get(x.get("tool") or "")
        tool = f'<p><a class="btn" href="{calc_url[tk]["en"]}">Calculator: {C_TXT[tk]["en"]["h1"].split(":")[0]}</a></p>' if tk else ""
        return f'<div class="lt2"><div>{tabs}</div><div>{mist}{tool}</div></div>' if tabs else f'<div>{mist}{tool}</div>'
    def lesson_text(x, h, opened=False):
        """The lesson itself under its tables: what to know, why it works, the steps, one example in numbers, what to check, a task at the station."""
        li = lambda a: "".join(f"<li>{e(z)}</li>" for z in a)
        d = x.get("d") or {}; pr = x.get("pr") or {}
        left = f'<{h}>What to know</{h}><ul class="lpt">{li(x.get("p") or [])}</ul>'
        if d: left += f'<{h}>Why it works</{h}><p>{e(d["w"])}</p><{h}>Step by step</{h}><ol class="lst">{li(d["s"])}</ol>'
        right = (f'<div class="lex"><{h}>An example in numbers</{h}><p>{e(d["e"])}</p></div><{h}>Check before you move on</{h}><ul class="lchk">{li(d["c"])}</ul>' if d else "")
        if pr:
            cards = [i for i in pr.get("r") or [] if i in recipe_url]
            right += (f'<{h}>Practice at your station</{h}><p>{e(pr["t"])}</p>' + ("" if d else f'<ul class="lchk">{li(pr["c"])}</ul>')
                      + (f'<p class="lrc">Cook it from {"a tech card" if len(cards) == 1 else "these tech cards"}:</p><ul class="lcards">' + "".join(f'<li><a href="{recipe_url[i]}">{e(names[i])}</a></li>' for i in cards) + "</ul>" if cards else ""))
        what = [f'{len(x["p"])} points'] + ([f'{len(d["s"])} steps', "an example in numbers"] if d else []) + (["a practice task"] if pr else [])
        return f'<details class="lread"{" open" if opened else ""}><summary><b>Read the lesson<span class="vh">: {e(x["t"])}</span></b><span class="note">{", ".join(what)}</span></summary><div class="lcol"><div>{left}</div><div>{right}</div></div></details>'
    lesson_ids = {x["id"] for m in learn["mods"] for x in m["L"]}
    course = sorted((m for m in learn["mods"] if any(x.get("tb") for x in m["L"])), key=lambda m: m["n"])
    gslug = lambda m: re.sub(r"[^a-z0-9]+", "-", m["t"].lower().replace("&", "and")).strip("-")
    level_of = {i: lv["t"].split(" · ")[-1].lower() for lv in learn.get("lv") or [] for i in lv["m"]}
    for m in learn["mods"]:
        ls = m["L"]
        if not any(x.get("tb") for x in ls): continue
        gs = gslug(m)
        assert gs not in lesson_ids, f"guide address {gs} is also a lesson id"
        gu = f"/reference/{gs}/"
        secs, toc = "", ""
        for x in ls:
            caps = ", ".join(tb["c"] for tb in x.get("tb") or [])
            if x["id"] in REF_KEEP:
                u = f'/reference/{x["id"]}/'
                page(u, f'{x["t"]}: {caps} | Toquebook', f'{x["k"]} Reference tables for professional cooks: {caps}.'[:300],
                     f'<p class="crumb"><a href="/reference/">Reference tables</a> › <a href="{gu}">{e(m["t"])}</a></p><h1>{e(x["t"])}</h1><p class="lead">{e(x["k"])}</p>{ref_tables(x, "h2")}{lesson_text(x, "h3", True)}'
                     f'<p class="ln"><a href="{gu}">All lessons of {e(m["t"])}</a></p>'
                     f'<div class="cta"><h2>Take the test in the app</h2><p>The module “{e(m["t"])}” ends with a test and a certificate. Free, works offline.</p>{buttons(learn="m-" + m["id"])}</div>')
                urls.append(u); ref_at[x["id"]] = u
                secs += f'<section id="{x["id"]}"><h2>{e(x["t"])}</h2><p>{e(x["k"])}</p><p class="ln"><a href="{u}">Open the lesson: {e(caps[:1].lower() + caps[1:])}</a></p></section>'
            else:
                REF_REDIR.append((f'/reference/{x["id"]}/', gu)); ref_at[x["id"]] = f'{gu}#{x["id"]}'
                secs += f'<section class="lsn" id="{x["id"]}"><div class="lsh">{LK.small_pic(LK.ART["lessons"][x["id"]], 120) if x["id"] in LK.ART["lessons"] else ""}<div><h2>{e(x["t"])}</h2><p class="lkey">{e(x["k"])}</p></div></div>{ref_tables(x, "h3")}{lesson_text(x, "h4", x is ls[0])}</section>'
            LESSONS.append((x["t"], ref_at[x["id"]], f'{x["k"]} {caps}'))
            toc += f'<a href="#{x["id"]}">{e(x["t"])}</a>'
        t_ = f'{m["t"]}: reference tables for chefs | Toquebook'
        d_ = (f'{m["t"]} for professional cooks: ' + "; ".join(x["t"] for x in ls) + ". Tables, numbers and common mistakes from the Toquebook course.")[:300]
        # five questions of this module, one from each lesson, the right answer never in the same place twice in a row
        picks = [(x["id"], min(1, len(x["lq"]) - 1), (m["n"] + j * 3) % 4) for j, x in enumerate([x for x in m["L"] if x.get("lq")][:5])]
        n_bank = len(m["quiz"]) + sum(len(x.get("lq") or []) for x in m["L"])
        quiz = course_quiz({m["id"]: m}, ctx, n_bank, picks, "Test yourself", "The module has {q} questions in the app, and a test of 15 gives you a certificate.", ("m-" + m["id"], "Take the full test"))
        k = course.index(m); near = [(w, course[j]) for w, j in (("Previous module", k - 1), ("Next module", k + 1)) if 0 <= j < len(course)]
        step = '<nav class="mnx np" aria-label="Modules">' + "".join(f'<a href="/reference/{gslug(z)}/">{mod_pic(z)}<small>{w}</small><b>{e(z["t"])}</b></a>' for w, z in near) + "</nav>"
        mld = {"@context": "https://schema.org", "@type": "LearningResource", "name": m["t"], "url": ctx["base"] + gu, "inLanguage": "en", "isAccessibleForFree": True, "learningResourceType": "Lesson",
               "educationalLevel": level_of.get(m["id"], "").capitalize(), "teaches": [x["t"] for x in ls], "isPartOf": {"@type": "Course", "name": "Professional cooking course, from commis to sous chef", "url": ctx["base"] + "/learn/"},
               "provider": {"@type": "Organization", "name": "Toquebook", "url": ctx["base"] + "/"}}
        page(gu, t_, d_, f'<p class="crumb"><a href="/learn/">Free cooking course</a> › <a href="/reference/">Reference tables</a></p><div class="mhd"><div><h1>{e(m["t"])}: lessons and reference tables</h1>'
             f'<p class="lead">Module {m["n"]} of the free Toquebook course, {level_of.get(m["id"], "")} level: {len(ls)} lessons with their tables, steps and common mistakes.</p>'
             f'<div class="acts np"><a class="btn p" href="{ctx["app"]}#m-{m["id"]}">Take the test in the app</a><button class="btn" type="button" onclick="print()">Print the module</button></div></div>{mod_pic(m, 200, True)}</div>'
             f'<nav class="wbar np" aria-label="On this page">{toc}</nav>{secs}{quiz}{step}'
             f'<div class="cta"><h2>Learn it at your station</h2><p>In the app the lessons work offline, the questions you miss come back, and the test gives you a certificate. Free, no account.</p>{buttons(learn="m-" + m["id"])}</div><script src="/quiz.js" defer></script>', mld)
        urls.append(gu)
        items = "".join(f'<li><a href="{ref_at[x["id"]]}">{e(x["t"])}<small>{e(", ".join(tb["c"] for tb in x["tb"]))}</small></a></li>' for x in ls if x.get("tb"))
        idx += f'<section class="tfs"><details class="lmod"{"" if idx else " open"}><summary>{mod_pic(m)}<h2>{e(m["t"])}</h2><span class="note">{sum(len(x.get("tb") or []) for x in ls)} tables</span></summary><ul><li><a href="{gu}"><b>The whole module on one page</b><small>Tables and lessons, to read or print</small></a></li>{items}</ul></details></section>'
    page("/reference/", "Reference tables for professional cooks | Toquebook", "Kitchen reference tables from the Toquebook lessons: doneness, yields, salting and brines, ratios, cooling, storage, allergens, pastry, bread and more.",
         f'<h1>Reference tables for professional cooks</h1><p class="lead">The tables from the Toquebook lessons: temperatures, yields, ratios, salting, storage and service standards.</p><input class="cf tf" type="search" placeholder="{FILT["en"][1]}" aria-label="{FILT["en"][1]}"><div data-tf>{idx}</div>')
    urls.append("/reference/")

    # the course programme (English): levels, modules, lessons; lessons with tables link to their reference page
    mods = {m["id"]: m for m in learn["mods"]}
    has_ref = {x["id"] for m in learn["mods"] for x in m["L"] if x.get("tb")}
    n_les = sum(len(m["L"]) for m in learn["mods"]); bank = lambda m: len(m["quiz"]) + sum(len(x.get("lq") or []) for x in m["L"])
    n_q = sum(bank(m) for m in learn["mods"])
    prog = ""
    levels = learn.get("lv") or [{"t": "Modules", "k": "", "m": list(mods)}]
    for lv in levels:
        ms = [mods[i] for i in lv["m"] if i in mods]
        prog += f'<section class="tfs"><h2>{e(lv["t"].replace(" · ", ": "))}</h2><p>{e(lv["k"])}</p>'
        for m in ms:
            def lesson_li(x):
                b = f'<b>{e(x["t"])}</b>'; im = LK.ART["lessons"].get(x["id"])
                if x["id"] in ref_at: b = f'<a href="{ref_at[x["id"]]}">{b}</a>'
                return f'<li{' class="ll"' if im else ""}>{LK.small_pic(im, 72) if im else ""}{b}<small>{e(x["k"])}</small></li>'
            li = "".join(lesson_li(x) for x in m["L"])
            prog += f'<details class="lmod"{" open" if m is ms[0] and lv is levels[0] else ""}><summary>{mod_pic(m)}<h3>Module {m["n"]}: {e(m["t"])}</h3><span class="note">{len(m["L"])} lessons</span></summary><ul>{li}</ul><p class="ln">{f'<a href="/reference/{gslug(m)}/">Read the module<span class="vh"> {m["n"]}</span></a>' if m in course else ""}<a href="{ctx["app"]}#m-{m["id"]}">Take the test<span class="vh"> of module {m["n"]}</span></a></p></details>'
        prog += "</section>"
    faq = LEARN_FAQ(len(learn["mods"]), n_les, n_q)
    quiz = course_quiz(mods, ctx, n_q)
    one = next(x for m in learn["mods"] for x in m["L"] if x["id"] == "standard-cuts"); om = next(m for m in learn["mods"] if one in m["L"])
    tab = lambda t: f'<h3>{e(t["c"])}</h3><div class="tw"><table class="rt"><thead><tr>{"".join(f"<th>{e(h)}</th>" for h in t["h"])}</tr></thead><tbody>{"".join("<tr>" + "".join(f"<td>{e(c)}</td>" for c in r_) + "</tr>" for r_ in t["r"])}</tbody></table></div>'
    sample = (f'<section class="less"><h2>One lesson in full: {e(one["t"].lower())}</h2><p class="lkey">{e(one["k"])}</p><div class="lt2">{"".join(f"<div>{tab(t)}</div>" for t in one["tb"])}</div>'
              f'<h3>Practice at your station</h3><p>{e(one["pr"]["t"])} Then check your own work:</p><ul class="lchk">{"".join(f"<li>{e(c)}</li>" for c in one["pr"]["c"])}</ul><p><a href="{ctx["app"]}#m-{om["id"]}">Open module {om["n"]} with its {len(om["L"])} lessons</a></p></section>')
    plain = lambda x: re.sub(r"<[^>]+>", "", x)
    faq_html = '<section class="guide faq"><h2>Questions about the course</h2>' + "".join(f"<h3>{q}</h3><p>{a}</p>" for q, a in faq) + "</section>"
    course_ld = {"@context": "https://schema.org", "@graph": [
        {"@type": "Course", "name": "Professional cooking course, from commis to sous chef", "url": ctx["base"] + "/learn/", "inLanguage": "en", "isAccessibleForFree": True,
         "description": f"{len(learn['mods'])} modules, {n_les} lessons and {n_q} test questions for working cooks and culinary students, in three levels.",
         "provider": {"@type": "Organization", "name": "Toquebook", "url": ctx["base"] + "/"}, "offers": {"@type": "Offer", "price": "0", "priceCurrency": "EUR", "category": "Free"},
         "educationalLevel": "Beginner to intermediate", "educationalCredentialAwarded": "Toquebook training record (not an accredited qualification)",
         "syllabusSections": [{"@type": "Syllabus", "name": m["t"], "position": m["n"]} for m in sorted(learn["mods"], key=lambda m: m["n"])]},
        {"@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": plain(a)}} for q, a in faq]}]}
    page("/learn/", "Free professional cooking course: modules, lessons and tests | Toquebook",
         f"A free course for working cooks and culinary students: {len(learn['mods'])} modules, {n_les} lessons and {n_q} test questions in three levels, from commis to sous chef. In the Toquebook app, offline.",
         f'<div class="lhd"><div><h1>A free cooking course, from commis to sous chef</h1><p class="lead">{len(learn["mods"])} modules and {n_les} lessons, from the first month in a kitchen to running banquets. A lesson is one key rule, the numbers in tables and the common mistakes. Each module ends with a test and a certificate. Free, no account needed, works offline.</p>{buttons(learn="learn")}</div>{quiz}</div>'
         f'<input class="cf tf" type="search" placeholder="{FILT["en"][2]}" aria-label="{FILT["en"][2]}"><div data-tf>{prog}</div>{sample}{faq_html}<div class="cta"><h2>Learn in the app</h2><p>Lessons, tests, mistakes to repeat and certificates are in the free Toquebook app, offline. Teaching a class? See <a href="{sp("schools", "en")}">Toquebook for schools</a>.</p>{buttons(learn="learn")}</div><script src="/quiz.js" defer></script>', course_ld)
    urls.append("/learn/")

    # holiday menus (English)
    packs = json.load(open(os.path.join(ctx["root"], "tools/site-data/seasons.json"), encoding="utf-8"))
    today = datetime.date.today().isoformat()
    by = {}
    for s in packs: by.setdefault(re.sub(r"-\d{4}$", "", s["id"]), []).append(s)
    hl = []
    for key, lst in by.items():
        lst.sort(key=lambda s: s["from"])
        s = next((x for x in lst if x["to"] >= today), lst[-1])
        name = re.sub(r"\s+20\d\d$", "", s["name"])
        u = f"/holidays/{key}/"
        # two cards with one name in a pack ("Roast Potatoes" twice): the collection tells them apart
        nn = {}
        for _, ids in s["secs"]:
            for i in ids:
                if i in recipe_url: nn[names[i]] = nn.get(names[i], 0) + 1
        def hlink(i, small=None):
            """A dish with its drawing and, in a few words, what it is (or its collection when the pack has two of one name)."""
            t = small or (ctx["coll"].get(i, "") if nn.get(names[i], 0) > 1 else ctx["desc"](i))
            return f'<a href="{recipe_url[i]}"><img src="/img/dish/{ctx["pic"](i)}.webp" alt="" width="64" height="64" loading="lazy" decoding="async"><span><b>{e(names[i])}</b>{f"<small>{e(t)}</small>" if t else ""}</span></a>'
        # a Christmas of 150 dishes was fifteen phone screens: the first list is open, the field opens the rest
        kept = [(t, [i for i in ids if i in recipe_url]) for t, ids in s["secs"]]; kept = [x for x in kept if x[1]]
        secs = "".join(f'<section class="tfs"><details class="lmod"{" open" if k == 0 or len(kept) < 3 else ""}><summary><h2>{e(t)}</h2><span class="note">{len(ids)} tech card{"" if len(ids) == 1 else "s"}</span></summary><ul class="dsh">' + "".join(f"<li>{hlink(i)}</li>" for i in ids) + "</ul></details></section>" for k, (t, ids) in enumerate(kept))
        if len(kept) > 2: secs = f'<input class="cf tf" type="search" placeholder="Find a dish on this page" aria-label="Find a dish on this page"><div data-tf>{secs}</div>'
        menu = ""
        # this year's pack may come without a set menu or a prep plan: the same holiday's next pack has them
        src = s if s.get("menu") else next((x for x in lst if x["from"] > s["from"] and x.get("menu")), s)
        if src.get("menu"):
            M = src["menu"]
            pl = HOL_PLAN.get(key)
            menu = (f'<section class="hmenu"><div class="hmh"><h2>{e(M["name"])}</h2><p class="note">A set menu for {M["pax"]} guests</p></div><ul class="dsh">' + "".join(f"<li>{hlink(i, c)}</li>" for c, i in M["lines"] if i in recipe_url) + "</ul>"
                    + (f'<div class="hmf np"><b>Plan it with quantities for</b><div class="gl">{"".join(f"""<a href="/plan/{pl[0]}-{g}-guests/">{g}<span class="vh"> guests</span></a>""" for g in pl[1])}</div><b>guests</b></div>' if pl else "") + "</section>")
        plan = '<h2 id="prep">Prep timeline</h2><ol class="prl">' + "".join(f"<li><b>{e(w)}</b><p>{e(PLAN_FIX.get(x, x))}</p></li>" for w, x in src["plan"]) + "</ol>" if src.get("plan") else ""
        n_cards = len({i for _, ids in s["secs"] for i in ids if i in recipe_url})
        page(u, f"{name}: tech cards, banquet menu and prep plan | Toquebook", f'{s["blurb"]} {n_cards} professional tech cards.'[:300],
             f'<p class="crumb"><a href="/holidays/">Holiday menus</a></p><div class="mhd"><div><h1>{e(s["title"])}</h1><p class="hwhen">{e(s["eyebrow"].replace(" · ", ", "))}</p><p class="lead">{e(s["blurb"])}</p><div class="acts np"><a class="btn p" href="#dishes">See the {n_cards} dishes</a>{'<button class="btn" type="button" onclick="print()">Print the menu and prep plan</button>' if menu or plan else ""}</div></div><img src="/img/big/{LK.ART["holidays"].get(key) or HOL_PIC.get(key, "platedsweet")}.webp" alt="" width="240" height="240" decoding="async"></div>{menu}{plan}<h2 id="dishes">All dishes of the pack</h2><div class="hsecs">{secs}</div>'
             f'<div class="cta"><h2>Cook it for your guest count</h2><p>In the app the pack opens on the Today screen before the holiday, with the menu, the order list and a short test for the team.</p>{buttons()}</div>')
        urls.append(u)
        when = re.sub(r"^\D+? · ", "", s["eyebrow"]).replace(" · ", ", ")  # the name of the holiday stands above it
        hl.append((min([c[1] for c in s.get("count", []) if c[1] >= today] or [("" if s["to"] >= today else "9") + s["to"]]),  f'<li><a href="{u}"><img src="/img/big/{LK.ART["holidays"].get(key) or HOL_PIC.get(key, "platedsweet")}.webp" alt="" width="520" height="520"{"" if len(hl) < 4 else ' loading="lazy"'} decoding="async"><b>{e(name)}</b><small>{e(when)}<br>{n_cards} tech cards</small></a></li>'))
    hl.sort()
    page("/holidays/", "Holiday menus for professional kitchens | Toquebook", "Tech cards, banquet menus and prep timelines for Christmas, New Year, Lunar New Year, Ramadan, Easter, Thanksgiving, Diwali and other holidays around the world.",
         f'<h1>Holiday menus for professional kitchens</h1><p class="lead">Festive tech cards, a set menu and a prep timeline for the big holidays around the world, in the order they come.</p>{ctx["countdown"]("en")}<ul class="shg hol">{"".join(x[1] for x in hl)}</ul><script src="/fuego/f.js" defer></script><script src="/fuego/ui.js" defer></script>')
    urls.append("/holidays/")
    return urls
