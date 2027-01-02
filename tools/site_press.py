"""Press kit page /press/ (PR plan of 14.12.2026, item 14; new texts 25.12.2026), built by tools/build_site.py.

Facts, two ready-made descriptions, answers, pictures and one zip for journalists and directory editors, in English and
Spanish on one page. Numbers come from the build (sets, dinners, home recipes, tech cards), the rest is fixed text that
matches the About page and store/listing-home.md. Pictures are copied from store/ and tools/ into /press/.
"""
import os, shutil, zipfile

# (files in the repo, first that exists wins; name in /press/; what it is; English text of the picture)
S = "store/screenshots-v11/"
HOME = [
    ((S + "02_year.png",), "toquebook-weeks.png", "Dinners for every week"),
    ((S + "01_set.png",), "toquebook-set.png", "One set: three dinners"),
    ((S + "03_shop.png", S + "02_shop.png"), "toquebook-shopping.png", "The shopping list"),
    ((S + "04_plan.png", S + "03_plan.png"), "toquebook-plan.png", "The cooking plan"),
    ((S + "05_week.png", S + "04_week.png"), "toquebook-week.png", "The week, day by day"),
    ((S + "06_dish.png", S + "05_dish.png"), "toquebook-recipe.png", "A home recipe"),
]
BRAND = [
    (("store/feature-graphic-home-1024x500.png",), "toquebook-banner-1024x500.png", "Banner, 1024 × 500 PNG"),
    (("store/play-icon-512-v5.png",), "toquebook-icon-512.png", "App icon, 512 × 512 PNG"),
]
CHEFS = [
    (("tools/fuego/fuego-og.png",), "toquebook-fuego.png", "Fuego, the mascot of the kitchen part, PNG"),
    (("tools/site-data/toquebook-tech-card-sample.pdf",), "toquebook-tech-card-sample.pdf", "A printed tech card, PDF"),
]
ZIP = "toquebook-press-kit.zip"
PLAY = "https://play.google.com/store/apps/details?id=app.chefsheet"
CONTACT = "chef@toquebook.app"
WEB = '<a href="https://app.toquebook.app/">app.toquebook.app</a>'


PRO = {"en": [("01_card", "A tech card in grams"), ("02_cook", "Cook mode, one step at a time"), ("03_order", "An order for a party"), ("04_allergens", "The allergens of a menu"), ("05_cost", "Food cost of a dish"), ("06_learn", "A lesson of the course")],
       "es": [("01_card", "Una ficha técnica en gramos"), ("03_order", "El pedido de un evento"), ("04_allergens", "Los alérgenos de un menú"), ("05_cost", "El food cost de un plato"), ("06_learn", "Una lección del curso")],
       "de": [("01_card", "Eine Karte mit Mengen in Gramm"), ("02_cook", "Der Kochmodus, Schritt für Schritt"), ("03_order", "Eine Bestellung für eine Feier"), ("04_allergens", "Die Allergene eines Menüs"), ("05_cost", "Der Wareneinsatz eines Gerichts"), ("06_learn", "Eine Lektion des Kurses")]}


def shot(src, alt):
    return f'<img src="{src}" alt="{alt}" loading="lazy" width="440" height="782">'


def row(lang):
    """The home screens of the app as one row of pictures, for the app page."""
    if lang == "es":
        return "".join(shot(f"/img/app/home-es/{n}.webp", a) for n, a in (("01_year", "Cenas para cada semana"), ("02_set", "Un menú: tres cenas"), ("03_shop", "La lista de la compra"), ("04_plan", "El plan de cocina"), ("05_week", "La semana, día a día"), ("06_dish", "Una receta para casa")))
    alt = {"en": [x[2] for x in HOME], "de": ["Abendessen für jede Woche", "Ein Set: drei Abendessen", "Die Einkaufsliste", "Der Kochplan", "Die Woche, Tag für Tag", "Ein Rezept für zu Hause"]}[lang]
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    return "".join(shot(f"/press/{n[:-4]}.webp", a) for (fs, n, _), a in zip(HOME, alt) if any(os.path.exists(os.path.join(root, f)) for f in fs))


def pro_row(lang):
    """The professional screens; the app speaks English and Spanish, so a German reader sees the English ones."""
    return "".join(shot(f"/img/app/pro-{'es' if lang == 'es' else 'en'}/{n}.webp", a) for n, a in PRO[lang])


def phones(lang, alt=("", ""), attr=""):
    """Two phones side by side: a ready set of dinners and its shopping list."""
    v = "es" if lang == "es" else "en"
    return '<span class="ph">' + "".join(f'<img src="/img/app/hero/{n}-{v}.webp" alt="{a}" width="560" height="901"{attr} decoding="async">' for n, a in zip(("week", "shop"), alt)) + "</span>"


def texts(n, sets, home, lessons):
    """Every word a journalist may copy, so the page and the text file in the zip can not differ."""
    d, r, r_es = 3 * sets, f"{n // 100 * 100:,}+", f"{n // 100 * 100:,}".replace(",", ".")
    en = dict(
        facts=[("What", "A free app that plans a week of dinners cooked in one session"),
               ("New in January 2027", f'<a href="/52-weeks/">{sets} weeks of dinners</a>: a set for every week of the year, with a separate order for the southern hemisphere'),
               ("Each set", "3 dinners, 1 shopping list, 1 cooking plan with timers"),
               ("In total", f"{sets} sets, {d} dinners, {home} home recipes"),
               ("Diets", "Mark what you don't eat (meat, pork, fish, dairy, gluten or any of the 14 EU allergens) and the sets change to fit"),
               ("Units", "Grams, or US cups, ounces, pounds and °F"),
               ("Library", f"{r} recipes written for professional kitchens, 18 kitchen tools, {lessons} short lessons"),
               ("Price", "Free. No ads, no subscription, no account needed"),
               ("Works on", f'Any browser at {WEB} and Android (<a href="{PLAY}">Google Play</a>). ' + "No iPhone app yet"),
               ("Offline", "Yes, after the first start"),
               ("Languages", "English and Spanish"),
               ("Made by", 'Plamen, a chef with ten years in hotel and banquet kitchens, events up to 350 guests. <a href="/about/">About the author</a>'),
               ("Contact", f'<a href="mailto:{CONTACT}">{CONTACT}</a>')],
        est="Calories, protein and allergens are calculated from the ingredients and are estimates.",
        short="Toquebook is a free meal prep app with a set of three dinners for every week of the year. Each set has one shopping list and one cooking plan, so a week of dinners is cooked in a single session. There are no ads and no account is needed.",
        long=["Toquebook plans a week of dinners around one cooking session. Every week of 2027 has its own set of three dishes, chosen for the season, with one shopping list for all of them. The cooking plan puts the steps of the three dishes in one order and times them.",
              "The app says which dinners stay in the fridge and which go to the freezer, and reminds you to thaw them. People can mark what they don't eat, change any dish or set the number of people, and the shopping list is counted again. Two phones can share one list by link.",
              f"Behind the home recipes is a library of {r} recipes written for professional kitchens. A chef can switch the app to work mode and get recipe scaling, food cost, order lists and HACCP logs.",
              "Toquebook is free on Android and in the browser. It has no ads and works offline."],
        qa=[("How does it make money?", "It doesn't at the moment. There are no ads, no subscription and nothing to buy in the app."),
            ("Do I have to cook on Sunday?", "No. You choose the cooking day and the app counts from there."),
            ("Is there an iPhone app?", "Not yet. The web version works in Safari."),
            ("Can I print a recipe or a picture in an article?", "Yes, with the name Toquebook and a link to toquebook.app.")])
    es = dict(
        facts=[("Qué es", "Una app gratuita que organiza las cenas de la semana en una sola sesión de cocina"),
               ("Novedad de enero de 2027", f'<a href="/es/52-semanas/">{sets} semanas de cenas</a>: un menú para cada semana del año, con otro orden para el hemisferio sur'),
               ("Cada menú", "3 cenas, 1 lista de la compra, 1 plan de cocina con temporizadores"),
               ("En total", f"{sets} menús, {d} cenas, {home} recetas para casa"),
               ("Dietas", "Marca lo que no comes (carne, cerdo, pescado, lácteos, gluten o cualquiera de los 14 alérgenos de la UE) y los menús se adaptan"),
               ("Biblioteca", f"Más de {r_es} recetas de cocina profesional, 17 herramientas de cocina, {lessons} lecciones cortas en inglés"),
               ("Precio", "Gratis. Sin anuncios, sin suscripción, sin cuenta"),
               ("Dónde", f'Cualquier navegador en {WEB} y Android (<a href="{PLAY}">Google Play</a>). ' + "Aún no hay app para iPhone"),
               ("Sin conexión", "Sí, después del primer inicio"),
               ("Idiomas", "Español e inglés"),
               ("Quién la hace", "Plamen, cocinero con diez años en cocinas de hotel y banquetes de hasta 350 personas"),
               ("Contacto", f'<a href="mailto:{CONTACT}">{CONTACT}</a>')],
        est="Las calorías, la proteína y los alérgenos se calculan a partir de los ingredientes y son una estimación.",
        short="Toquebook es una app gratuita de batch cooking con tres cenas para cada semana del año. Cada menú tiene una sola lista de la compra y un plan para cocinarlo todo en una sesión. No lleva anuncios ni pide cuenta.",
        long=["Toquebook organiza las cenas de la semana alrededor de una sola sesión de cocina. Cada semana de 2027 tiene su menú de tres platos de temporada y una lista de la compra para los tres. El plan de cocina pone todos los pasos en orden y los cronometra.",
              "La app dice qué cenas se quedan en la nevera y cuáles van al congelador, y avisa cuándo hay que descongelarlas. Se puede marcar lo que no se come, cambiar cualquier plato o ajustar el número de personas, y la lista se vuelve a calcular. Dos teléfonos pueden compartir la misma lista con un enlace.",
              f"Detrás de las recetas de casa hay una biblioteca de más de {r_es} recetas de cocina profesional. En el modo de trabajo hay escalado de recetas, escandallo, listas de pedido y registros APPCC.",
              "Toquebook es gratis en Android y en el navegador. No tiene anuncios y funciona sin conexión."],
        qa=[("¿Cómo gana dinero?", "De momento no gana. No hay anuncios, ni suscripción, ni nada que comprar en la app."),
            ("¿Hay que cocinar el domingo?", "No. Eliges el día de cocina y la app cuenta desde ahí."),
            ("¿Hay app para iPhone?", "Todavía no. La versión web funciona en Safari."),
            ("¿Puedo publicar una receta o una imagen?", "Sí, con el nombre Toquebook y un enlace a toquebook.app.")])
    return en, es


CSS = """<style>.pr{display:grid;grid-template-columns:minmax(0,7fr) minmax(0,5fr);gap:20px 64px;align-items:start}.pr>div{min-width:0}.pr h2,.prs h2{margin:48px 0 14px}
.pf{margin:0;border-top:1.5px solid var(--ink)}.pf div{display:grid;grid-template-columns:170px minmax(0,1fr);gap:4px 20px;padding:11px 0;border-bottom:1px solid var(--line)}.pf dt{font-weight:700}.pf dd{margin:0}
.cpy{position:relative;background:var(--ticket);padding:22px 24px;box-shadow:0 10px 22px -16px rgba(0,0,0,.4);max-width:760px}@media (prefers-color-scheme:dark){.cpy{background:var(--surface)}}.cpy p{margin:0 0 12px;max-width:68ch}.cpy .btn{margin-top:6px}
.prs{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:18px}.prs img{width:100%;height:auto;display:block}.prs a{display:block;color:var(--ink);font-weight:600;text-decoration:none}.prs span{display:block;padding-top:8px}.prs a:hover span{text-decoration:underline;text-underline-offset:4px}.prs small{display:block;font-weight:400;color:var(--muted)}
.pa{list-style:none;padding:0;border-top:1.5px solid var(--ink);max-width:760px}.pa li{border-bottom:1px solid var(--line)}.pa a{display:flex;justify-content:space-between;gap:16px;align-items:center;min-height:48px;color:var(--ink)}.pa small{color:var(--muted);white-space:nowrap}
.prb{width:100%;height:auto;display:block;margin-top:10px}.pqa{margin:0}.pqa dt{font-weight:700;margin-top:16px}.pqa dd{margin:4px 0 0;max-width:64ch}
@media(max-width:900px){.pr{grid-template-columns:minmax(0,1fr)}.prs{grid-template-columns:repeat(3,minmax(0,1fr))}}@media(max-width:620px){.pf div{grid-template-columns:1fr;gap:0}.prs{display:flex;overflow-x:auto;margin:0 -16px;padding:0 16px 8px;scroll-snap-type:x proximity}.prs li{flex:0 0 190px;scroll-snap-align:start;scroll-margin-left:16px}.cpy{margin-inline:-16px;padding:20px 16px}}</style>"""
JS = """<script>document.querySelectorAll(".cpy .btn").forEach(function(b){b.addEventListener("click",function(){tqCopy([].map.call(b.parentNode.querySelectorAll("p"),function(p){return p.textContent}).join("\\n\\n"),function(){var t=b.textContent;b.textContent=b.dataset.ok;setTimeout(function(){b.textContent=t},1600)})})})</script>"""


def build(ctx):
    page, e, out, root, n = (ctx[k] for k in ("page", "e", "out", "root", "n_rec"))
    en, es = texts(n, ctx["n_sets"], ctx["n_home"], sum(len(m["L"]) for m in ctx["learn"]["mods"]))
    plain = lambda t: __import__("re").sub(r"<[^>]+>", "", t)
    d = os.path.join(out, "press"); os.makedirs(d, exist_ok=True)
    find = lambda L: [(next(os.path.join(root, f) for f in fs if os.path.exists(os.path.join(root, f))), name, what) for fs, name, what in L if any(os.path.exists(os.path.join(root, f)) for f in fs)]
    home, brand, chefs = map(find, (HOME, BRAND, CHEFS))
    with zipfile.ZipFile(os.path.join(d, ZIP), "w", zipfile.ZIP_DEFLATED) as z:
        for src, name, _ in home + brand + chefs:
            shutil.copy(src, os.path.join(d, name)); z.write(src, name)
        for t, fn, h in ((en, "about-toquebook-en.txt", ("Facts", "Short description", "Long description", "Questions")), (es, "sobre-toquebook-es.txt", ("Datos", "Descripción breve", "Descripción larga", "Preguntas"))):
            z.writestr(fn, "Toquebook\nhttps://toquebook.app\n\n" + h[0] + "\n" + "\n".join(f"{k}: {plain(v)}" for k, v in t["facts"]) + "\n" + t["est"] + f"\n\n{h[1]}\n{t['short']}\n\n{h[2]}\n" + "\n\n".join(t["long"])
                       + f"\n\n{h[3]}\n" + "\n\n".join(f"{q}\n{a}" for q, a in t["qa"]) + f"\n\n{CONTACT}\nGoogle Play: {PLAY}\n")
    kb = lambda f: f"{os.path.getsize(os.path.join(d, f)) // 1024 + 1:,} KB"
    mb = f"{os.path.getsize(os.path.join(d, ZIP)) / 1048576:.1f} MB"
    small = {}
    try:
        from PIL import Image  # small pictures for the page; the links lead to the full PNG
        for src, name, _ in home + brand[:1]:
            im = Image.open(src).convert("RGB"); w = 440 if (src, name, _) in home else 1024
            im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS); small[name] = (name[:-4] + ".webp", *im.size); im.save(os.path.join(d, small[name][0]), quality=82, method=6)
    except ImportError:  # CI check without Pillow: plain copies under the same names
        for src, name, _ in home: shutil.copy(src, os.path.join(d, name[:-4] + ".webp"))
    img = lambda name, alt, lazy=' loading="lazy"': f'<img src="/press/{small[name][0]}" alt="{alt}" width="{small[name][1]}" height="{small[name][2]}"{lazy} decoding="async">' if name in small else ""
    facts = lambda t: '<dl class="pf">' + "".join(f"<div><dt>{k}</dt><dd>{v}</dd></div>" for k, v in t["facts"]) + f'</dl><p class="note">{t["est"]}</p>'
    cp = lambda ps, b, ok: '<div class="cpy">' + "".join(f"<p>{e(p)}</p>" for p in ps) + f'<button class="btn" type="button" data-ok="{ok}">{b}</button></div>'
    qa = lambda t: '<dl class="pqa">' + "".join(f"<dt>{q}</dt><dd>{a}</dd>" for q, a in t["qa"]) + "</dl>"
    files = lambda L: '<ul class="pa">' + "".join(f'<li><a href="/press/{name}" download>{what}<small>{kb(name)}</small></a></li>' for _, name, what in L) + "</ul>"
    body = ('<h1>Press kit</h1><p class="lead">Facts, texts and pictures for writing about Toquebook. Use them freely in articles, reviews and app lists.</p>'
            f'<div class="acts"><a class="btn p" href="/press/{ZIP}" download>Download the press kit ({mb})</a><a class="btn" href="mailto:{CONTACT}?subject=Press%20question%20about%20Toquebook">Write to the chef</a></div>'
            '<p class="ln"><a href="#es" hreflang="es" lang="es">Textos en español</a></p>'
            f'<div class="pr"><div><h2>Facts</h2>{facts(en)}</div><div><h2>Short description</h2>{cp([en["short"]], "Copy the text", "Copied")}<h2>Questions journalists ask</h2>{qa(en)}</div></div>'
            '<h2>Pictures of the app</h2><p>Each picture is 1080 × 1920. Press one to open the full size.</p><ul class="prs">' + "".join(f'<li><a href="/press/{name}">{img(name, "")}<span>{what}<small>PNG, {kb(name)}</small></span></a></li>' for _, name, what in home) + "</ul>"
            f'<h2>Long description</h2>{cp(en["long"], "Copy the text", "Copied")}'
            f"<h2>{'Banner and icon' if len(brand) > 1 else 'Icon'}</h2>{files(brand)}"
            f'<h2>For chefs</h2><p>Toquebook started as a library of tech cards for professional kitchens, and that part is still in the app. <a href="/services/">Toquebook for kitchens</a></p>{files(chefs)}'
            f'<section lang="es" id="es"><h2>Toquebook en español</h2><div class="pr"><div><h3>Datos</h3>{facts(es)}</div><div><h3>Descripción breve</h3>{cp([es["short"]], "Copiar el texto", "Copiado")}<h3>Preguntas frecuentes de la prensa</h3>{qa(es)}</div></div>'
            f'<h3>Descripción larga</h3>{cp(es["long"], "Copiar el texto", "Copiado")}</section>'
            f'<h2>Contact</h2><p>Questions, an interview or a test with your readers: <a href="mailto:{CONTACT}">{CONTACT}</a>. The chef who makes Toquebook answers himself.</p>' + CSS + JS)
    ld = {"@context": "https://schema.org", "@type": "WebPage", "name": "Toquebook press kit", "url": "https://toquebook.app/press/",
          "about": {"@type": "SoftwareApplication", "name": "Toquebook", "applicationCategory": "FoodApplication", "operatingSystem": "Android, Web",
                    "offers": {"@type": "Offer", "price": "0", "priceCurrency": "EUR"}, "description": en["short"]}}
    page("/press/", "Press kit | Toquebook", "Facts, short and long descriptions in English and Spanish, screenshots, icon and contact for writing about Toquebook, the free meal prep app.", body, ld, "en")
    return ["/press/"]
