"""Ready sets for a week at home on the website: /meal-prep/ and one page per set, in English and Spanish.
The text comes from tools/site-data/sets.json (tools/sets/*.txt -> the app's sets.json -> tools/export_site_data.mjs),
so the site, the app and the shopping list always say the same."""
import json, os

import site_home as HR
import site_keep as SK

APP = "https://app.toquebook.app/"
PATH = {"en": "/meal-prep/", "es": "/es/meal-prep/"}
WEEK_ON_PLAY = False  # the Android app on Google Play has the ready sets: turn on with the release that brings them (3.3 has none)
SOON = {"en": ("Open the free web app", "It runs in the browser on Android, iPhone and computers. The Android app on Google Play gets the weekly plans with its next update."),
        "es": ("Abrir la app web gratis", "Funciona en el navegador, en Android, iPhone y ordenador. La app de Android en Google Play tendrá los menús semanales en su próxima actualización.")}
SEC = {"en": ["Meat and poultry", "Fish and seafood", "Dairy and eggs", "Vegetables and fruit", "Fresh herbs", "Dry store, cans and pasta", "Oils, spices and sauces", "Stocks"],
       "es": ["Carnes y aves", "Pescados y mariscos", "Lácteos y huevos", "Verduras y frutas", "Hierbas frescas", "Despensa, latas y pasta", "Aceites, especias y salsas", "Caldos"]}
DAY = {"en": ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], "es": ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes"]}
AL_ES = ["Gluten", "Crustáceos", "Huevos", "Pescado", "Cacahuetes", "Soja", "Leche", "Frutos secos", "Apio", "Mostaza", "Sésamo", "Sulfitos", "Altramuces", "Moluscos"]
T = {
    "en": dict(h1="Meal prep for the week: {n} sets of three dinners", lead="Cook three dishes in one go and dinner is ready for five evenings, with one lunch on top. Every set has a shopping list, a cooking plan by the minute and three recipes in plain words.",
               ogt="Meal prep for the week", ogs="{n} sets of three dinners with a shopping list",
               title="Meal prep for the week: {n} plans with shopping lists", desc="{n} meal prep plans for home: three dishes, one printable shopping list and one cooking session planned by the minute. Dinner for five evenings.",
               st="{s}: meal prep plan and shopping list", sd="{d}. Cook once in {m}, eat for five evenings. Printable shopping list and cooking plan.",
               sl="{d}. {m} in the kitchen on Sunday, {a} of it hands-on, and dinner is ready from Monday to Friday.", all="All meal prep sets", week="The week", lunch="lunch", even="dinner", fz="from the freezer", fr="from the fridge",
               buy="Shopping list", buyn='For <span data-x="2">4</span> portions of each dish: five dinners and a lunch for <span data-x="1">2</span> people. Tick what is already at home.', people="People", run="Start the cooking day", ing2='Ingredients for <span data-x="2">4</span>', more="More weeks", segn="The plan is timed for 2 people. For 6 or 8 take wider pots and add about half an hour.", home="Check at home", plan="Cooking plan", plann="One cook, one oven, up to four pots. The dish that needs longest starts first and the others fill its waiting time.",
               ing="Ingredients for 4", how="Method", eve="On the evening", serve="Serve with", per="per portion", prot="protein", al="Allergens", none="none of the 14", card="The professional card with every gram", oven="oven {t} °C", wait="then {m} on its own",
               keep_h="How it keeps", keep="Cool the food within 2 hours, in shallow boxes. Two days go into the fridge at 5 °C or colder. The portions for Wednesday to Friday go into the freezer on the cooking day and thaw in the fridge the night before. Reheat once, to 75 °C all through.",
               src="Written from Toquebook tech cards. Calories and protein are an estimate from the ingredients. Check the labels of what you buy for allergens.", open="Open this set in the free app", cta="Let the app run the cooking day", ctap="It scales the set for your household, lets two people tick the shopping list from their own phones and calls out each step with timers. Free, no account, works offline.",
               hw="How a set works", hws=["Pick a set and the number of people.", "Buy from one list, sorted by shop section.", "Cook everything in one go, step by step.", "Put the day on every box. Reheat in the evening."], act="hands-on", lib="Every other dish is in the <a href=\"/recipes/\">recipe library</a>.", other="More sets"),
    "es": dict(h1="Meal prep para la semana: {n} menús de tres cenas", lead="Cocina tres platos de una vez y ten la cena lista para cinco noches, más un almuerzo. Cada menú trae la lista de la compra, el plan de cocina minuto a minuto y tres recetas en palabras sencillas.",
               ogt="Meal prep para la semana", ogs="{n} menús de tres cenas con lista de la compra",
               title="Meal prep para la semana: {n} menús con lista de la compra", desc="{n} menús de meal prep para casa: tres platos, una lista de la compra para imprimir y una sesión de cocina planificada al minuto. Cena para cinco noches.",
               st="{s}: menú semanal y lista de la compra", sd="{d}. Cocina una vez en {m} y come cinco noches. Lista de la compra para imprimir.",
               sl="{d}. {m} en la cocina el domingo, {a} de trabajo activo, y la cena está lista de lunes a viernes.", all="Todos los menús", week="La semana", lunch="almuerzo", even="cena", fz="del congelador", fr="de la nevera",
               buy="Lista de la compra", buyn='Para <span data-x="2">4</span> raciones de cada plato: cinco cenas y un almuerzo para <span data-x="1">2</span> personas. Marca lo que ya tienes en casa.', people="Personas", run="Empezar a cocinar", ing2='Ingredientes para <span data-x="2">4</span>', more="Más semanas", segn="El plan está calculado para 2 personas. Para 6 u 8 usa ollas más anchas y suma una media hora.", home="Mira si tienes en casa", plan="Plan de cocina", plann="Una persona, un horno, hasta cuatro ollas. Empieza el plato que más tarda y los otros llenan su espera.",
               ing="Ingredientes para 4", how="Preparación", eve="Por la noche", serve="Servir con", per="por ración", prot="proteína", al="Alérgenos", none="ninguno de los 14", card="La ficha profesional con cada gramo", oven="horno {t} °C", wait="después {m} solo",
               keep_h="Cómo se conserva", keep="Enfría la comida en menos de 2 horas, en recipientes bajos. Dos días van a la nevera a 5 °C o menos. Las raciones de miércoles a viernes van al congelador el mismo día y se descongelan en la nevera la noche anterior. Recalienta una sola vez, a 75 °C en el centro.",
               src="Escrito a partir de las fichas técnicas de Toquebook. Las calorías y la proteína son una estimación según los ingredientes. Revisa los alérgenos en las etiquetas de lo que compras.", open="Abrir este menú en la app gratis", cta="Deja que la app lleve la sesión", ctap="Ajusta el menú a tu casa, deja que dos personas marquen la lista de la compra desde su móvil y canta cada paso con temporizadores. Gratis, sin cuenta, funciona sin conexión.",
               hw="Cómo funciona un menú", hws=["Elige un menú y el número de personas.", "Compra con una lista ordenada por secciones.", "Cocina todo de una vez, paso a paso.", "Pon el día en cada recipiente. Recalienta por la noche."], act="de trabajo activo", lib="Los demás platos están en la <a href=\"/es/recetas/\">biblioteca de fichas</a>.", other="Más menús"),
}
CSS = """
.sets{display:grid;gap:14px;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));padding:0;list-style:none}.sets a{display:grid;gap:6px;height:100%;align-content:start;padding:16px 18px 18px;background:var(--surface);border:1px solid var(--line);border-radius:var(--r);color:var(--ink);text-decoration:none}.sets .di{display:flex;gap:4px}.sets .di img{width:33%;height:auto;max-width:96px}.sets b{font-size:20px;line-height:1.15}.sets small{color:var(--muted);font-size:14px;line-height:1.4}
.wkd{list-style:none;padding:0;margin:0;max-width:560px}.wkd li{display:grid;grid-template-columns:104px 1fr;gap:12px;padding:10px 0;border-bottom:1px solid var(--line)}.wkd span{color:var(--muted)}.wkd small{display:block;color:var(--muted)}
.buy{display:grid;gap:8px 32px;grid-template-columns:repeat(auto-fill,minmax(260px,1fr))}.buy h3{margin:14px 0 2px;font-size:16px}.buy ul{list-style:none;margin:0;padding:0}.buy li,.hi li{display:flex;justify-content:space-between;gap:14px;padding:7px 0;border-bottom:1px solid var(--line)}.buy li b,.hi li b{white-space:nowrap}.hi.alt li{display:grid;grid-template-columns:clamp(104px,22vw,220px) 1fr;align-items:baseline}.hi.alt li b{white-space:normal;font-weight:400}.cta .note{color:inherit;opacity:.8}.hi li small{color:var(--muted);font-weight:400;margin-left:6px}
.mins{list-style:none;padding:0;margin:0;max-width:760px}.mins li{display:grid;grid-template-columns:52px 1fr;gap:12px;padding:10px 0;border-bottom:1px solid var(--line)}.mins time{font-weight:600}.mins small{display:block;color:var(--muted)}
.hdish{margin-top:36px;padding-top:20px;border-top:2px solid var(--ink)}.hdish .hh{display:flex;gap:16px;align-items:center}.hdish .hh h2{margin:0}.hdish .hh p{margin:4px 0 0}.hcols{display:grid;gap:8px 40px}.hi{list-style:none;margin:0;padding:0}.hdish ol{padding-left:22px}.hdish ol li{margin:0 0 10px;line-height:1.5}
.athome{margin:34px 0 26px}.athome>p{max-width:70ch}.athome>p a{margin-right:18px;white-space:nowrap}.athome .sets{margin:14px 0;grid-template-columns:repeat(auto-fit,minmax(min(260px,100%),1fr))}
.ponly{display:none}@media(max-width:380px){table.hub{font-size:13.5px}table.hub td,table.hub th{padding-left:3px;padding-right:3px}table.hub td:first-child{min-width:122px;padding-right:4px;overflow-wrap:anywhere}}
@media print{.ponly{display:block;font-size:10pt;margin:0 0 4mm}.wkp h1,.hhd h1{font-size:22pt;margin:0 0 2mm}.wkp .lead,.hhd .lead{font-size:11pt;margin:0 0 3mm}.wkp h2,.hhd~h2{font-size:14pt;margin:5mm 0 2mm;break-after:avoid}.wkp .note,.hhd~.note{font-size:9.5pt;margin:0 0 2mm}
.wkp .wkd{max-width:none;display:grid;grid-template-columns:1fr 1fr;gap:0 10mm}.wkp .wkd li{padding:1.4mm 0;grid-template-columns:24mm 1fr;font-size:10.5pt}.wkp .wkd small{font-size:9pt}
.wkp .buy{display:block;columns:2;column-gap:10mm}.wkp .buy div{break-inside:avoid-column;margin-bottom:3mm}.wkp .buy h3{font-size:11pt;margin:0}.wkp .buy li{padding:1.1mm 0;font-size:10.5pt;justify-content:flex-start;gap:2.5mm;border-color:#ccc}.wkp .buy li b{margin-left:auto}.wkp .buy li::before{content:"";flex:none;width:3.2mm;height:3.2mm;border:.3mm solid #000;border-radius:.6mm;margin-top:.8mm}
.wkp .pg{break-before:page}.wkp .mins{max-width:none;columns:2;column-gap:10mm}.wkp>p:not(.lead){font-size:9.5pt;line-height:1.4;margin:0}.wkp .mins li{break-inside:avoid;padding:1.1mm 0;grid-template-columns:11mm 1fr;gap:2.5mm;font-size:9.5pt;line-height:1.33;border-color:#ccc}.wkp .mins small{font-size:9pt}
.wkp .hdish{break-inside:avoid;margin-top:0;padding:4mm 0 3mm;border-top:.4mm solid #000}.wkp .hdish .hh img,.hhd img{width:16mm;height:16mm}.wkp .hdish .hh h2{font-size:15pt;margin:0}.wkp .hcols,.hhd~.hcols{grid-template-columns:62mm 1fr;gap:4mm 8mm}.wkp .hi li,.hone .hi li{padding:.7mm 0;font-size:9.5pt;border-color:#ccc}.wkp .hcols h3,.hhd~.hcols h3{font-size:11pt;margin:0 0 1.5mm}.wkp .hdish ol li,.hhd~.hcols ol li{font-size:9.5pt;line-height:1.38;margin:0 0 1mm}.wkp .hdish p,.wkp .buy p{font-size:9.5pt;line-height:1.4;margin:0 0 1.5mm}body .hhd img{margin:0;width:22mm;height:22mm}main{padding-top:0!important;padding-bottom:0!important}.hhd~.hcols h2{font-size:14pt;margin:3mm 0 2mm}.hhd~.hcols ol li,.hone .hi li,.hhd~.hcols p,.hhd~p{font-size:10.5pt;margin-bottom:1mm}.hhd~.hi.alt li{font-size:10pt;padding:.9mm 0;grid-template-columns:24mm 1fr;gap:3mm;border-color:#ccc;break-inside:avoid}.hhd~.hi.alt{columns:2;column-gap:10mm}.hhd~.ponly{margin:3mm 0 0}}
@media(min-width:760px){.hcols{grid-template-columns:minmax(240px,340px) 1fr}}
@media(prefers-color-scheme:dark){.sets .di img,.hdish .hh img{filter:invert(.88) hue-rotate(180deg) saturate(.55)}}
"""


def alternative(ctx, cards, n):
    """/mealime-alternative/ (English only): for people whose planner closed. Facts from mealime.com/closing, read 24.12.2026; what we lack is said as plainly as what we have."""
    rows = [("Weekly plan", f"{n} ready weeks of three dishes. Swap any dish and the shopping list follows."),
            ("Food you avoid", "Mark allergens, pork, beef, fish, all meat or everything from animals. The plans change to fit."),
            ("Portions", "1 to 12 people."),
            ("Shopping list", "One list by shop section, in grams or in cups, ounces and pounds. It also tells you what will be left in the can."),
            ("Shopping together", "Send a link and tick the list from two phones. The other person needs no account."),
            ("Cooking", "Steps in order with timers, for all three dishes at once."),
            ("Price", "Free, with no ads and no account.")]
    lacks = ["It is built for cooking once and eating all week. If you liked a fresh 30-minute dinner every evening, this is a different habit.",
             "It cannot bring over recipes you saved in Mealime.", "It does not order groceries from a store.",
             "There is no App Store version yet. On an iPhone it runs in Safari."]
    body = (f'<h1>A Mealime alternative for cooking once a week</h1><p class="lead">Mealime set October 21, 2026 as its last day. If you want a weekly dinner plan with a shopping list and you do not mind cooking on one day, Toquebook does that for free.</p>'
            f'<div class="acts"><a class="btn p" href="{APP}#sets">Choose a week in the free app</a></div>'
            '<h2>What happened to Mealime</h2><p>Its owner, Albertsons Companies, moved people to Meals Hub, the recipe section inside its store apps such as Safeway, Albertsons and Vons. Mealime says all of its recipes are there and that Pro recipes became free. It also says personal data is deleted when the app shuts down, so diets and other settings have to be entered again. The details are on <a href="https://www.mealime.com/closing" rel="noopener">Mealime\'s closing page</a>. If the recipes are what you miss, start there.</p>'
            f'<h2>What you get here</h2><ul class="hi alt">{"".join(f"<li><span>{a}</span><b>{b}</b></li>" for a, b in rows)}</ul>'
            f'<h2>What it does not do</h2><ul>{"".join(f"<li>{x}</li>" for x in lacks)}</ul>'
            f'<h2>Weeks to start with</h2><ul class="sets">{cards}</ul><p><a href="{PATH["en"]}">All {n} meal prep sets</a></p>'
            f'<h2>How the food keeps</h2><p>{T["en"]["keep"].replace("5 °C", "5 °C (40 °F)").replace("75 °C", "75 °C (165 °F)")}</p>'
            '<p class="note">Mealime and Meals Hub belong to Albertsons Companies. Toquebook has no connection with them. Checked on December 24, 2026.</p>')
    ctx["page"]("/mealime-alternative/", "Mealime alternative: free weekly dinner plans with a shopping list",
                f"Mealime closed in October 2026. Toquebook has {n} free weekly dinner plans, each with a shopping list. What it does, what it does not, where Mealime's recipes went.", body, None, "en")
    return "/mealime-alternative/"


# Pages that answer one question over all sets: which dinners have a lot of protein, no animal products, no gluten, or keep in the freezer.
# (id, address EN, address ES, who belongs, order). The rows link to the recipe inside its set.
HUBS = [("protein", "high-protein", "alto-en-proteina", lambda d: d["nu"][0] >= 30, lambda d: -d["nu"][0]),
        ("veg", "vegetarian", "vegetariano", lambda d: d["dt"] >= 1, lambda d: -d["nu"][0]),
        ("vegan", "vegan", "vegano", lambda d: d["dt"] == 2, lambda d: -d["nu"][0]),
        ("gluten", "gluten-free", "sin-gluten", lambda d: 1 not in d["al"], lambda d: d["min"]),
        ("dairy", "dairy-free", "sin-lacteos", lambda d: 7 not in d["al"], lambda d: d["min"]),
        ("quick", "under-an-hour", "menos-de-una-hora", lambda d: d["min"] <= 60, lambda d: (d["min"], d["act"])),
        ("light", "under-400-calories", "menos-de-400-calorias", lambda d: d["nu"][3] <= 400, lambda d: -d["nu"][0]),
        ("freezer", "freezer-meals", "para-congelar", lambda d: d["fz"] >= 60, lambda d: (-d["fz"], d["min"]))]
HT = {
    "en": {"protein": dict(link="High protein", h1="High-protein meal prep: {n} dinners with 30 g or more", desc="{n} dinners for meal prep with 30 g of protein or more in a portion, sorted by protein, with calories, cooking time and freezer time.",
                           p="Every dinner here has at least 30 g of protein in one portion, counted from the ingredients of the recipe without the side dish. The list starts with the most. Meat stews and minced meat keep their texture when they are frozen and reheated; roast chicken breast gets drier, so eat it in the first two days."),
           "veg": dict(link="Vegetarian", h1="Vegetarian meal prep: {n} dinners without meat or fish", desc="{n} vegetarian dinners for meal prep, sorted by protein, with calories, cooking time and freezer time. Pasta bakes, curries, soups and bean stews.",
                       p="No meat, fish or gelatine. The list starts with the most protein: the first places go to pasta bakes with ricotta and cheese, then to lentils. Pasta bakes and lentil dishes can be frozen in portions; let them stand after baking and cut them cold, the pieces stay whole. Parmesan and Gruyère are made with animal rennet, so take a hard cheese marked vegetarian."),
           "dairy": dict(link="Without dairy", h1="Dairy-free meal prep: {n} dinners without milk, butter or cheese", desc="{n} dinners for meal prep with no dairy in the ingredients, shortest cooking time first, with protein, calories and freezer time.",
                         p="None of the ingredients in these dinners is made from milk. The list starts with the quickest. Creamy soups here get their body from potatoes, lentils or coconut milk. Check the labels of stock, sausages and bread, they can contain milk powder, and leave out the yoghurt or cheese when we suggest it on the table."),
           "quick": dict(link="Up to an hour", h1="Quick meal prep: {n} dinners in an hour or less", desc="{n} dinners for meal prep that take an hour or less from start to finish, quickest first, with protein, calories and freezer time.",
                         p="From the first cut to the last stir in 60 minutes or less, and part of that time the pot works alone. One of these dinners on Sunday and another on Wednesday covers the week without a long cooking day. Peel and cut everything before you heat the pan: most of the hands-on time is the knife work."),
           "light": dict(link="Up to 400 kcal", h1="Meal prep under 400 calories: {n} dinners", desc="{n} dinners for meal prep with 400 kcal or less in a portion, most protein first, with cooking time and freezer time.",
                         p="One portion has 400 kcal or less, counted from the ingredients without the side dish. The list starts with the most protein. Bread, rice or potatoes beside it add about 100 to 200 kcal, so count them too. Measure the oil with a spoon: one tablespoon more in the pot is about 120 kcal."),
           "vegan": dict(link="Vegan", h1="Vegan meal prep: {n} dinners without animal products", desc="{n} vegan dinners for meal prep with protein, calories, cooking time and freezer time. Beans, lentils and vegetables, cooked once for the week.",
                         p="No meat, fish, dairy, eggs or honey in the ingredients. The list starts with the most protein, which here comes from beans, lentils and chickpeas. Bean stews and lentil soups freeze well; potatoes in a soup go a little grainy, so mash a few before you reheat it. Check the labels of stock, bread and pasta, some have milk or egg in them."),
           "gluten": dict(link="Without gluten", h1="Gluten-free meal prep: {n} dinners", desc="{n} dinners for meal prep with no gluten in the ingredients, shortest cooking time first, with protein, calories and freezer time.",
                          p="None of the ingredients in these dinners contains gluten. The list starts with the quickest. Products with several ingredients can still have it: check the labels of stock, sausages, spice mixes and baking powder. What we suggest to serve beside a dish may be bread or couscous, so take rice or potatoes instead."),
           "freezer": dict(link="For the freezer", h1="Freezer meal prep: {n} dinners that keep for two months or more", desc="{n} dinners you can cook now and freeze for two or three months, with cooking time, calories and protein.",
                           p="These dinners keep their taste and texture for at least two months at −18 °C. Cool the food within 2 hours, fill shallow boxes with one or two portions, leave 2 cm free for soup and write the dish and the day on the lid. Thaw overnight in the fridge and reheat once, to 75 °C all through.")},
    "es": {"protein": dict(link="Alto en proteína", h1="Meal prep alto en proteína: {n} cenas con 30 g o más", desc="{n} cenas de meal prep con 30 g de proteína o más por ración, ordenadas por proteína, con calorías, tiempo de cocina y de congelador.",
                           p="Cada cena tiene al menos 30 g de proteína por ración, contados con los ingredientes de la receta y sin la guarnición. La lista empieza por la que más tiene. Los guisos y la carne picada conservan su textura al congelar y recalentar; la pechuga de pollo asada se seca más, así que cómela los dos primeros días."),
           "veg": dict(link="Vegetariano", h1="Meal prep vegetariano: {n} cenas sin carne ni pescado", desc="{n} cenas vegetarianas de meal prep, ordenadas por proteína, con calorías, tiempo de cocina y de congelador. Pasta al horno, curris, sopas y guisos.",
                       p="Sin carne, pescado ni gelatina. La lista empieza por la que más proteína tiene: primero va la pasta al horno con ricotta y queso, después las lentejas. La pasta al horno y los platos de lentejas se pueden congelar por raciones; déjalos reposar después del horno y córtalos en frío, así los trozos quedan enteros. El parmesano y el gruyer se hacen con cuajo animal: elige un queso curado que indique que es vegetariano."),
           "dairy": dict(link="Sin lácteos", h1="Meal prep sin lácteos: {n} cenas sin leche, mantequilla ni queso", desc="{n} cenas de meal prep sin lácteos en los ingredientes, primero las más rápidas, con proteína, calorías y tiempo de congelador.",
                         p="Ningún ingrediente de estas cenas se hace con leche. La lista empieza por las más rápidas. Las cremas tienen cuerpo gracias a la patata, las lentejas o la leche de coco. Mira las etiquetas del caldo, las salchichas y el pan, que pueden llevar leche en polvo, y no pongas el yogur o el queso cuando lo proponemos para la mesa."),
           "quick": dict(link="Hasta una hora", h1="Meal prep rápido: {n} cenas en una hora o menos", desc="{n} cenas de meal prep listas en una hora o menos, primero las más rápidas, con proteína, calorías y tiempo de congelador.",
                         p="Del primer corte al final en 60 minutos o menos, y una parte de ese tiempo la olla trabaja sola. Una de estas cenas el domingo y otra el miércoles cubren la semana sin un día largo de cocina. Pela y corta todo antes de calentar la sartén: casi todo el trabajo activo es el del cuchillo."),
           "light": dict(link="Hasta 400 kcal", h1="Meal prep con menos de 400 calorías: {n} cenas", desc="{n} cenas de meal prep con 400 kcal o menos por ración, primero las que tienen más proteína, con tiempo de cocina y de congelador.",
                         p="Una ración tiene 400 kcal o menos, contadas con los ingredientes y sin la guarnición. La lista empieza por la que más proteína tiene. El pan, el arroz o las patatas suman entre 100 y 200 kcal, así que cuéntalos también. Mide el aceite con una cuchara: una cucharada más en la olla son unas 120 kcal."),
           "vegan": dict(link="Vegano", h1="Meal prep vegano: {n} cenas sin productos animales", desc="{n} cenas veganas de meal prep con proteína, calorías, tiempo de cocina y de congelador. Legumbres y verduras cocinadas una vez para toda la semana.",
                         p="Sin carne, pescado, lácteos, huevos ni miel en los ingredientes. La lista empieza por la que más proteína tiene, que aquí viene de alubias, lentejas y garbanzos. Los guisos de legumbres y las sopas de lentejas se congelan bien; la patata de una sopa queda algo granulosa, así que aplasta un poco antes de recalentar. Mira las etiquetas del caldo, el pan y la pasta: algunos llevan leche o huevo."),
           "gluten": dict(link="Sin gluten", h1="Meal prep sin gluten: {n} cenas", desc="{n} cenas de meal prep sin gluten en los ingredientes, primero las más rápidas, con proteína, calorías y tiempo de congelador.",
                          p="Ningún ingrediente de estas cenas contiene gluten. La lista empieza por las más rápidas. Los productos con varios ingredientes pueden llevarlo: mira las etiquetas del caldo, las salchichas, las mezclas de especias y la levadura. La guarnición que proponemos puede ser pan o cuscús; en ese caso toma arroz o patatas."),
           "freezer": dict(link="Para congelar", h1="Meal prep para congelar: {n} cenas que aguantan dos meses o más", desc="{n} cenas para cocinar hoy y congelar dos o tres meses, con tiempo de cocina, calorías y proteína.",
                           p="Estas cenas conservan el sabor y la textura al menos dos meses a −18 °C. Enfría la comida en menos de 2 horas, llena recipientes bajos con una o dos raciones, deja 2 cm libres en las sopas y escribe el plato y el día en la tapa. Descongela en la nevera la noche anterior y recalienta una sola vez, a 75 °C en el centro.")}}
HC = {"en": dict(one="Single dinners by what you need", cols=["Dinner", "Protein", "kcal", "Cooking", "Freezer"], mon="{m} months", no="no", by="Choose by", sets="Weeks where all three dinners fit", note="Protein and calories are an estimate from the ingredients for one of 4 portions. The time is for this dish alone; in a set three dishes cook side by side."),
      "es": dict(one="Cenas sueltas según lo que necesitas", cols=["Cena", "Proteína", "kcal", "Cocina", "Congelador"], mon="{m} meses", no="no", by="Elegir por", sets="Semanas en las que encajan las tres cenas", note="La proteína y las calorías son una estimación según los ingredientes para una de 4 raciones. El tiempo es el de este plato solo; en un menú los tres platos se hacen a la vez.")}
ONCE = {"en": "Cook once in {m}, eat for five evenings", "es": "Cocina una vez en {m} y come cinco noches"}
hub_url = lambda h, lang: PATH[lang] + h[1 if lang == "en" else 2] + "/"


def hub_links(lang, now=None):
    return f'<p class="pills">{HC[lang]["by"]}: ' + " ".join(f'<b>{HT[lang][h[0]]["link"]}</b>' if h[0] == now else f'<a href="{hub_url(h, lang)}">{HT[lang][h[0]]["link"]}</a>' for h in HUBS) + "</p>"


def hub(ctx, h, lang, sets, card):
    li, t, c, e = 0 if lang == "en" else 1, HT[lang][h[0]], HC[lang], ctx["e"]
    seen = {}
    for s in sets:
        for d in s["dishes"]:
            if h[3](d): seen.setdefault(d["id"], (s, d))
    rows = sorted(seen.values(), key=lambda x: h[4](x[1])); u = hub_url(h, lang); fit = [s for s in sets if all(h[3](d) for d in s["dishes"])]
    link = lambda s, d: HR.address(ctx, d, lang)
    keeps = lambda d: c["mon"].format(m=round(d["fz"] / 30)) if d["fz"] >= 45 else ("1 " + ("month" if li == 0 else "mes")) if d["fz"] else c["no"]
    tr = "".join(f'<tr><td><a href="{link(s, d)}">{e(d["n"][li])}</a><small>{c["cols"][4]}: {keeps(d)}</small></td><td>{d["nu"][0]} g</td><td>{d["nu"][3]}</td><td>{mins(d["min"])}</td><td>{keeps(d)}</td></tr>' for s, d in rows)
    n = len(rows)
    ctx["page"](u, HR.brand(t["h1"].format(n=n)), t["desc"].format(n=n),
                f'<p class="crumb"><a href="{PATH[lang]}">{T[lang]["all"]}</a></p><h1>{t["h1"].format(n=n)}</h1><p class="lead">{t["p"]}</p>{hub_links(lang, h[0])}'
                f'<div class="wide"><table class="nut hub"><thead><tr>{"".join(f"<th>{x}</th>" for x in c["cols"])}</tr></thead><tbody>{tr}</tbody></table></div><p class="note">{c["note"]}</p>'
                + (f'<h2>{c["sets"]}</h2><ul class="sets">{"".join(map(card, fit))}</ul>' if fit else "") + f'<h2>{T[lang]["keep_h"]}</h2><p>{T[lang]["keep"]} <a class="np" href="{SK.URL[lang]}">{SK.T[lang]["link"]}</a>.</p><p class="note">{T[lang]["src"]}</p>',
                {"@context": "https://schema.org", "@type": "ItemList", "numberOfItems": n, "itemListElement": [{"@type": "ListItem", "position": i + 1, "name": d["n"][li], "url": ctx["base"] + link(s, d)} for i, (s, d) in enumerate(rows)]},
                lang, {k: hub_url(h, k) for k in PATH}, ctx["og_week"](lang))
    return u


def exact(m):
    """A wait as it is: nobody should set 15 minutes where the step says 13."""
    h, r = divmod(m, 60)
    return " ".join(x for x in (f"{h} h" if h else "", f"{r} min" if r else "") if x)


def mins(m):
    """Rounded to 5 minutes, as in the app."""
    h, r = divmod(5 * round(m / 5), 60)
    return " ".join(x for x in (f"{h} h" if h else "", f"{r} min" if r else "") if x)


PRINT = {"en": '<button class="btn pr" type="button" onclick="print()">Print the week</button>', "es": '<button class="btn pr" type="button" onclick="print()">Imprimir la semana</button>'}
ON_HOME = {"en": ("Cooking at home? Do it once for the week", "Pick a set of three dinners. You get one shopping list and one cooking plan by the minute, and dinner is ready for five evenings.", "All {n} meal prep sets", "{n} home recipes"),
           "es": ("¿Cocinas en casa? Hazlo una vez para toda la semana", "Elige un menú de tres cenas. Tienes una lista de la compra, un plan de cocina minuto a minuto y la cena lista para cinco noches.", "Los {n} menús de la semana", "{n} recetas de casa")}


YEAR = {"en": ("/52-weeks/", "52 weeks of dinners"), "es": ("/es/52-semanas/", "52 semanas de cenas")}


def set_card(s, lang, e):
    li, t = 0 if lang == "en" else 1, T[lang]
    return (f'<li><a href="{PATH[lang]}{s["id"]}/"><span class="di">' + "".join(f'<img src="/img/dish/{d["art"]}.webp" alt="" width="96" height="96" loading="lazy" decoding="async">' for d in s["dishes"])
            + f'</span><b>{e(s["n"][li])}</b><small>{e(", ".join(d["n"][li] for d in s["dishes"]))}</small><small>{mins(s["min"])}, {mins(s["act"])} {t["act"]}</small></a></li>')


def on_home(lang, root, e):
    """The part of the home page for people who cook at home: three sets, one with meat, one with fish, one vegan."""
    if lang not in ON_HOME: return ""
    load = lambda f: json.load(open(os.path.join(root, "tools/site-data", f), encoding="utf-8"))
    sets = load("sets.json"); by = {s["id"]: s for s in sets}; h, p, a, b = ON_HOME[lang]
    n = len({d["id"] for s in sets for d in s["dishes"]} | {d["id"] for d in load("home-more.json")})
    return (f'<section class="athome"><h2>{h}</h2><p>{p}</p><ul class="sets">{"".join(set_card(by[k], lang, e) for k in ("comfort", "fishveg", "veganpots"))}</ul>'
            f'<p><a href="{PATH[lang]}">{a.format(n=len(sets))} →</a> <a href="{HR.PATHS[lang]}">{b.format(n=n)} →</a></p></section>')


EVENING = {"en": "easy quick healthy cheap simple dinner dinners lunch week weekly meals batch cooking", "es": "cena cenas facil rapida sana saludable barata comida semana menu semanal"}
SWEET = {"en": {"b": " breakfast", "s": " dessert snack"}, "es": {"b": " desayuno", "s": " postre merienda"}}


def into_search(ctx, sets):
    """The search boxes of the site knew only the tech cards: home recipes, weeks and lists stand first in the answers."""
    more = json.load(open(os.path.join(ctx["root"], "tools/site-data/home-more.json"), encoding="utf-8"))
    dishes = {d["id"]: d for d in [d for s in sets for d in s["dishes"]] + more}
    for li, (lang, fn, dish, week, lists) in enumerate((("en", "q.json", "Home recipe", "Week of dinners", "Meal prep"), ("es", "q-es.json", "Receta para casa", "Cenas de la semana", "Batch cooking"))):
        p = os.path.join(ctx["out"], fn); j = json.load(open(p, encoding="utf-8"))
        x = [[T[lang]["h1"].format(n=len(sets)), lists, PATH[lang], "meal prep " + EVENING[lang]]]
        x += [[HT[lang][h[0]]["link"] + ", " + {"en": "home dinners", "es": "cenas para casa"}[lang], lists, hub_url(h, lang), "meal prep " + (EVENING[lang] if h[0] in ("quick", "light") else "")] for h in HUBS]
        x += [[YEAR[lang][1], lists, YEAR[lang][0], {"en": "year calendar plan every week meal plan ics", "es": "año calendario plan menú semanal cada semana"}[lang]]]
        x += [[SK.T[lang]["title"], lists, SK.URL[lang], "meal prep"]]
        x += [[s["n"][li], week, PATH[lang] + s["id"] + "/", ", ".join(d["n"][li] for d in s["dishes"])] for s in sets]
        x += [[d["n"][li], dish, HR.address(ctx, d, lang), ", ".join([y["n"][li].split(",")[0] for y in d["i"] if not y["home"]][:6]) + SWEET[lang].get(d.get("c"), "")] for d in dishes.values()]
        j["x"] = x + j["x"]; open(p, "w", encoding="utf-8").write(json.dumps(j, ensure_ascii=False, separators=(",", ":")))


def build(ctx):
    page, e, url = ctx["page"], ctx["e"], ctx["recipe_url"]
    sets = json.load(open(os.path.join(ctx["root"], "tools/site-data/sets.json"), encoding="utf-8"))
    ctx["og_week"] = lambda lang: ctx["poster"] and f'{ctx["base"]}/og-site/sets/{lang}.jpg'
    if ctx["poster"]:  # the link picture of the lists: the first three sets, one dish of each
        for li, lang in enumerate(("en", "es")):
            ctx["poster"].week(os.path.join(ctx["out"], f"og-site/sets/{lang}.jpg"), T[lang]["ogt"], T[lang]["ogs"].format(n=len(sets)), [(s["n"][li], s["dishes"][0]["art"]) for s in sets[1:4]])
    urls = HR.build(ctx, sets)
    urls_home = {u for u in urls if u.startswith(HR.PATHS["en"]) and u != HR.PATHS["en"]}
    for li, lang in enumerate(("en", "es")):
        t, al = T[lang], (ctx["alg"] if lang == "en" else AL_ES)
        alts = lambda tail="": {k: v + tail for k, v in PATH.items()}
        acts = lambda s: f'<div class="acts"><a class="btn p" href="{APP}#{"set-" + s["id"] if s else "sets"}">{t["open"] if s else {"en": "Choose a set in the free app", "es": "Elegir un menú en la app gratis"}[lang]}</a>{PRINT[lang] if s else ""}</div>'
        card = lambda s: set_card(s, lang, e)
        go = lambda s: ctx["buttons"](lang=lang, medium="set", campaign=s["id"]) if WEEK_ON_PLAY else f'<div class="acts"><a class="btn p" href="{APP}#set-{s["id"]}">{SOON[lang][0]}</a></div><p class="note">{SOON[lang][1]}</p>'
        n = len(sets); at = {x["id"]: i for i, x in enumerate(sets)}
        near = lambda s: [sets[(at[s["id"]] + i) % n] for i in range(1, 9)]  # the next eight: every week gets eight links, and a page is not a list of all 52
        page(PATH[lang], t["title"].format(n=n), t["desc"].format(n=n),
             f'<h1>{t["h1"].format(n=n)}</h1><p class="lead">{t["lead"]}</p>{HR.filters(lang, ("m90", "veg", "vegan", "fish", "gf", "df", "p25"))}<ul class="sets">{"".join(card(s).replace("<li>", f'<li data-f="{HR.marks(s["dishes"], s["min"])}" data-q="{HR.food(s["dishes"], li)}">', 1) for s in sets)}</ul>'
             f'<h2>{HC[lang]["one"]}</h2>{hub_links(lang)}<p class="ln"><a href="{HR.PATHS[lang]}">{HR.T[lang]["all"].format(n=len(urls_home))}</a><a href="{YEAR[lang][0]}">{YEAR[lang][1]}</a><a href="{APP}#sets">{ {"en": "Choose a set in the free app", "es": "Elegir un menú en la app gratis"}[lang] }</a></p>'
             f'<h2>{t["hw"]}</h2><ol>{"".join(f"<li>{x}</li>" for x in t["hws"])}</ol><h2>{t["keep_h"]}</h2><p>{t["keep"]} <a class="np" href="{SK.URL[lang]}">{SK.T[lang]["link"]}</a>.</p><p>{t["lib"]}</p>' + ('<p>Coming from Mealime? <a href="/mealime-alternative/">What is the same here and what is not</a>.</p>' if lang == "en" else "") + '<script src="/list.js" defer></script>',
             {"@context": "https://schema.org", "@type": "ItemList", "itemListElement": [{"@type": "ListItem", "position": i + 1, "name": s["n"][li], "url": ctx["base"] + PATH[lang] + s["id"] + "/"} for i, s in enumerate(sets)]},
             lang, alts(), ctx["og_week"](lang))
        urls.append(PATH[lang])
        urls += [hub(ctx, h, lang, sets, card) for h in HUBS]
        fz = sorted({d["id"]: d for s in sets for d in s["dishes"] if d["fz"] >= 60}.values(), key=lambda d: (-d["fz"], d["min"]))
        urls.append(SK.build(ctx, lang, fz[:12], lambda d: HR.address(ctx, d, lang), (PATH[lang] + HUBS[-1][1 + li] + "/", len(fz)), APP, PATH[lang]))
        if lang == "en": urls.append(alternative(ctx, "".join(card(s) for s in sets if s["id"] in ("comfort", "protein", "fishveg", "vegbakes", "italian", "curry")), n))
        for s in sets:
            u = PATH[lang] + s["id"] + "/"; ds = s["dishes"]
            week = sorted((d, 0 if (k == 2 and d == 2) else 1, k) for k, days in enumerate(s["days"]) for d in days)
            wk = "".join(f'<li><a href="#{ds[k]["k"]}"><b>{DAY[lang][d]}</b><img src="/img/dish/{ds[k]["art"]}.webp" alt="" width="128" height="128" decoding="async"><span>{e(ds[k]["n"][li])}</span><small>{t["even"] if ev else t["lunch"]}, {t["fr"] if d <= 2 else t["fz"]}</small></a></li>' for d, ev, k in week)
            buy = "".join(f'<div><h3>{SEC[lang][i]}</h3><ul>' + "".join(f'<li><span>{e(x["n"][li])}</span><b>{e(x["b"][li])}</b></li>' for x in xs) + "</ul></div>" for i, xs in enumerate(s["shop"]) if xs)
            if s["home"]: buy += f'<div><h3>{t["home"]}</h3><p>{e(", ".join(x[li] for x in s["home"]))}</p></div>'
            plan = "".join(f'<li><time>{j["at"]}</time><div><b>{e(ds[j["d"]]["n"][li])}</b><br>{ctx["hot"](e(j["t"][li]))}' + (f'<small>{", ".join(x for x in (t["oven"].format(t=j["oven"]) if j["oven"] else "", t["wait"].format(m=exact(j["wait"])) if j["wait"] else "") if x)}</small>' if j["wait"] or j["oven"] else "") + "</div></li>" for j in s["plan"])
            rec, ld = "", []
            for d in ds:
                amt = lambda x: e(x["a"][li] or f'{x["g"]} g') + (f'<small>{round(x["g2"])} g</small>' if x["a"][li] and x["g2"] >= 1 else "")
                rec += (f'<section class="hdish" id="{d["k"]}"><div class="hh"><img src="/img/dish/{d["art"]}.webp" alt="" width="96" height="96" loading="lazy" decoding="async"><div><h2><a href="{HR.address(ctx, d, lang)}">{e(d["n"][li])}</a></h2><p class="note">{mins(d["min"])}, {mins(d["act"])} {t["act"]}. {d["nu"][3]} kcal, {d["nu"][0]} g {t["prot"]} {t["per"]}.</p></div></div>'
                        f'<div class="hcols"><div><h3>{t["ing2"]}</h3><ul class="hi">{"".join(f"<li><span>{e(x['n'][li])}</span><b>{amt(x)}</b></li>" for x in d["i"])}</ul></div><div><h3>{t["how"]}</h3><ol>{"".join(f"<li>{ctx['hot'](e(x[li]))}</li>" for x in d["s"])}</ol>'
                        f'<h3>{t["eve"]}</h3><p>{e(d["e"][li])}{" " + t["serve"] + ": " + e(d["d"][li]) + "." if d["d"] else ""}</p><p class="note">{t["al"]}: {e(", ".join(al[a - 1] for a in d["al"])) or t["none"]}.</p>'
                        + (f'<p class="np"><a href="{url[d["id"]]}">{t["card"]}</a></p>' if d["id"] in url else "") + "</div></div></section>")
                ld.append({"@type": "ListItem", "position": len(ld) + 1, "name": d["n"][li], "url": ctx["base"] + HR.address(ctx, d, lang)})
            f = dict(d=s["x"][li].rstrip("."), m=mins(s["min"]), a=mins(s["act"]), s=s["n"][li])
            og = ctx["poster"] and f'og-site/sets/{lang}-{s["id"]}.jpg'
            if og: ctx["poster"].week(os.path.join(ctx["out"], og), s["n"][li], ONCE[lang].format(m=mins(s["min"])), [(d["n"][li], d["art"]) for d in ds])
            page(u, HR.brand(t["st"].format(**f)), t["sd"].format(**f),
                 f'<p class="crumb"><a href="{PATH[lang]}">{t["all"]}</a></p><div class="wkp"><div class="hhd"><div><h1>{e(s["n"][li])}</h1><p class="lead">{t["sl"].format(**f)}</p><div class="acts"><button class="btn p" type="button" data-cook>{t["run"]}</button>{PRINT[lang]}</div></div></div>'
                 f'<h2 class="vh">{t["week"]}</h2><div class="rl"></div><ul class="wkd">{wk}</ul><section class="slip"><h2>{t["buy"]}</h2><p class="note">{t["buyn"]}</p>{HR.seg(2, t["people"], 1)}<div class="buy">{buy}</div></section>'
                 f'<h2 class="pg">{t["plan"]}</h2><p class="note">{t["plann"]}</p><p class="segn np" hidden>{t["segn"]}</p><ol class="mins">{plan}</ol><h2>{t["keep_h"]}</h2><p>{t["keep"]} <a class="np" href="{SK.URL[lang]}">{SK.T[lang]["link"]}</a>.</p><div class="pg">{rec}</div><p class="ponly">{ctx["base"].split("//")[1]}{u}</p></div>'
                 f'<div class="cta"><h2>{t["cta"]}</h2><p>{t["ctap"]}</p>{go(s)}</div>'
                 f'<div class="np"><h2>{t["more"]}</h2><ul class="sets">{"".join(card(x) for x in near(s))}</ul><p class="ln"><a href="{PATH[lang]}">{t["all"]}</a><a href="{YEAR[lang][0]}">{YEAR[lang][1]}</a></p><p class="note">{t["src"]}</p></div><script src="/cook.js" defer></script>',
                 {"@context": "https://schema.org", "@type": "ItemList", "numberOfItems": len(ld), "itemListElement": ld}, lang, alts(s["id"] + "/"), og and f'{ctx["base"]}/{og}')
            urls.append(u)
    into_search(ctx, sets)
    return urls
