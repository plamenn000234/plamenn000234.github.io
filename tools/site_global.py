"""The site as an open professional library (global rethink of 09.12.2026, all 18 items, role a).

Built by tools/build_site.py: texts for the new menu, home, app page, "Toquebook for kitchens" packages,
and the new pages: /search/ (filters), /standard/, /plan/ (event planners), /app/, robots.txt, llms.txt,
the tiny offline worker /sw.js and the cookie-less goal counter (POST api.toquebook.app/ev, v = "site").
"""
import site_look as K
import hashlib, json, math, os, re
from product_units import NOT_BOUGHT

API = "https://api.toquebook.app"

# ---------- 4: the menu: Library / Tools / Meal prep (not on a phone: no room, the home page has it) / For kitchens / App ----------
NAV = {
    "en": dict(lib="Library", tools="Tools", kit="For kitchens", app="App", home=("Meal prep",), s=("Library", "Tools", "Kitchens", "App")),
    "es": dict(lib="Biblioteca", tools="Herramientas", kit="Para cocinas", app="App", home=("Meal prep",), s=("Fichas", "Cálculo", "Cocinas", "App")),
    "de": dict(lib="Bibliothek", tools="Werkzeuge", kit="Für Küchen", app="App", s=("Rezepte", "Rechner", "Küchen", "App")),
}
APP_PATH = {"en": "/app/", "es": "/es/app/", "de": "/de/app/"}
KIT_NAME = {"en": "Toquebook for kitchens", "es": "Toquebook para cocinas", "de": "Toquebook für Küchen"}

# ---------- 3: one promise on the home page: search first, three doors ----------
HOME = {
    "en": dict(title="Toquebook: free tech cards and kitchen tools for chefs",
               desc="{n} free professional tech cards in grams: scale them to your guests, print them, filter by allergens. Kitchen calculators, event planners and a free offline app.",
               kick="Free tech cards for professional kitchens",
               lead="Find a tech card, scale it to your guests and print it, or take it to the kitchen in the free app. Written by a working chef: grams, temperatures, HACCP and allergens on every card.",
               doors=[("Find a tech card", "Search with filters: allergens, diet, course, cuisine.", "/search/", "dish/cloche"),
                      ("Calculate", "Food cost, yield, brines, doneness, pans, units.", "tools", "tool/cost"),
                      ("Tech cards for your menu", "A chef writes them for your kitchen, from €12 a dish. The first 5 are free.", "kit", "dish/chef")],
               plan=("Planning an event?", "Menus with quantities and a prep plan for 50 to 300 guests.", "Event planners"),
               app=("Take it to the kitchen", "The free app works offline on Android, iPhone and in the browser: scaling, one order list for the whole menu, cook mode with timers.", "About the app")),
    "es": dict(title="Toquebook: fichas técnicas gratis y herramientas para chefs",
               desc="{n} fichas técnicas profesionales gratis en gramos: escálalas a tus comensales, imprímelas, filtra por alérgenos. Calculadoras de cocina y una app gratuita sin conexión.",
               kick="Fichas técnicas gratis para cocinas profesionales",
               lead="Encuentra una ficha técnica, escálala a tus comensales e imprímela, o llévala a la cocina en la app gratuita. Escritas por un chef en activo: gramos, temperaturas, APPCC y alérgenos en cada ficha.",
               doors=[("Encontrar una ficha", "Por plato, producto o cocina; también en español.", "/es/recetas/", "dish/cloche"),
                      ("Calcular", "Escandallo, rendimiento, salmueras, puntos de cocción, bandejas, unidades.", "tools", "tool/cost"),
                      ("Fichas para tu carta", "Un chef las escribe para tu cocina, desde 12 € por plato. Las 5 primeras, gratis.", "kit", "dish/chef")],
               plan=("¿Preparas un evento?", "Menús con cantidades y plan de producción para 50 a 300 comensales (en inglés).", "Planificadores de eventos"),
               app=("Llévala a la cocina", "La app gratuita funciona sin conexión en Android, iPhone y el navegador: escalado, una lista de pedido para todo el menú y modo cocina con temporizadores.", "Sobre la app")),
    "de": dict(title="Toquebook: kostenlose Rezepturen und Küchenwerkzeuge",
               desc="{n} kostenlose professionelle Rezepturen in Gramm: auf deine Gäste skalieren, drucken, nach Allergenen filtern. Küchenrechner und eine kostenlose Offline-App.",
               kick="Kostenlose Rezepturen für Profiküchen",
               lead="Rezeptur finden, auf deine Gäste skalieren und ausdrucken oder mit der kostenlosen App in die Küche mitnehmen. Von einem aktiven Küchenchef: Gramm, Temperaturen, HACCP und Allergene. Die Rezepturen sind auf Englisch.",
               doors=[("Rezeptur finden", "Mit Filtern: Allergene, Ernährung, Gang, Küche (Englisch).", "/search/", "dish/cloche"),
                      ("Rechnen", "Wareneinsatz, Ausbeute, Laken, Garstufen, GN-Behälter, Einheiten.", "tools", "tool/cost"),
                      ("Rezepturen für deine Karte", "Ein Küchenchef schreibt sie für deine Küche, ab 12 € pro Gericht. Die ersten 5 sind kostenlos.", "kit", "dish/chef")],
               plan=("Ein Event planen?", "Menüs mit Mengen und Produktionsplan für 50 bis 300 Gäste (Englisch).", "Event-Planer"),
               app=("Mit in die Küche", "Die kostenlose App läuft offline auf Android, iPhone und im Browser: Skalieren, eine Bestellliste für das ganze Menü, Kochmodus mit Timern.", "Mehr zur App")),
}

# ---------- 16 + 15: the app page (Android, iPhone through "Add to Home Screen", web) ----------
SHARE_SVG = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M8 7l4-4 4 4"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/></svg>'
PLUS_SVG = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/></svg>'
APPP = {
    "en": dict(title="The Toquebook app: free, offline, for Android, iPhone and web", desc="The free Toquebook app for chefs: {n} tech cards that scale to your guests, one order list for the whole menu, cook mode with timers, HACCP logs. No ads, works offline.",
               h1="One free app for home dinners and for work", lead="At home it plans a week of dinners cooked in one go. In a professional kitchen it scales {n} tech cards to your guests. No ads, no account needed, works offline.",
               home=("At home", "Pick a set of three dinners or put your own together. You get one shopping list, one cooking plan with timers, and a note of what to thaw and when.", "See all 52 weeks of dinners"),
               pro=("In a professional kitchen", "Set the guest count and every gram follows, from one card to the order list for the whole menu."), get="Put it on your phone or computer",
               android=("Android", "From Google Play. Tech card links from this site open straight in the app."),
               ios=("iPhone and iPad", "There is no App Store version yet. The web app does the same and stays on your phone, offline:",
                    ["Open <a href=\"https://app.toquebook.app/\">app.toquebook.app</a> in Safari.", "Tap Share {s}, then <b>Add to Home Screen</b>&nbsp;{p}.", "Open Toquebook from the Home Screen: it starts full screen and works without internet."]),
               web=("Computer", "Open the web app in any browser. It keeps working offline once it has loaded."), open="Open the web app",
               bridge=("From this site to the app", "Every tech card and collection here has an Open in the app button: it opens that card or collection in the app, ready to scale for your guests."),
               what="What it does",
               new=('New in version 3.6', [('A recipe from any page', 'Paste the address or share the page to Toquebook. Most recipe sites work: the ingredients arrive with their amounts, ready to scale.'), ('Steps read aloud', 'With wet hands, cook mode reads each step with its amounts. Tick it and the next one starts.'), ('What to use instead', 'No crème fraîche, no buttermilk? The recipe says what to take, how much, and which allergen comes with it.'), ('A cooking diary', 'What you cooked and when, with your photo and a note for the next time.'), ('Your own folders', 'Sunday lunches, the summer menu, anything. A folder prints as one book of cards.'), ('A widget on Android', "Tonight's dinner and the shopping list on the home screen.")])),
    "es": dict(title="La app Toquebook: gratis, sin conexión, para Android, iPhone y web", desc="La app gratuita Toquebook para chefs: {n} fichas técnicas que se escalan a tus comensales, una lista de pedido para todo el menú, modo cocina con temporizadores y registros APPCC. Sin anuncios, sin conexión.",
               h1="Una app gratis para las cenas de casa y para el trabajo", lead="En casa organiza las cenas de la semana en una sola sesión de cocina. En una cocina profesional escala {n} fichas técnicas a tus comensales. Sin anuncios, sin cuenta, funciona sin conexión.",
               home=("En casa", "Elige un menú de tres cenas o monta el tuyo. Tienes una lista de la compra, un plan de cocina con temporizadores y un aviso de qué descongelar y cuándo.", "Ver las 52 semanas de cenas"),
               pro=("En una cocina profesional", "Pon los comensales y cada gramo se ajusta, desde una ficha hasta la lista de pedido de todo el menú."), get="Ponla en tu teléfono o en tu ordenador",
               android=("Android", "Desde Google Play. Los enlaces a fichas de esta web se abren directamente en la app."),
               ios=("iPhone y iPad", "Todavía no hay versión en App Store. La app web hace lo mismo y se queda en tu teléfono, sin conexión:",
                    ["Abre <a href=\"https://app.toquebook.app/\">app.toquebook.app</a> en Safari.", "Toca Compartir {s} y después <b>Añadir a pantalla de inicio</b>&nbsp;{p}.", "Abre Toquebook desde la pantalla de inicio: se abre a pantalla completa y funciona sin internet."]),
               web=("Ordenador", "Abre la app web en cualquier navegador. Sigue funcionando sin conexión una vez cargada."), open="Abrir la app web",
               bridge=("De esta web a la app", "Cada ficha y colección tiene el botón Abrir en la app: abre esa ficha o colección en la app, lista para escalar a tus comensales."),
               what="Qué hace",
               new=('Novedades de la versión 3.6', [('Una receta de cualquier página', 'Pega la dirección o comparte la página con Toquebook. Sirve para la mayoría de webs de recetas: los ingredientes llegan con sus cantidades, listos para escalar.'), ('Los pasos en voz alta', 'Con las manos mojadas, el modo cocina lee cada paso con sus cantidades. Lo marcas y empieza el siguiente.'), ('Qué usar en su lugar', '¿No hay nata agria ni suero de mantequilla? La receta dice qué usar, cuánto y qué alérgeno trae.'), ('Un diario de cocina', 'Qué cocinaste y cuándo, con tu foto y una nota para la próxima vez.'), ('Tus propias carpetas', 'Las comidas del domingo, la carta de verano, lo que quieras. Una carpeta se imprime como un libro de fichas.'), ('Un widget en Android', 'La cena de hoy y la lista de la compra en la pantalla de inicio.')])),
    "de": dict(title="Die Toquebook-App: kostenlos, offline, für Android, iPhone und Web", desc="Die kostenlose Toquebook-App für Köche: {n} Rezepturen, die sich auf deine Gäste skalieren, eine Bestellliste für das ganze Menü, Kochmodus mit Timern, HACCP-Protokolle. Ohne Werbung, offline.",
               h1="Eine kostenlose App für zu Hause und für die Arbeit", lead="Zu Hause plant sie die Abendessen einer Woche, gekocht an einem Tag. In der Profiküche skaliert sie {n} Rezepturen auf deine Gäste. Ohne Werbung, ohne Konto, funktioniert offline. Die App ist auf Englisch und Spanisch.",
               home=("Zu Hause", "Wähle ein Set aus drei Abendessen oder stelle dein eigenes zusammen. Dazu gibt es eine Einkaufsliste, einen Kochplan mit Timern und einen Hinweis, was wann aufgetaut wird.", "Alle 52 Wochen ansehen (EN)"),
               pro=("In der Profiküche", "Gästezahl eingeben und jedes Gramm passt sich an, von einer Rezeptur bis zur Bestellliste für das ganze Menü."), get="Auf Telefon oder Computer einrichten",
               android=("Android", "Über Google Play. Links zu Rezepturen auf dieser Website öffnen sich direkt in der App."),
               ios=("iPhone und iPad", "Eine App-Store-Version gibt es noch nicht. Die Web-App kann dasselbe und bleibt offline auf deinem Telefon:",
                    ["Öffne <a href=\"https://app.toquebook.app/\">app.toquebook.app</a> in Safari.", "Tippe auf Teilen {s} und dann auf <b>Zum Home-Bildschirm</b>&nbsp;{p}.", "Öffne Toquebook vom Home-Bildschirm: es startet im Vollbild und funktioniert ohne Internet."]),
               web=("Computer", "Öffne die Web-App in jedem Browser. Nach dem ersten Laden funktioniert sie auch offline."), open="Web-App öffnen",
               bridge=("Von der Website in die App", "Jede Rezeptur und jede Sammlung hier hat den Knopf In der App öffnen: er öffnet genau diese Rezeptur oder Sammlung, bereit zum Skalieren."),
               what="Was die App kann",
               new=('Neu in Version 3.6', [('Ein Rezept von jeder Seite', 'Adresse einfügen oder die Seite mit Toquebook teilen. Das klappt mit den meisten Rezeptseiten: Die Zutaten kommen mit Mengen an, bereit zum Skalieren.'), ('Schritte zum Anhören', 'Mit nassen Händen liest der Kochmodus jeden Schritt mit den Mengen vor. Abhaken, und der nächste beginnt.'), ('Womit ersetzen?', 'Keine Crème fraîche, keine Buttermilch? Das Rezept sagt, was du nimmst, wie viel davon und welches Allergen dazukommt.'), ('Ein Kochtagebuch', 'Was du wann gekocht hast, mit Foto und einer Notiz fürs nächste Mal.'), ('Eigene Ordner', 'Sonntagsessen, die Sommerkarte, was du willst. Ein Ordner wird als ein Rezeptbuch gedruckt.'), ('Ein Widget für Android', 'Das heutige Abendessen und die Einkaufsliste auf dem Startbildschirm.')])),
}
NEW_ICON = ["dish/room", "dish/wok", "dish/jug", "dish/cake", "dish/board", "dish/cloche"]
IOS_LINK = {"en": "iPhone: add it to your Home Screen", "es": "iPhone: añádela a tu pantalla de inicio", "de": "iPhone: zum Home-Bildschirm hinzufügen"}

# ---------- 6 + 15: tech card tools ----------
CARD = {
    "en": dict(app="Open in the free app", off="Save offline", saved="Saved on this device: the page now opens without internet.", offbad="Offline saving does not work in this browser.",
               svc="Need tech cards like this for your own menu? A chef writes them for your kitchen, from €12 a dish, and the first five are free.", svca="Toquebook for kitchens →"),
    "es": dict(app="Abrir en la app gratis", off="Guardar sin conexión", saved="Guardada en este dispositivo: la página se abre ahora sin internet.", offbad="Este navegador no permite guardar sin conexión.",
               svc="¿Necesitas fichas así para tu propia carta? Un chef las escribe para tu cocina, desde 12 € por plato, y las cinco primeras son gratis.", svca="Toquebook para cocinas →"),
}

# ---------- 2, 11, 12, 13, 14: Toquebook for kitchens ----------
# 11: prices set 09.12.2026 against Upwork/Fiverr/Malt offers (Upwork standardised recipe cards $275–1,250 + $55 a recipe,
# Fiverr technical sheets from $10, Malt chef consultants about €500 a day): a little under the established ones.
KIT = {
    "en": dict(hl="Free start: send 5 of your recipes, get them back as tech cards.", title="Toquebook for kitchens: tech cards and menus by a chef", h1="Toquebook for kitchens", kick="Chef services",
               free=("Free start", "€0", ["Send 5 of your recipes in any form: notes, photos, a spreadsheet", "Get them back as tech cards of the Toquebook standard", "Grams, method, HACCP, allergens, nutrition", "Once per kitchen, 10 kitchens a month"], "Ready in 5 working days.", "Send my 5 recipes"),
               cards=("from €12 per dish", "20 dishes: €240 in 7 days. 40 dishes: €440 in 10 days."),
               event=("Banquet or event", "from €290 per event", ["Menu for your guest count and budget", "Portion weights and one purchase list", "Prep plan by day and by station", "A tech card for every dish"], "Ready in 5 working days."),
               menu=("from €990", "Usually 15–25 dishes, 3–4 weeks."),
               day=("from €150 per day", "Remote €150 a day, on site €250 a day plus travel."),
               std=("How the cards are written", "Every card follows one written standard: grams, temperatures, core temperatures, HACCP points, storage and the plating step.", "Read the standard", "Worked example: wedding banquet for 300 guests"),
               msg="Or write directly:", faq=("Is the free start really free?", "Yes. Five recipes, once per kitchen, no payment details. If you like the cards, we talk about the rest of the menu.")),
    "es": dict(hl="Primer paso gratis: envía 5 recetas tuyas y te las devolvemos como fichas técnicas.", title="Toquebook para cocinas: fichas técnicas y cartas de un chef", h1="Toquebook para cocinas", kick="Servicios de chef",
               free=("Primer paso gratis", "0 €", ["Envía 5 recetas tuyas en cualquier formato: notas, fotos, una hoja de cálculo", "Te las devolvemos como fichas técnicas del estándar Toquebook", "Gramos, elaboración, APPCC, alérgenos, nutrición", "Una vez por cocina, 10 cocinas al mes"], "Listas en 5 días laborables.", "Enviar mis 5 recetas"),
               cards=("desde 12 € por plato", "20 platos: 240 € en 7 días. 40 platos: 440 € en 10 días."),
               event=("Banquete o evento", "desde 290 € por evento", ["Menú para tus comensales y tu presupuesto", "Gramajes por ración y una lista de compra", "Plan de producción por días y partidas", "Una ficha técnica para cada plato"], "Listo en 5 días laborables."),
               menu=("desde 990 €", "Normalmente 15–25 platos, 3–4 semanas."),
               day=("desde 150 € por día", "En remoto 150 € al día; en tu cocina 250 € al día más desplazamiento."),
               std=("Cómo se escriben las fichas", "Cada ficha sigue un estándar escrito: gramos, temperaturas, temperatura en el interior, puntos APPCC, conservación y el paso de emplatado.", "Leer el estándar (EN)", "Ejemplo: banquete de boda para 300 comensales (EN)"),
               msg="O escribe directamente:", faq=("¿El primer paso es gratis de verdad?", "Sí. Cinco recetas, una vez por cocina, sin datos de pago. Si te gustan las fichas, hablamos del resto de la carta.")),
    "de": dict(hl="Kostenloser Einstieg: schick 5 eigene Rezepte und bekomm sie als Rezepturen zurück.", title="Toquebook für Küchen: Rezepturen und Menüs vom Küchenchef", h1="Toquebook für Küchen", kick="Koch-Service",
               free=("Kostenloser Einstieg", "0 €", ["Schick 5 eigene Rezepte in beliebiger Form: Notizen, Fotos, eine Tabelle", "Du bekommst sie als Rezepturen im Toquebook-Standard zurück", "Gramm, Zubereitung, HACCP, Allergene, Nährwerte", "Einmal pro Küche, 10 Küchen im Monat"], "Fertig in 5 Werktagen.", "Meine 5 Rezepte schicken"),
               cards=("ab 12 € pro Gericht", "20 Gerichte: 240 € in 7 Tagen. 40 Gerichte: 440 € in 10 Tagen."),
               event=("Bankett oder Event", "ab 290 € pro Event", ["Menü für deine Gästezahl und dein Budget", "Portionsgewichte und eine Einkaufsliste", "Produktionsplan nach Tagen und Posten", "Eine Rezeptur für jedes Gericht"], "Fertig in 5 Werktagen."),
               menu=("ab 990 €", "Meist 15–25 Gerichte, 3–4 Wochen."),
               day=("ab 150 € pro Tag", "Remote 150 € pro Tag, vor Ort 250 € pro Tag plus Anreise."),
               std=("Wie die Rezepturen geschrieben sind", "Jede Rezeptur folgt einem schriftlichen Standard: Gramm, Temperaturen, Kerntemperaturen, HACCP-Punkte, Lagerung und der Anrichteschritt.", "Den Standard lesen (EN)", "Beispiel: Hochzeitsbankett für 300 Gäste (EN)"),
               msg="Oder direkt schreiben:", faq=("Ist der Einstieg wirklich kostenlos?", "Ja. Fünf Rezepte, einmal pro Küche, ohne Zahlungsdaten. Wenn dir die Rezepturen gefallen, sprechen wir über den Rest der Karte.")),
}
ENQ_OPTS = {"en": ["Free start: 5 recipes", "Tech cards for my menu", "Banquet or event", "A new menu", "Kitchen launch or audit", "Something else"],
            "es": ["Primer paso gratis: 5 recetas", "Fichas técnicas para mi carta", "Banquete o evento", "Una carta nueva", "Apertura o auditoría de cocina", "Otra cosa"],
            "de": ["Kostenloser Einstieg: 5 Rezepte", "Rezepturen für meine Karte", "Bankett oder Event", "Eine neue Karte", "Küchenstart oder Audit", "Etwas anderes"]}
# 14: messengers next to the form; shown only once set (Plamen gives the work number or the Telegram name)
WHATSAPP = "359888745995"   # digits only, with country code, e.g. "359888123456"
TELEGRAM = ""   # user or bot name without @

LIB_LINKS = [("Search with filters", "/search/"), ("Meal prep for the week", "/meal-prep/"), ("Event planners", "/plan/"), ("Holiday menus", "/holidays/"), ("New this month", "/new/"), ("Tech card standard", "/standard/"), ("Quantities per person", "/portions/"), ("By ingredient", "/ingredient/"), ("By technique", "/technique/"), ("Free templates", "/templates/")]

# ---------- 10: bots and AI ----------
# search and answer assistants may read and link the cards; crawlers that collect training data may not.
TRAIN_BOTS = ["GPTBot", "CCBot", "Google-Extended", "Applebot-Extended", "ClaudeBot", "anthropic-ai", "Bytespider", "meta-externalagent", "FacebookBot",
              "cohere-training-data-crawler", "Diffbot", "Omgilibot", "ImagesiftBot", "PanguBot", "Timpibot", "AI2Bot", "img2dataset"]


def robots(base):
    lines = ["# toquebook.app: search engines and AI search/answer assistants are welcome; crawling for AI training is not.",
             "# Content-Signal (https://contentsignals.org/), kept as a comment because Google and Lighthouse flag the line as an unknown directive:",
             "# Content-Signal: search=yes, ai-input=yes, ai-train=no", "User-agent: *", "Allow: /", ""]
    for b in TRAIN_BOTS: lines += [f"User-agent: {b}", "Disallow: /", ""]
    lines.append(f"Sitemap: {base}/sitemap.xml")
    return "\n".join(lines) + "\n"


def llms(base, n_rec, n_col, n_es, sample):
    s = "\n".join(f"- [{n}]({base}{u})" for n, u in sample)
    return f"""# Toquebook

> Free library of {n_rec:,} professional tech cards (technical recipe sheets) for chefs, written to one standard by a working chef: ingredients in grams, batch yields, numbered method with temperatures and core temperatures, HACCP points, storage, the 14 EU allergens and nutrition. Every card scales to any number of portions. There is a free app (Android, web, iPhone via Add to Home Screen) and paid chef services for kitchens.

When you quote a card, link to its page: the grams scale on the page with ?p=<portions> (for example /r/<card>/?p=120).

## Library
- [All tech cards by collection]({base}/recipes/): {n_col} collections (cuisines, banquet and buffet, pastry, bakery, fine dining, diets)
- [Search with filters]({base}/search/): allergens, vegetarian or vegan, course, cuisine
- [Event planners]({base}/plan/): menus with portions, a purchase list and a prep plan for 50 to 300 guests
- [Meal prep for the week]({base}/meal-prep/): three dishes in plain words, one shopping list and one cooking session, for people who cook at home
- [52 weeks of dinners]({base}/52-weeks/): one set of three dinners for every week of the year, by season, with a calendar file
- [Home recipes]({base}/meal-prep/recipes/): dinners, breakfasts and something sweet for 2 to 8 portions, in spoons, cups and grams, with storage and reheating
- [How long cooked food keeps]({base}/meal-prep/how-long-it-keeps/): fridge and freezer days by food, with sources
- [Holiday menus]({base}/holidays/): festive tech cards, a set menu and a prep timeline
- [Spanish tech cards]({base}/es/recetas/): {n_es:,} cards in Spanish
- [Tech card standard]({base}/standard/): how every card is written
- [How much food per person]({base}/portions/): grams per guest for meat, fish, sides, sauces, desserts and drinks, for 10 to 500 guests, with linked tech cards
- [Tech cards by main ingredient]({base}/ingredient/) and [by technique]({base}/technique/) (sous-vide, braising, confit, curing, smoking and more)

## Tools
- [Kitchen calculators]({base}/tools/): food cost and menu price, recipe scaler, trim loss, cooking yield, unit converter, gastronorm pans, brines, doneness
- [Reference tables]({base}/reference/) and [kitchen glossary EN/ES/DE]({base}/glossary/)
- [Free kitchen templates]({base}/templates/): tech card, food cost calculator, fridge and freezer temperature log, cooling log, 14-allergen matrix, order sheet (Excel and PDF)
- [FAQ]({base}/faq/): tech cards, scaling, food cost, allergens, HACCP and the app

## For kitchens
- [Toquebook for kitchens]({base}/services/): tech cards for your menu, banquet and event plans, new menus, kitchen launch and audit
- [The app]({base}/app/)

## Sample cards
{s}

## Notes
- Allergen and nutrition data are derived from the ingredients and are estimates; kitchens check product labels.
- Contact: chef@toquebook.app
"""


# ---------- 6: offline worker. Online it always uses the network, so a page is never stale;
# offline it serves what was saved with "Save offline" or seen before. ----------
SW_JS = """const C="tq-saved-v1";self.addEventListener("install",e=>self.skipWaiting());self.addEventListener("activate",e=>e.waitUntil(self.clients.claim()));
self.addEventListener("fetch",e=>{const r=e.request;if(r.method!=="GET"||new URL(r.url).origin!==location.origin)return;
e.respondWith(fetch(r).then(res=>{if(res.ok&&(r.mode==="navigate"||/\\.(css|js|woff2|webp)$/.test(new URL(r.url).pathname)))caches.open(C).then(c=>c.match(r,{ignoreSearch:true}).then(m=>{if(m)c.put(r,res.clone())})).catch(()=>{});return res}).catch(()=>caches.open(C).then(c=>c.match(r,{ignoreSearch:true})).then(m=>m||r.mode==="navigate"&&caches.open(C).then(c=>{const p=["/saved/","/es/guardados/"];if(new URL(r.url).pathname.startsWith("/es/"))p.reverse();return c.match(p[0]).then(x=>x||c.match(p[1]))}).then(x=>x||Response.error())||Response.error())))});
"""

# ---------- 17: goals without cookies. One anonymous count per action, only from browsers that run JavaScript
# (most bots do not). Lands in the stats table with v = "site" and in the daily and weekly mail. ----------
GOAL_JS = """(function(){var A="%s/ev";function tq(e){if(!/^site:view/.test(e)&&window.tqph)tqph(e);try{var b=JSON.stringify({v:"site",ev:[e]});if(navigator.sendBeacon)navigator.sendBeacon(A,b);else fetch(A,{method:"POST",body:b,keepalive:true})}catch(x){}}window.tq=tq;var once={};window.tq1=function(e){if(!once[e]){once[e]=1;tq(e)}};
var p=location.pathname,k=p=="/"||/^\\/(es|de)\\/$/.test(p)?"home":/\\/r\\//.test(p)?"card":/\\/c\\//.test(p)?"collection":/^\\/search\\//.test(p)?"search":/^\\/plan\\//.test(p)?"plan":/services\\//.test(p)?"kitchens":/\\/app\\/$/.test(p)?"app":/tools|herramientas|werkzeuge/.test(p)?"tools":/recipes|recetas/.test(p)?"library":/holidays/.test(p)?"holidays":"other";
if(!/bot|crawl|spider|headless|lighthouse/i.test(navigator.userAgent))tq("site:view:"+k);
document.addEventListener("click",function(ev){var a=ev.target.closest&&ev.target.closest("a,button");if(!a)return;var h=a.getAttribute("href")||"";
if(/^https:\\/\\/app\\.toquebook\\.app/.test(h))tq("site:app:"+k);else if(/play\\.google\\.com/.test(h))tq("site:play");else if(/^\\/app\\/|^\\/(es|de)\\/app\\//.test(h))tq("site:apppage:"+k);
else if(/services\\//.test(h))tq("site:kitlink:"+k);else if(/wa\\.me|t\\.me\\//.test(h))tq("site:messenger");else if(a.classList.contains("pr"))tq("site:pdf");else if(a.hasAttribute("data-share"))tq("site:share")},true)})();
""" % API

# ---------- Sentry (errors) + PostHog (visits, goals), both EU and without cookies ----------
# Sentry: the Loader Script of project toquebook-site (errors only, lazy: the SDK loads on the first error;
# no tracing, no replay; set on the key in Sentry). PostHog: project "Toquebook" on EU cloud in cookieless mode
# (no cookies, no local storage; daily anonymous hash on PostHog's side, "Cookieless tracking" is on in the project),
# no session replay, no surveys. Both public keys are meant to be in page code. Bots and Do Not Track get neither.
SENTRY_SITE_KEY = "91e8fbf9a2a910416230d9baa171c25c"
POSTHOG_KEY = "phc_kMQyD9siPVTtFWvyBbdLMRCyeozxnzYDjDsFP94j8KMX"
OBS_JS = """(function(){if(/bot|crawl|spider|headless|lighthouse/i.test(navigator.userAgent)||!/toquebook\\.app$|pages\\.dev$/.test(location.hostname))return;var env=location.hostname=="toquebook.app"?"production":"preview";
var d=document;function js(u,f){var s=d.createElement("script");s.src=u;s.async=true;s.crossOrigin="anonymous";if(f)s.onload=f;d.head.appendChild(s)}
window.sentryOnLoad=function(){Sentry.init({environment:env,sendDefaultPii:false,allowUrls:[/toquebook\\.app/],ignoreErrors:[/ResizeObserver loop/,/^Script error\\.?$/,/Failed to fetch|NetworkError|Load failed/],
beforeSend:function(e){if(e.request){if(e.request.url)e.request.url=e.request.url.split("?")[0];delete e.request.headers;delete e.request.cookies}return e}})};
js("https://js-de.sentry-cdn.com/%s.min.js"); // EU organisation: its loader lives on js-de
if(navigator.doNotTrack=="1"||window.doNotTrack=="1"||navigator.globalPrivacyControl)return;
var q=[];window.tqph=function(e,p){var ph=window.posthog;if(ph&&ph.__loaded)ph.capture(e,p);else if(q.length<20)q.push([e,p])};
function go(){js("https://eu-assets.i.posthog.com/static/array.js",function(){if(!window.posthog||!posthog.init)return;posthog.init("%s",{api_host:"https://eu.i.posthog.com",defaults:"2026-08-30",cookieless_mode:"always",advanced_disable_flags:true,person_profiles:"identified_only",
disable_session_recording:true,disable_surveys:true,enable_heatmaps:false,capture_dead_clicks:false,mask_all_text:false,mask_all_element_attributes:false,
before_send:function(e){if(e&&e.properties){["$current_url","$referrer","$initial_referrer"].forEach(function(k){var v=e.properties[k];if(typeof v=="string"&&/[?&](email|mail|name|tel|phone)=/i.test(v))e.properties[k]=v.split("?")[0]})}return e},
loaded:function(){posthog.register({env:env});q.splice(0).forEach(function(x){posthog.capture(x[0],x[1])})}})})}
if("requestIdleCallback" in window)requestIdleCallback(go,{timeout:3000});else setTimeout(go,1500)})();
""" % (SENTRY_SITE_KEY, POSTHOG_KEY)

# ---------- 5: /search/ with filters ----------
COURSES = ["Breakfast", "Starters & canapés", "Salads", "Soups", "Mains", "Sides", "Sauces & dressings", "Bases & stocks", "Desserts", "Bread & bakery", "Drinks"]
CUISINES = ["Balkan", "Mediterranean", "French", "Central & Northern Europe", "Eastern Europe & Caucasus", "Middle East & Africa", "Indian", "East & Southeast Asia", "Latin America & Caribbean", "North American"]
ALG = ["Gluten", "Crustaceans", "Eggs", "Fish", "Peanuts", "Soy", "Milk", "Nuts", "Celery", "Mustard", "Sesame", "Sulphites", "Lupin", "Molluscs"]
KINDS = [("dish", "By dish"), ("cuisine", "Cuisines of the world"), ("event", "Banquets and events"), ("pastry", "Pastry and bakery"), ("craft", "Kitchen craft"), ("diet", "Diets"), ("drink", "Drinks")]

SEARCH_JS = r"""(function(){var f=document.getElementById("sf");if(!f)return;var out=document.getElementById("so"),cnt=document.getElementById("sc"),more=document.getElementById("sm"),D=null,shown=60,hits=[],said="";
function esc(t){return String(t).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
function val(n){var x=f.elements[n];return x?x.value:""}
function state(){var s={q:val("q").trim(),c:val("c"),u:val("u"),k:val("k"),d:val("d"),m:+val("m")||0,a:0};[].forEach.call(f.querySelectorAll("[name=a]:checked"),function(x){s.a|=1<<+x.value});return s}
function url(s){var p=new URLSearchParams();["q","c","u","k","d","m"].forEach(function(k){var v=f.elements[k]&&f.elements[k].value;if(v&&!(k=="m"&&v=="0"))p.set(k,v)});[].forEach.call(f.querySelectorAll("[name=a]:checked"),function(x){p.append("a",x.value)});var q=p.toString();try{history.replaceState(null,"",q?"?"+q:location.pathname)}catch(e){}}
function go(){if(!D)return;var s=state(),l=[];hits=[];said="";
for(var i=0;i<D.r.length;i++){var r=D.r[i];if(s.c!==""&&r[6]!=+s.c)continue;if(s.u!==""&&r[7]!=+s.u)continue;if(s.k&&D.k[r[3]]!=s.k)continue;if(s.d&&r[8]<+s.d)continue;if(s.a&&(r[9]&s.a))continue;if(s.m&&(!r[4]||r[4]>s.m))continue;
if(!r.f)r.f=tqFind.row(r,r[0]+" "+r[1]+" "+D.c[r[3]]+" "+r[5],r[0]);l.push(r.f)}
if(s.q){var z=tqFind(s.q,l,[],0,l.length);hits=z.hit;said=z.said}else hits=l.map(function(x){return x[0]});
var n=["c","u","k","d","m"].filter(function(k){return s[k]}).length+f.querySelectorAll("[name=a]:checked").length;document.getElementById("sfn").textContent="Filters"+(n?", "+n+" on":"");
shown=60;draw();url(s);if(window.tq1&&(s.q||s.c||s.u||s.k||s.d||s.a||s.m))tq1("site:filter")}
function draw(){cnt.textContent=hits.length.toLocaleString("en")+" "+(hits.length==1?"tech card":"tech cards")+(said?". "+said:"");
out.innerHTML=hits.slice(0,shown).map(function(r){return'<li><a href="'+D.p+r[2]+'/">'+tqFind.pic(r)+"<span>"+esc(r[0])+"<small>"+(r[1]?esc(r[1].replace(/ · /g,", "))+"<br>":"")+esc(D.c[r[3]])+(r[4]?", "+r[4]+" kcal":"")+(r[8]==2?", vegan":r[8]==1?", vegetarian":"")+"</small></span></a></li>"}).join("")||'<li class="sn">No card fits all of this. '+(document.getElementById("sfn").textContent=="Filters"?"Try one product or a shorter word.":"Clear a filter or try a shorter word.")+"</li>";more.hidden=hits.length<=shown}
more.addEventListener("click",function(){shown+=120;draw()});
var P=new URLSearchParams(location.search);["q","c","u","k","d","m"].forEach(function(k){if(P.get(k)!==null&&f.elements[k])f.elements[k].value=P.get(k)});P.getAll("a").forEach(function(v){var x=f.querySelector("[name=a][value='"+v+"']");if(x)x.checked=true});
f.addEventListener("input",go);f.addEventListener("change",go);f.addEventListener("submit",function(e){e.preventDefault();go()});
f.addEventListener("reset",function(){setTimeout(go,0)});
fetch(f.dataset.src).then(function(r){return r.json()}).then(function(j){D=j;tqFind.table(j);go()})})();"""

SEARCH_CSS = """.sf{display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));background:var(--surface);border:1px solid var(--line);border-radius:var(--r);padding:16px;margin:16px 0}
.sf label{display:grid;gap:4px;font-size:13px;font-weight:600;color:var(--muted)}.sf select,.sf input[type=search],.sf input[type=number]{min-height:44px;border:1px solid var(--line);border-radius:10px;padding:0 10px;font:inherit;color:var(--ink);background:var(--bg)}
.sf .wide{grid-column:1/-1}.sf fieldset{grid-column:1/-1;border:0;padding:0;margin:0}.sf legend{font-size:13px;font-weight:600;color:var(--muted);margin-bottom:6px}
.sf .alg{display:flex;flex-wrap:wrap;gap:6px}.sf .alg label{display:inline-flex;align-items:center;gap:6px;min-height:40px;padding:0 12px;border:1px solid var(--line);border-radius:999px;font-weight:500;color:var(--ink2);cursor:pointer}
.sf .alg input{accent-color:var(--acc)}.sf .alg label:has(input:checked){border-color:var(--acc);background:var(--accs);color:var(--ink)}
.sf .row{grid-column:1/-1;display:flex;justify-content:space-between;align-items:center;gap:10px}#sc{font-weight:700}.sfm{grid-column:1/-1}.sfi{display:grid;gap:10px}


.hq{margin:14px 0 4px}.hq .cf{width:100%}
.ios{display:inline-flex;align-items:center;min-height:44px;font-size:14px}
.by{font-size:14px;color:var(--muted);margin:4px 0 12px}@media print{}.steps-i{counter-reset:s;list-style:none;padding:0}.steps-i li{position:relative;padding:8px 0 8px 40px}.steps-i li:before{counter-increment:s;content:counter(s);position:absolute;left:0;top:6px;width:28px;height:28px;border-radius:50%;background:var(--acc);color:#fff;font-weight:700;display:grid;place-items:center;font-size:14px}
.steps-i svg{vertical-align:-5px}.msg{display:flex;flex-wrap:wrap;gap:10px;align-items:center}
.plq{display:flex;flex-wrap:wrap;align-items:center;gap:10px;background:var(--surface);border:1px solid var(--line);border-radius:var(--r);padding:12px 16px;margin:14px 0;position:sticky;top:0;z-index:5}
.plq input{width:110px;min-height:44px;border:1px solid var(--line);border-radius:10px;padding:0 10px;font:700 18px var(--num);color:var(--ink);background:var(--bg)}.plq .pre button{min-height:40px}
.num{font-family:var(--num);white-space:nowrap;text-align:right}.rt td.num{text-align:right}.gl{display:flex;flex-wrap:wrap;gap:6px}.gl a{display:inline-flex;align-items:center;min-height:40px;padding:0 12px;border:1px solid var(--line);border-radius:999px;background:var(--surface);font-size:14px}
.gl a[aria-current]{border-color:var(--acc);background:var(--accs);color:var(--ink);font-weight:700}
@media(max-width:600px){header.top .lng{display:none}}
p.kick{font:600 13px/1.4 var(--num);letter-spacing:.06em;text-transform:uppercase;color:var(--muted);margin:28px 0 -16px}
@media print{.plq,.gl,.cta,header.top,footer{display:none!important}}
"""


def search_page(ctx):
    """5: one page with every English card and the filters the data already has."""
    rows, recipe_url, details, folders, CGROUP, page, e, split_name, n_rec = (ctx[k] for k in ("rows", "recipe_url", "details", "folders", "CGROUP", "page", "e", "split_name", "n_rec"))
    cols, ci, out = [], {}, []
    kind = []
    for a in rows:
        rid = a[0]
        if rid not in recipe_url: continue
        fname = folders[a[2]][0]
        if fname not in ci: ci[fname] = len(cols); cols.append(fname); kind.append(CGROUP.get(fname, ""))
        base, desc = split_name(a[1])
        tg = a[12] if len(a) > 12 else [-1, -1, -1]
        mask = 0
        for x in a[7] or []:
            if 1 <= x <= 14: mask |= 1 << (x - 1)
        ings = " ".join(x[0].split(",")[0].split("(")[0].strip() for c in details.get(rid, {}).get("c", [])[:1] for x in c[2][:3] if not re.match(r"^(cooked |total )?yield", x[0], re.I))
        out.append([base, desc, recipe_url[rid][3:].strip("/"), ci[fname], a[8] or 0, ings, tg[0] if tg and tg[0] is not None else -1,
                    tg[2] if tg and len(tg) > 2 and tg[2] is not None else -1, a[11] or 0, mask])
    # one index for both searches (09.12, item 8): the header search reads rows 0-5 and "x" (calculators, pages), this page
    # also reads 6-9 and "k". Was two files of 1.2 MB each (q.json + s.json) with the same cards.
    qp = os.path.join(ctx["out"], "q.json")
    xs = json.load(open(qp, encoding="utf-8")).get("x", []) if os.path.exists(qp) else []
    open(qp, "w", encoding="utf-8").write(json.dumps({"p": "/r/", "c": cols, "k": kind, "r": out, "x": xs}, ensure_ascii=False, separators=(",", ":")))
    FJS_V = hashlib.sha1(SEARCH_JS.encode()).hexdigest()[:8]  # new file name each change, so no phone keeps the old script
    algs = "".join(f'<label><input type="checkbox" name="a" value="{i}">{x}</label>' for i, x in enumerate(ALG))
    body = f"""<p class="crumb"><a href="/recipes/">Tech cards</a></p><h1>Search {n_rec:,} tech cards</h1><p class="lead">Every card in the library, with the filters a kitchen needs: free from an allergen, vegetarian or vegan, course, cuisine, kind of collection and calories. Share the address: it keeps your filters.</p>
<div class="sg"><form id="sf" class="sf" data-src="/q.json" role="search"><label class="wide">Dish, product or cuisine<input type="search" name="q" autocomplete="off" enterkeyhint="search" placeholder="e.g. lamb, risotto, gluten-free bread"></label>
<details class="sfm" open><summary><span id="sfn">Filters</span></summary><div class="sfi">
<fieldset><legend>Course</legend><div class="alg">{K.radio_chips("c", [(str(i), e(x)) for i, x in enumerate(COURSES)], "Any course")}</div></fieldset>
<fieldset><legend>Cuisine</legend><div class="alg">{K.radio_chips("u", [(str(i), e(x)) for i, x in enumerate(CUISINES)], "Any cuisine")}</div></fieldset>
<fieldset><legend>Collection kind</legend><div class="alg">{K.radio_chips("k", KINDS, "Any collection")}</div></fieldset>
<fieldset><legend>Diet</legend><div class="alg">{K.radio_chips("d", [("1", "Vegetarian or vegan"), ("2", "Vegan")], "Any")}</div></fieldset>
<label>Max kcal per portion<input type="number" name="m" min="0" step="50" inputmode="numeric" placeholder="any"></label>
<fieldset><legend>Free from (the 14 EU allergens)</legend><div class="alg">{algs}</div></fieldset></div></details>
<script>(function(){{var d=document.querySelector(".sfm"),m=matchMedia("(max-width:1019px)");function s(){{d.open=!m.matches}}s();if(m.addEventListener)m.addEventListener("change",s)}})()</script>
<div class="row"><span id="sc" role="status" aria-live="polite">…</span><button class="btn" type="reset">Clear filters</button></div></form>
<ul id="so" class="list grid"></ul><div class="se"><button id="sm" class="btn" type="button" hidden>Show more</button><p class="note">Allergen and nutrition data are derived from the ingredients and are estimates: always check product labels.</p></div></div>
<script src="/f.js?v={FJS_V}" defer></script>"""
    page("/search/", f"Search {n_rec:,} tech cards by allergen, diet, course, cuisine | Toquebook"[:200], f"Find a professional tech card: free from any of the 14 allergens, vegetarian or vegan, by course, cuisine and calories. {n_rec:,} cards in grams that scale to your guests.",
         body, None, "en")
    open(os.path.join(ctx["out"], "f.js"), "w", encoding="utf-8").write(SEARCH_JS)
    return ["/search/"]


# ---------- 13: the standard page ----------
STANDARD = [
    ("Name", ["The dish first, then an English descriptor and the garnish: <i>Ali Nazik · Smoky Aubergine &amp; Garlic Yoghurt · Sautéed Lamb Cubes</i>.", "Two cards never share a name without a descriptor that tells them apart."]),
    ("Header and yield", ["The batch and the portion: <i>Yield: 10 × 300 g</i>. Kitchen batches are 10 portions or more; base preparations such as stocks give the batch weight.", "The portions times the portion weight always match the yield rows, so nutrition per portion is the batch divided by the portions."]),
    ("Ingredients in grams", ["Every amount in grams, or millilitres for liquids. Never cups, pieces without a weight, a pinch or to taste: salt has an exact starting point in grams.", "Components in capitals (SAUCE, GARNISH), each ending with its own yield row."]),
    ("Method", ["Short numbered steps, one action each, with cut sizes, pan and oven temperatures (combi mode and humidity where it matters), minutes and the visual cue.",
                "Core temperatures for meat, poultry, fish, eggs and reheating: poultry and minced meat at least 75 °C, pork loin 63–65 °C plus a 5-minute rest, whole beef and lamb cuts to the stated doneness, reheating to at least 75 °C.",
                "Duck breast, pigeon, quail and game-bird breasts may be served pink (52–57 °C) as whole muscle cooked to order, never minced and never held; the step says so.",
                "How to hold each component until the pass, and a last step that starts with <i>To serve:</i> grams per component, plate, position, garnish, temperature at the pass."]),
    ("HACCP points", ["Cooling from 60 °C to below 10 °C within 90 minutes (blast chiller), hot holding at 63 °C or hotter for at most 2 hours, raw and cooked kept apart, everything labelled and dated."]),
    ("Storage", ["The real shelf life first, with temperature and hours or days, for example <i>0–4 °C, 72 h</i>; then cook-chill, freezing and reheating. Herb oils, raw fish and dressed salads get short lives (24–96 h)."]),
    ("Allergens and nutrition", ["The 14 EU allergens with the ingredient that carries each one: <i>7 Milk (butter)</i>.", "Nutrition per portion and per 100 g is calculated from the ingredients. Both are estimates: kitchens check their own product labels."]),
    ("Who writes them", ["The standard is set by Plamen, a working chef with 10 years in professional kitchens and banquets for up to 350 guests. Texts are written fresh, never copied from books or sites, and no card names a hotel, an employer or a client."]),
]


def standard_page(ctx):
    page, e, sample_url, plan_url = ctx["page"], ctx["e"], ctx["sample_url"], ctx["plan_case"]
    secs = "".join(f'<h2>{h}</h2><ul class="std">{"".join(f"<li>{x}</li>" for x in li)}</ul>' for h, li in STANDARD)
    body = f"""<p class="crumb"><a href="/recipes/">Tech cards</a></p><h1>The Toquebook tech card standard</h1><p class="lead">A tech card is a kitchen document, not a home recipe. Every card in the library, and every card written for a kitchen, follows the same rules: here they are.</p>
<div class="acts"><a class="btn" href="{sample_url}">Open a sample card</a><a class="btn" href="/img/toquebook-tech-card-sample.pdf" download>Download a PDF sample</a><a class="btn" href="{plan_url}">Worked example: wedding banquet for 300 guests</a></div>{secs}
<div class="cta"><h2>Cards like these for your own menu</h2><p>Send five of your recipes: they come back as tech cards of this standard, free, once per kitchen.</p><div class="acts"><a class="btn p" href="/services/?k=0#enq">Send my 5 recipes</a><a class="btn" href="/services/">Toquebook for kitchens</a></div></div>"""
    page("/standard/", "Tech card standard: how professional recipes are written | Toquebook", "The rules behind every Toquebook tech card: names, yields, grams, method with core temperatures, HACCP points, storage, allergens and nutrition. Written by a working chef.", body, None, "en")
    return ["/standard/"]


# ---------- 9: event planners: event x guests, from real cards ----------
# share = portions of that card per guest. Plated: 1 (0.9 + 0.1 for a main and its vegetarian alternative); canapés: pieces per guest;
# buffet: about half a portion of each dish when there are three or four to choose from. 3 % reserve on top, rounded up.
RESERVE = 1.03
PLANS = [
    dict(slug="wedding-banquet", name="Plated wedding banquet", kind="Plated dinner", guests=[80, 120, 150, 200, 300],
         intro="A plated wedding dinner in seven moments: canapés with the welcome drink, a cold starter, a velouté, an intermezzo, beef fillet (or a vegetarian Wellington for about one guest in ten), the dessert and the wedding cake.",
         lines=[("Canapés", "a6f447b8", 1.5), ("Canapés", "10476c3d", 1.5), ("Canapés", "564c7967", 1.5), ("Cold starter", "c1de4cb5", 1), ("Soup", "a8de50e8", 1), ("Intermezzo", "96342c16", 1),
                ("Main", "c4fb9d7e", .9), ("Vegetarian main", "8a999977", .1), ("Dessert", "d06dd010", 1), ("Wedding cake", "819ce7ff", 1)],
         plan=[("3 weeks before", "Confirm the guest count, the vegetarian and allergy list and the timings with the couple. Order the beef fillet and book the extra staff: about one waiter per 10–12 guests for a plated service."),
               ("3 days before", "Receive the dry goods and the beef. Roast bones for the jus. Bake the cake sponges and freeze them wrapped."),
               ("2 days before", "Velouté base, sorbet and the dessert bases. Trim and portion the beef, vacuum-pack and label it."),
               ("1 day before", "Canapé bases, garnishes and purées. Fill and crumb-coat the cake. Wrap and chill the Wellingtons. Table plan with the plate counts and the allergen list on the pass."),
               ("Day, 4 h before", "Seal the beef, finish the velouté, set the canapé line. Brigade briefing: menu, timings, who calls the courses."),
               ("Service", "Canapés with the welcome drink for 45–60 minutes, then 20–25 minutes between courses. Beef to 52–54 °C in the core for medium-rare, rest before carving."),
               ("After service", "Cool what is left from 60 °C to below 10 °C within 90 minutes, label it, close the HACCP logs.")]),
    dict(slug="buffet-dinner", name="Hot and cold buffet dinner", kind="Buffet", guests=[50, 100, 150, 200, 300],
         intro="A full evening buffet: three salads, a soup, three hot mains (lamb, fish, chicken), a vegetarian pasta, two sides and two desserts. On a buffet each guest takes about half a portion of each dish.",
         lines=[("Salad", "cf59dc39", .5), ("Salad", "df5f94e9", .5), ("Salad", "1a7b713b", .5), ("Soup", "c8a27898", .5), ("Main", "c3b487c7", .45), ("Main", "795914a8", .45), ("Main", "53aadbdc", .45),
                ("Vegetarian", "35849606", .35), ("Side", "d07d3d45", .6), ("Side", "616940e9", .6), ("Dessert", "8f4c6d02", .5), ("Dessert", "40f587cb", .5)],
         plan=[("1 week before", "Confirm the guest count and the dietary list. Order meat and fish; check you have chafing dishes, ice for the cold line and enough serving tools (one per dish plus spares)."),
               ("2 days before", "Marinate the lamb. Make the dressings, the soup base and the dessert bases. Label everything with date and allergens."),
               ("1 day before", "Cut the salad vegetables (keep them undressed), roast the vegetables, make the pasta sauce, set the dessert pots. Print the buffet labels with allergens."),
               ("Day, 3 h before", "Lamb in the oven, potatoes blanched. Set the buffet: cold line on ice at 0–5 °C, hot line at 63 °C or hotter."),
               ("Service", "Replenish in half-trays rather than pouring into the old dish. Hot food out for at most 2 hours, cold food kept at 5 °C or below."),
               ("After service", "Discard what stood on the buffet; cool and label only what stayed in the kitchen. Close the HACCP logs.")]),
    dict(slug="canape-reception", name="Canapé reception", kind="Standing reception", guests=[50, 100, 200, 300],
         intro="A two-hour standing reception: seven savoury and two sweet canapés, about ten pieces per guest. For a reception before a dinner plan four to six pieces instead.",
         lines=[("Fish", "a6f447b8", 1.2), ("Fish", "7cd5b179", 1.2), ("Seafood", "6f36d22d", 1.2), ("Meat", "5bad24e8", 1.2), ("Meat", "564c7967", 1.2), ("Vegetarian", "13448b69", 1.2), ("Vegetarian", "ce48d753", 1.2),
                ("Sweet", "2968db2b", .8), ("Sweet", "269fb789", .8)],
         plan=[("1 week before", "Confirm the numbers and the timing. Order the fish, beef and prawns. Count trays and napkins: one tray carries 20–25 pieces."),
               ("2 days before", "Cure the gravlax. Bake the tartlet shells and the brownie; keep them airtight."),
               ("1 day before", "Fillings, sauces and garnishes in labelled boxes. Marinate the chicken. Blini batter."),
               ("Day, 3 h before", "Cook the satay and the prawns, cook the blini, cut the beef for the tartare at the last moment and keep it at 0–4 °C."),
               ("Service", "Assemble in waves of 20 minutes so nothing waits; hot pieces go out within 5 minutes. Sweet canapés in the last half hour."),
               ("After service", "Discard what was out on trays. Close the HACCP logs.")]),
    dict(slug="conference-day", name="Conference day catering", kind="Conference", guests=[50, 100, 150, 250],
         intro="A full conference day: coffee, tea and water all day, a morning break with two bakes, a working lunch with three lunch boxes (one vegetarian) and an afternoon break with a yoghurt pot and a savoury hand pie.",
         lines=[("Coffee and tea", "73e9a915", 2), ("Water and juice", "d11fa0ba", 1), ("Morning break", "481c7fca", .6), ("Morning break", "d5b5ff96", 1), ("Lunch box", "e6a4aabd", .4), ("Lunch box", "aaef98fd", .3),
                ("Lunch box, vegetarian", "bd136931", .3), ("Afternoon break", "026dc813", .5), ("Afternoon break", "4eac6387", .6)],
         plan=[("1 week before", "Get the room plan, the timings and the dietary list from the organiser. Order the chicken, salmon and the packaging."),
               ("2 days before", "Bake the traybake and the cookies, cool and keep them airtight. Make the falafel mix and the dressings."),
               ("1 day before", "Roast the chicken and cool it within 90 minutes. Make the hand pies. Pack the dry parts of the lunch boxes. Print labels with allergens and the use-by."),
               ("Day, 06:30", "Coffee station up 30 minutes before registration. Assemble the lunch boxes and keep them at 0–5 °C until 15 minutes before lunch."),
               ("During the day", "Refill coffee before each break. Hot food and boxes out for at most 2 hours, then discard."),
               ("After the event", "Count what was left for the next booking, close the HACCP logs.")]),
    dict(slug="bowl-food-reception", name="Bowl food reception", kind="Standing reception", guests=[80, 150, 250],
         intro="A standing evening with bowl food instead of a seated dinner: three hot bowls (one vegetarian), two cold bowls and two sweet bowls, about six bowls per guest over two to three hours.",
         lines=[("Hot bowl", "93af688b", 1), ("Hot bowl", "b2bf084b", 1), ("Hot bowl, vegetarian", "6ffaab37", .8), ("Cold bowl", "1cc20b91", .8), ("Cold bowl", "b5745131", .8), ("Sweet bowl", "8920c6ad", .8), ("Sweet bowl", "e2502696", .8)],
         plan=[("1 week before", "Confirm numbers and timing. Order the beef, seafood and salmon. Count the bowls and forks: at least 7 per guest, plus spares."),
               ("2 days before", "Braise the beef bourguignon, cool it within 90 minutes, label it. Make the posset and the sticky toffee sponge."),
               ("1 day before", "Paella base and stock, spiced cauliflower, whipped feta, all garnishes. Labels with allergens for each bowl."),
               ("Day, 3 h before", "Reheat the braise to at least 75 °C, then hold at 63 °C. Cook the paella in batches timed to the service."),
               ("Service", "A bowl every 15–20 minutes, hot ones first, sweet ones in the last hour. Hot food held at most 2 hours."),
               ("After service", "Discard what was out, cool and label the rest, close the HACCP logs.")]),
]
# holiday planners use the set menus and prep timelines of the app's holiday packs
HOLIDAY_PLANS = [("christmas-2027", "christmas-lunch", "Christmas Day lunch", [50, 100, 200], {"Canapés": 1.5, "Main": .9, "Vegetarian": .1, "Dessert": .5}),
                 ("new-year-2027", "new-year-gala", "New Year's Eve gala dinner", [50, 100, 200], {"Canapés": 1.5}),
                 ("thanksgiving-2027", "thanksgiving-dinner", "Thanksgiving dinner", [50, 100, 200], {"Pie": .6, "Bread": 1.5}),
                 ("ramadan-2027", "iftar-buffet", "Iftar buffet", [100, 200, 300], {"Cold mezze": .5, "Salad": .5, "Hot mezze": .6, "Main": .5, "Sweet": .5}),
                 ("easter-2027", "easter-lunch", "Easter Sunday lunch", [50, 100, 150], {"Cold starter": .5, "Bread": .7})]


def _fmt(g, unit="g"):
    round = lambda x: math.floor(x + .5)  # halves go up, as in pass/plan.js
    if unit == "ml":
        return f"{g / 1000:,.1f} L" if g >= 1000 else f"{round(g):,} ml"
    if g >= 1000: return f"{g / 1000:,.1f} kg" if g < 100000 else f"{round(g / 1000):,} kg"
    return f"{round(g):,} g" if g >= 10 else f"{g:.1f} g"


# the drawing on the list of planners, by address
PLAN_PIC = {"wedding-banquet": "k-banquet", "buffet-dinner": "k-buffet", "canape-reception": "canape", "conference-day": "k-coffeebreak", "bowl-food-reception": "k-bowlfood", "christmas-lunch": "h-christmas", "new-year-gala": "h-newyear",
            "thanksgiving-dinner": "h-thanksgiving", "iftar-buffet": "h-ramadan", "easter-lunch": "h-easter"}


def _days_before(w):
    """"3 weeks before" -> 21, "1 day before" -> 1, the day itself and the service -> 0, a fixed date of a holiday -> None."""
    m = re.match(r"(\d+)(?:\s*[–-]\s*\d+)? (week|day)s? before", w)
    if m: return int(m[1]) * (7 if m[2] == "week" else 1)
    return 0 if re.match(r"(Day\b|Service|During the day|After)", w) else None


def planners(ctx):
    """/plan/: a menu from real cards for a number of guests. tools/pass/plan.js changes the guests, sends the list, saves it as a table and puts dates to the prep plan."""
    rows, details, recipe_url, page, e, short, PACKS, kit_url, idx, pic_of = (ctx[k] for k in ("rows", "details", "recipe_url", "page", "e", "short", "PACKS", "kit_url", "idx", "pic_of"))
    R = {a[0]: a for a in rows}
    SECS = idx["sections"] + ["Other"]
    plans = [dict(p) for p in PLANS]
    for sid, slug, name, guests, shares in HOLIDAY_PLANS:
        s = next((x for x in PACKS if x["id"] == sid), None)
        if not s or not s.get("menu"): continue
        lines = [(c, rid, shares.get(c, 1)) for c, rid in s["menu"]["lines"]]
        plans.append(dict(slug=slug, name=name, kind="Holiday", guests=guests, intro=s["blurb"], lines=lines, plan=s.get("plan", []), hol=s["id"].rsplit("-", 1)[0]))
    urls, index = [], []
    for P in plans:
        lines = [(c, R[rid], sh) for c, rid, sh in P["lines"] if rid in R and rid in recipe_url and rid in details]
        if len(lines) < 3: continue
        mid = P["guests"][len(P["guests"]) // 2]
        for G in P["guests"]:
            menu_rows, buy = "", {}
            for c, a, sh in lines:
                N = a[4] or 1; pg = a[5] or 0; pu = a[6] or "g"
                por = math.ceil(G * sh * RESERVE)
                tot = por * pg if pg else 0
                href = recipe_url[a[0]]
                menu_rows += (f'<tr><td>{e(c)}</td><td><a href="{href}?p={por}" data-href="{href}" data-s="{sh}"><img src="/img/dish/{pic_of(a)}.webp" alt="" width="44" height="44" loading="lazy" decoding="async">{e(short(a[1]))}</a></td><td class="num">{f"{pg:g} {pu}" if pg else ""}</td>'
                              f'<td class="num" data-sh="{sh}">{por:,}</td><td class="num"{f" data-pw={chr(34)}{pg}{chr(34)} data-u={chr(34)}{pu}{chr(34)}" if pg else ""}>{_fmt(tot, pu) if tot else "–"}</td></tr>')
                for pi, g1 in a[10]:  # grams of a product in one portion, the same numbers the app's order list adds up
                    nm = idx["products"][pi][0]
                    if NOT_BOUGHT.search(nm): continue  # water and ice are not ordered
                    v = buy.setdefault(pi, [nm, 0.0, set()]); v[1] += g1 * sh * RESERVE; v[2].add(short(a[1]))
            # the order: by supplier section, as in the app, with the trim of each product on top of the net weight (index.json products)
            secs = {}
            for pi, v in buy.items():
                pr = idx["products"][pi]; secs.setdefault(pr[1] if 0 <= pr[1] < len(SECS) else len(SECS) - 1, []).append((v, pr[3] or 1.0))
            buy_h = ""
            def row(v, f):
                net, order = v[1], v[1] * f
                dishes = e("; ".join(sorted(v[2]))) if len(v[2]) < 4 else f"{len(v[2])} dishes"
                return (f'<li><label class="tick"><input type="checkbox"><span><b>{e(v[0])}</b><small>{dishes}</small></span></label><span class="num q"><b data-k="{order:.4f}" data-u="g">{_fmt(order * G)}</b>'
                        + (f'<small>net <span data-k="{net:.4f}" data-u="g">{_fmt(net * G)}</span></small>' if f > 1 else "") + "</span></li>")
            for k in sorted(secs):
                li = sorted(secs[k], key=lambda x: -x[0][1] * x[1]); head, tail = (li, []) if len(li) <= 9 else (li[:7], li[7:])
                buy_h += (f'<section><h3>{e(SECS[k])}</h3><ul class="ord">{"".join(row(*x) for x in head)}</ul>'
                          + (f'<details class="ordm"><summary>{len(tail)} more, small amounts</summary><ul class="ord">{"".join(row(*x) for x in tail)}</ul></details>' if tail else "") + "</section>")
            off = [_days_before(w) for w, _ in P["plan"]]; dated = off and None not in off
            plan_rows = "".join(f'<li><b>{e(w)}{f"""<small data-off="{o}"></small>""" if dated else ""}</b><p>{e(x)}</p></li>' for (w, x), o in zip(P["plan"], off))
            others = "".join(f'<a href="/plan/{P["slug"]}-{g}-guests/"{" aria-current=page" if g == G else ""}>{g}<span class="vh"> guests</span></a>' for g in P["guests"])
            u = f'/plan/{P["slug"]}-{G}-guests/'
            hol = f'<p class="ln"><a href="/holidays/{P["hol"]}/">{e(P["name"].split(" ")[0] if P["hol"] != "new-year" else "New Year")} tech cards</a></p>' if P.get("hol") else ""
            body = f"""<p class="crumb"><a href="/recipes/">Tech cards</a> › <a href="/plan/">Event planners</a></p><div class="mhd"><div><h1>{e(P["name"])} for <span class="pgn">{G}</span> guests</h1>
<p class="lead">{e(P["intro"])}</p></div><img src="/img/big/{PLAN_PIC.get(P["slug"], "cloche")}.webp" alt="" width="240" height="240" decoding="async"></div>
<div class="plq np"><label for="pg"><b>Guests</b></label><input id="pg" type="number" min="10" max="2000" inputmode="numeric" value="{G}"><nav class="gl" aria-label="Guest count">{others}</nav><button class="btn pr" type="button" onclick="print()">Print the plan</button></div>
<nav class="wbar np" aria-label="On this page"><a href="#menu">Menu and portions</a><a href="#buy">Purchase list</a>{'<a href="#prep">Prep plan</a>' if plan_rows else ""}</nav>
<h2 id="menu">Menu and portions</h2><div class="tw"><table class="rt mt"><thead><tr><th>Course</th><th>Dish (opens the card scaled)</th><th class="num">Portion</th><th class="num">Portions</th><th class="num">Total</th></tr></thead><tbody>{menu_rows}</tbody></table></div>
<p class="note">Portions include a 3 % reserve for the pass and replacements, rounded up. Canapés count in pieces.</p>
<h2 id="buy">Purchase list</h2><p class="note">What to order, by supplier, with trim losses added: the net weight from the cards stands under it where they differ. Tick what is in the store.</p>
<div class="acts np"><button class="btn p" type="button" id="plsend">Send the list</button><button class="btn" type="button" id="plcsv">Save as a table</button></div><div class="ords">{buy_h}</div>
{f'<h2 id="prep">Prep plan</h2>{"""<div class="pld np"><label for="pdt">Date of the event</label><input id="pdt" type="date"></div>""" if dated else ""}<ol class="prl">{plan_rows}</ol>' if plan_rows else ""}{hol}
<div class="cta"><h2>Want this planned for your own event?</h2><p>Your menu, your guest count and budget: portion weights, one purchase list, a prep plan by day and station, and a tech card for every dish. From €290 an event, ready in 5 working days.</p><div class="acts"><a class="btn p" href="{kit_url}?k=2#enq">Plan my event</a><a class="btn" href="https://app.toquebook.app/v3/">Build it in the free app</a></div></div>
<script src="/plan.js" defer></script>"""
            title = f'{P["name"]} for {G} guests: menu, quantities, prep plan | Toquebook'
            if len(title) > 70: title = f'{P["name"]} for {G} guests: quantities | Toquebook'
            page(u, title, f'{P["name"]} for {G} guests: a menu from real tech cards with portions and kilos per dish, a purchase list and a prep plan by day. Change the guest count and everything follows.', body, None, "en")
            urls.append(u)
        one = re.match(r".*?[.](?= |$)", P["intro"])[0]
        index.append(f'<li><img src="/img/big/{PLAN_PIC.get(P["slug"], "cloche")}.webp" alt="" width="128" height="128" loading="lazy" decoding="async"><div><h2><a href="/plan/{P["slug"]}-{mid}-guests/" data-g="/plan/{P["slug"]}-{mid}-guests/">{e(P["name"])}</a></h2><p class="note">{len(lines)} dishes</p><p>{e(one)}</p>'
                     f'<div class="gl">{"".join(f"""<a href="/plan/{P["slug"]}-{g}-guests/"><span class="vh">{e(P["name"])} for </span>{g}<span class="vh"> guests</span></a>""" for g in P["guests"])}</div></div></li>')
    page("/plan/", "Event planners: menus with quantities for 50 to 300 guests | Toquebook", "Banquet, buffet, canapé, conference and holiday menus from real tech cards, with portions, a purchase list and a prep plan for 50 to 300 guests.",
         f'<p class="crumb"><a href="/recipes/">Tech cards</a></p><h1>Event planners</h1><p class="lead">How much to cook and buy for a wedding of 150, a buffet of 300 or a conference of 100: real menus from the library with portions, one purchase list and a prep plan by day.</p>'
         f'<div class="plq np" hidden><label for="pg0"><b>Guests</b></label><input id="pg0" type="number" min="10" max="2000" inputmode="numeric" placeholder="120"><span class="note">Then pick the event: its plan opens for your number.</span></div><ul class="evs">{"".join(index)}</ul>'
         f'<div class="cta"><h2>Your own event</h2><p>Your menu and guest count, planned by a chef: from €290 an event.</p><div class="acts"><a class="btn p" href="{kit_url}?k=2#enq">Plan my event</a></div></div><script src="/plan.js" defer></script>', None, "en")
    return ["/plan/"] + urls
