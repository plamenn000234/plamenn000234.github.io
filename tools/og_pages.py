"""A link poster for every page of toquebook.app that is not a card, a set or a home recipe: collections, products,
techniques, calculators, event plans, holiday menus, articles, reference tables.

The same steel rail and white ticket as og_home.py, with the page's own heading, one line and a drawing. The drawing of a
collection is its own icon; the other pages find theirs by a word of the English address.
"""
import html
import os
import re

PICS = [(p, re.compile(r)) for p, r in (
    ("tiered", "wedding|celebration"), ("canape", "canape"), ("bowlfood", "bowl-food"), ("canteen", "buffet-dinner|buffet-service"), ("coffee", "coffee|conference"), ("dates", "iftar|ramadan"),
    ("pineplate", "christmas"), ("dumpling", "lunar"), ("glass", "new-year|wine"), ("pheasant", "thanksgiving|game|turkey|duck"), ("egg", "easter|eggs"), ("pretzel", "oktoberfest"),
    ("grill", "summer-grill|grilling|butchery"), ("cake", "hanukkah|mothers|dessert"), ("choco", "chocolate|valentines"), ("handi", "diwali|holi/|spices"), ("beer", "st-patricks"), ("crawfish", "mardi-gras|shellfish|prawn"),
    ("soup", "halloween|soup"), ("tagine", "eid-al"), ("mochi", "mid-autumn"), ("semi", "passover"), ("croissant", "lamina|croissant|pastry-foundations"), ("eclair", "pastry-and-desserts"),
    ("boule", "baker|baking|bread"), ("gravlax", "salmon|cur(?:e|ing)|brine|garde-manger"), ("sardines", "tuna"), ("fish", "fish|sea-bass"), ("rice", "rice"), ("pasta", "pasta"), ("cheese", "cheese|water-biscuits"),
    ("chicken", "chicken"), ("roast", "lamb|pork|doneness|core-temp|meat-proteins"), ("meat", "beef|trim|gross-net|cooking-yield"), ("aubergine", "aubergine"), ("porcini", "mushroom"), ("chickpea", "pulses|tofu"),
    ("vegplate", "potato|root-veg|vegetable"), ("leaf", "greens|brassicas|salad"), ("herb", "tomato|squash|special-diets"), ("platedsweet", "berries|citrus|apples|fruit"), ("marinade", "marinade"), ("jar", "ferment|pickl"),
    ("smoker", "smok"), ("hotpot", "poach"), ("pan", "frying|cooking-methods|gastronorm"), ("pot", "brais|confit|scaler"), ("sauce", "sauce|noisette"), ("fridge", "cool|fridge|food-safety|how-long"), ("jug", "unit-converter|bar-coffee"),
    ("quenelle", "sous-vide|modern-tech"), ("flatware", "food-cost|cost-quality|order-sheet|banquets"), ("knife", "knife|equipment"), ("dietplate", "allergen"), ("chef", "learn|schools|teams|about|start-here|shift|glossary|standard|press"),
    ("cloche", "services|recipes|plan/$|holidays/$|portions/$"), ("board", "."))]
HOME = {"en": ("Recipes in grams", "Dinner for four or a banquet for two hundred", (("52 weeks of dinners", "pot"), ("Tech cards for a working kitchen", "cloche"), ("Kitchen calculators", "jug"))),
        "es": ("Recetas en gramos", "Una cena para cuatro o un banquete para doscientos", (("52 semanas de cenas", "pot"), ("Fichas técnicas para tu cocina", "cloche"), ("Calculadoras de cocina", "jug"))),
        "de": ("Rezepturen in Gramm", "Von zehn Portionen bis zum Bankett", (("Rezepturen für die Profiküche", "cloche"), ("Küchenrechner", "jug"), ("Eventplaner", "tiered")))}

text = lambda x: re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", x))).strip()


def pic(path, icons):
    """path: the English address. icons: slug of a collection -> its drawing."""
    m = re.match(r"/c/([^/]+)/", path)
    if m and m.group(1) in icons: return icons[m.group(1)]
    return next(p for p, r in PICS if r.search(path))


def line(body, desc):
    """The first sentence under the heading, if it is short enough for the ticket."""
    m = re.search(r'<p class="lead"[^>]*>(.*?)</p>', body, re.S)
    for t in ([text(m.group(1))] if m else []) + [desc]:
        s = re.split(r"(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚÑÄÖÜ¿¡\d])", t)[0]
        s = s if len(s) <= 95 else s.split(": ")[0]
        if 12 <= len(s) <= 95: return s
    return ""


def make(poster, out, path, en, body, desc, lang, icons):
    """Writes the poster and gives its address on the site."""
    f = "og-site/p/" + (path.strip("/").replace("/", "-") or "home") + ".jpg"; to = os.path.join(out, f)
    if en == "/":
        poster.week(to, *HOME[lang])
    else:
        h = re.search(r"<h1[^>]*>(.*?)</h1>", body, re.S)
        if not h: return None
        h = text(h.group(1)); l = line(body, desc)
        if len(h) > 46: h = h.split(": ")[0]  # three lines of the ticket
        poster.dish(to, h, [l] if l else [], pic(en, icons))
    return "/" + f
