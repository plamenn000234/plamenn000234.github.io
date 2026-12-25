"""How long meal prep keeps: /meal-prep/how-long-it-keeps/ and /es/meal-prep/cuanto-dura/.
Official times read on 25.12.2026: foodsafety.gov (US government chart), gov.uk (rice), food.unl.edu (cooked beans). The last column is
what the app plans with (LIMIT in tools/week_data.py: 3 days, fish 2, rice 1). Change a number here only with its source."""
URL = {"en": "/meal-prep/how-long-it-keeps/", "es": "/es/meal-prep/cuanto-dura/"}
CHART, UK, UNL = "https://www.foodsafety.gov/food-safety-charts/cold-food-storage-charts", "https://www.gov.uk/government/publications/home-food-fact-checker/home-food-fact-checker", "https://food.unl.edu/food-storage"
# name EN, ES, fridge in days (or text), freezer in months (or None = does not freeze well), days in the app, source
ROWS = [("Soups and stews", "Sopas y guisos", "3–4", "2–3", 3, 1), ("Cooked meat or poultry", "Carne o ave cocinada", "3–4", "2–6", 3, 1),
        ("Baked dishes with egg", "Platos al horno con huevo", "3–4", "2–3", 3, 1), ("Quiche", "Quiche", "3–5", "2–3", 3, 1), ("Pizza", "Pizza", "3–4", "1–2", 3, 1),
        ("Chicken, tuna, egg or macaroni salad", "Ensalada de pollo, atún, huevo o macarrones", "3–4", None, 3, 1), ("Hard-boiled eggs", "Huevos duros", "7", None, 0, 1),
        ("Cooked beans and lentils", "Legumbres cocidas", "3–4", "6", 3, 3), ("Cooked rice", "Arroz cocido", "1", "", 1, 2)]
T = {
    "en": dict(title="How long does meal prep last in the fridge and freezer?", desc="Cooked meat, soups and stews keep 3 to 4 days in the fridge, rice one day. A table for the fridge and the freezer with official sources, and a plan for Sunday to Friday.",
               link="How long cooked food keeps", lead="Most cooked food keeps 3 to 4 days in the fridge, so dinners cooked on Sunday are fine until Wednesday or Thursday. What you want to eat on Friday belongs in the freezer. Rice is the exception: one day.",
               cols=["Food", "Fridge", "Freezer", "Our plans"], day=("1 day", "{} days"), mon="{} months", no="does not freeze well", yes="yes, within an hour", none="–",
               note="Fridge at 4 °C (40 °F) or colder, freezer at −18 °C (0 °F). The freezer times are about taste: food that stays frozen at −18 °C is safe for longer. “Our plans” is the longest time a dish waits in the fridge in Toquebook. We take the shorter end, because most home fridges are opened all day.",
               src='Times: <a href="{}" rel="noopener">US government cold storage chart</a>, <a href="{}" rel="noopener">UK government advice for rice</a>, <a href="{}" rel="noopener">University of Nebraska–Lincoln for cooked beans</a>. Read on December 25, 2026.',
               other="What the charts do not list", otherp="The US chart has no row for plain cooked pasta, potatoes or vegetables. We plan them like the dish they belong to, up to 3 days. Fish is listed only raw, so we stay careful: 2 days in the fridge for a cooked fish dish.",
               week="One cooking day, five dinners", weekl=[("Sunday", "Cook. Two days of dinners go into the fridge, the rest into the freezer the same evening."), ("Monday and Tuesday", "Eat from the fridge. On Tuesday evening move the next box from the freezer to the fridge."), ("Wednesday to Friday", "Eat what thawed overnight. Each evening move the next box down.")],
               weekp="This way no box waits longer than two days in the fridge before it is eaten or frozen. Freezing on Wednesday what was cooked on Sunday is the usual mistake: by then the food is three days old and it does not get younger in the freezer.",
               how="Cool it, box it, reheat it", hows=["Get the food into the fridge within 2 hours of cooking, rice within 1 hour. A deep pot stays warm for half a day, so spread the food over shallow boxes, 5 cm (2 in) at most.", "Write the dish and the day on the lid.", "Leave 2 cm of space for soup, it grows when it freezes.", "Thaw in the fridge overnight, not on the worktop.", "Reheat only the portion you eat, once, until it is 75 °C (165 °F) in the middle. Stir halfway in a microwave.", "If it smells wrong, looks wrong or you do not remember the day, throw it away. Bacteria that make you ill often do not change the smell."],
               list="Dinners that keep for the whole week", listp="These freeze well for two to three months. All of them come with a recipe and a shopping list.", all="All {n} dinners for the freezer", app="Let the app keep count", appp="My week in Toquebook puts every box on its day, says which ones go into the freezer and reminds you to thaw the next one. Free, no account.", open="Choose a week in the free app", crumb="All meal prep sets"),
    "es": dict(title="¿Cuánto dura el meal prep en la nevera y en el congelador?", desc="La carne cocinada, las sopas y los guisos aguantan de 3 a 4 días en la nevera; el arroz, uno. Tabla de nevera y congelador con fuentes oficiales y un plan de domingo a viernes.",
               link="Cuánto dura la comida cocinada", lead="Casi toda la comida cocinada aguanta de 3 a 4 días en la nevera, así que las cenas del domingo llegan bien al miércoles o al jueves. Lo que quieras comer el viernes va al congelador. El arroz es la excepción: un día.",
               cols=["Comida", "Nevera", "Congelador", "Nuestros planes"], day=("1 día", "{} días"), mon="{} meses", no="no se congela bien", yes="sí, en menos de una hora", none="–",
               note="Nevera a 4 °C o menos, congelador a −18 °C. Los tiempos de congelador son por el sabor: lo que sigue congelado a −18 °C es seguro más tiempo. «Nuestros planes» es lo máximo que un plato espera en la nevera en Toquebook. Tomamos el plazo más corto, porque en casa la nevera se abre todo el día.",
               src='Tiempos: <a href="{}" rel="noopener">tabla de conservación en frío del gobierno de EE. UU.</a>, <a href="{}" rel="noopener">consejo del gobierno británico para el arroz</a>, <a href="{}" rel="noopener">Universidad de Nebraska–Lincoln para las legumbres cocidas</a>. Consultado el 25 de diciembre de 2026.',
               other="Lo que las tablas no dicen", otherp="La tabla de EE. UU. no tiene fila para la pasta, las patatas o las verduras cocidas solas. Las planificamos como el plato al que acompañan, hasta 3 días. El pescado aparece solo crudo, así que somos prudentes: 2 días en la nevera para un plato de pescado cocinado.",
               week="Un día de cocina, cinco cenas", weekl=[("Domingo", "Cocina. Las cenas de dos días van a la nevera y el resto al congelador esa misma noche."), ("Lunes y martes", "Come de la nevera. El martes por la noche pasa el siguiente recipiente del congelador a la nevera."), ("De miércoles a viernes", "Come lo que se ha descongelado por la noche. Cada noche baja el siguiente.")],
               weekp="Así ningún recipiente pasa más de dos días en la nevera antes de comerlo o congelarlo. Congelar el miércoles lo que cocinaste el domingo es el error habitual: la comida ya tiene tres días y en el congelador no rejuvenece.",
               how="Enfriar, guardar, recalentar", hows=["Mete la comida en la nevera en menos de 2 horas, el arroz en menos de 1 hora. Una olla honda sigue templada medio día: reparte la comida en recipientes bajos, 5 cm como mucho.", "Escribe el plato y el día en la tapa.", "Deja 2 cm libres en las sopas, crecen al congelarse.", "Descongela en la nevera por la noche, no en la encimera.", "Recalienta solo la ración que vas a comer, una vez, hasta 75 °C en el centro. En el microondas, remueve a la mitad.", "Si huele mal, tiene mal aspecto o no recuerdas el día, tírala. Las bacterias que hacen enfermar muchas veces no cambian el olor."],
               list="Cenas que duran toda la semana", listp="Se congelan bien de dos a tres meses. Todas tienen receta y lista de la compra.", all="Las {n} cenas para congelar", app="Deja que la app lleve la cuenta", appp="Mi semana en Toquebook pone cada recipiente en su día, dice cuáles van al congelador y te avisa para descongelar el siguiente. Gratis, sin cuenta.", open="Elegir una semana en la app gratis", crumb="Todos los menús de meal prep"),
}


def build(ctx, lang, dinners, address, freezer, app, home):
    """`dinners` = freezer dinners (id, name) best first; `freezer` = (address, how many) of the page with all of them."""
    li, t, e = ("en", "es").index(lang), T[lang], ctx["e"]
    days = lambda s: t["none"] if not s else t["day"][0] if str(s) == "1" else t["day"][1].format(s)
    fz = lambda s: t["no"] if s is None else t["mon"].format(s) if s else t["yes"]
    c = t["cols"]
    tr = "".join(f'<tr><th scope="row">{r[li]}</th><td data-l="{c[1]}">{days(r[2])}</td><td data-l="{c[2]}">{fz(r[3])}</td><td data-l="{c[3]}">{days(r[4])}</td></tr>' for r in ROWS)
    body = (f'<div class="kp"><p class="crumb"><a href="{home}">{t["crumb"]}</a></p><h1>{t["title"]}</h1><p class="lead">{t["lead"]}</p>'
            f'<table class="nut keep"><thead><tr>{"".join(f"<th>{x}</th>" for x in c)}</tr></thead><tbody>{tr}</tbody></table><p class="note">{t["note"]}</p><p class="note">{t["src"].format(CHART, UK, UNL)}</p>'
            f'<h2>{t["other"]}</h2><p>{t["otherp"]}</p><h2>{t["week"]}</h2><ul>{"".join(f"<li><b>{a}.</b> {b}</li>" for a, b in t["weekl"])}</ul><p>{t["weekp"]}</p>'
            f'<h2>{t["how"]}</h2><ol>{"".join(f"<li>{x}</li>" for x in t["hows"])}</ol>'
            f'<h2>{t["list"]}</h2><p>{t["listp"]}</p><ul>{"".join(f"<li><a href={chr(34)}{address(d)}{chr(34)}>{e(d["n"][li])}</a></li>" for d in dinners)}</ul><p><a href="{freezer[0]}">{t["all"].format(n=freezer[1])}</a></p>'
            f'<div class="cta"><h2>{t["app"]}</h2><p>{t["appp"]}</p><div class="acts"><a class="btn p" href="{app}#sets">{t["open"]}</a></div></div></div>')
    ctx["page"](URL[lang], t["title"], t["desc"], body, {"@context": "https://schema.org", "@type": "Article", "headline": t["title"], "description": t["desc"], "inLanguage": lang, "datePublished": "2026-12-25", "author": {"@type": "Organization", "name": "Toquebook"}, "citation": [CHART, UK, UNL]},
                lang, URL, ctx["og_week"](lang))
    return URL[lang]


CSS = ".kp{max-width:800px}.keep th[scope=row]{font-weight:600}.keep td{white-space:nowrap}@media(max-width:560px){.keep thead{position:absolute;clip-path:inset(50%);height:1px;overflow:hidden}.keep tr{display:block;padding:10px 0;border-bottom:1px solid var(--line)}.keep th[scope=row],.keep td{display:flex;justify-content:space-between;gap:12px;border:0!important;padding:3px 0!important;text-align:left}.keep td{white-space:normal}.keep td::before{content:attr(data-l);color:var(--muted)}}"
