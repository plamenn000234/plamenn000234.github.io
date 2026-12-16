"""Press kit page /press/ (PR plan of 14.12.2026, item 14), built by tools/build_site.py.

Facts, two ready-made descriptions, pictures and one zip for journalists and directory editors.
Numbers come from the build (tech cards), the rest is fixed text that matches the About page and
store/listing.md. Pictures are copied from store/ and tools/ into /press/; the zip holds the same files.
"""
import os, shutil, zipfile

# (file in the repo, name in /press/, what it is)
ASSETS = [
    ("store/play-icon-512-v3.png", "toquebook-icon-512.png", "App icon, 512 × 512 PNG"),
    ("store/feature-graphic-1024x500-v4.png", "toquebook-banner-1024x500.png", "Banner, 1024 × 500 PNG"),
    ("tools/fuego/fuego-og.png", "toquebook-fuego.png", "Fuego, the Toquebook mascot, PNG"),
    ("store/screenshots-v9/01_recipe.png", "toquebook-screen-recipe.png", "Screenshot: a tech card scaled for 80 guests"),
    ("store/screenshots-v9/02_cook.png", "toquebook-screen-cook-mode.png", "Screenshot: cook mode with grams on every step"),
    ("store/screenshots-v9/03_kitchen.png", "toquebook-screen-order-list.png", "Screenshot: order list for the supplier"),
    ("store/screenshots-v9/07_today.png", "toquebook-screen-today.png", "Screenshot: the shift at a glance"),
    ("tools/site-data/toquebook-tech-card-sample.pdf", "toquebook-tech-card-sample.pdf", "Sample printed tech card, PDF"),
]
ZIP = "toquebook-press-kit.zip"
PLAY = "https://play.google.com/store/apps/details?id=app.chefsheet"
CONTACT = "chef@toquebook.app"


def texts(n):
    short = (f"Toquebook is a free app for professional cooks: {n:,} tech cards in grams that scale to any number "
             "of guests, 17 kitchen tools and lessons for culinary students. It is written by a working chef, "
             "has no ads and works offline.")
    long_ = [f"Toquebook is a free library of {n:,} tech cards for professional kitchens. Each card gives exact grams, "
             "numbered steps, cooking and core temperatures, HACCP points, storage and the 14 EU allergens. Enter a "
             "guest count and every quantity rescales, from 10 to 500 portions.",
             "The app also has 17 kitchen tools, including food cost, order and prep lists, HACCP logs and an allergen "
             "matrix, and 26 training modules with 162 lessons. Teachers can open a class with a join code.",
             "It is made by a chef with ten years in hotel and banquet kitchens, where events ran up to 350 guests. "
             "Toquebook is free, has no ads, needs no account and works offline. It is on Google Play for Android, "
             "with a web version at app.toquebook.app. The interface is in English."]
    return short, long_


def build(ctx):
    page, e, out, root, n = (ctx[k] for k in ("page", "e", "out", "root", "n_rec"))
    d = os.path.join(out, "press"); os.makedirs(d, exist_ok=True)
    with zipfile.ZipFile(os.path.join(d, ZIP), "w", zipfile.ZIP_DEFLATED) as z:
        for src, name, _ in ASSETS:
            shutil.copy(os.path.join(root, src), os.path.join(d, name))
            z.write(os.path.join(root, src), name)
        short, long_ = texts(n)
        z.writestr("about-toquebook.txt", "Toquebook\n\nShort description\n" + short + "\n\nLong description\n" + "\n\n".join(long_)
                   + f"\n\nWebsite: https://toquebook.app\nGoogle Play: {PLAY}\nContact: {CONTACT}\n")
    kb = lambda f: f"{os.path.getsize(os.path.join(d, f)) // 1024 + 1:,} KB"
    facts = [("What", "A free app with tech cards and tools for professional kitchens"),
             ("Tech cards", f"{n:,}, all in grams, scaled for 10 to 500 guests"),
             ("Tools", "17, including food cost, order lists, prep lists, HACCP logs and an allergen matrix"),
             ("Learning", "26 modules, 162 lessons, classes with a join code for schools"),
             ("Made by", "A chef with ten years in hotel and banquet kitchens, banquets up to 350 guests"),
             ("Price", "Free, no ads, no account needed"),
             ("Platforms", f'Android on <a href="{PLAY}">Google Play</a>, web at <a href="https://app.toquebook.app/">app.toquebook.app</a>; no iPhone app yet'),
             ("Languages", "Interface in English; the website also in Spanish and German"),
             ("Mascot", "Fuego, a kitchen flame on a gas burner")]
    short, long_ = texts(n)
    body = ('<h1>Press kit</h1><p class="lead">Facts, text and pictures for writing about Toquebook. '
            'Use them freely in articles, reviews and directory listings.</p>'
            f'<div class="acts"><a class="btn p" href="/press/{ZIP}" download>Download the press kit ({kb(ZIP)})</a>'
            f'<a class="btn" href="mailto:{CONTACT}?subject=Press%20question%20about%20Toquebook">Write to the chef</a></div>'
            '<h2>Facts</h2><table class="pf">' + "".join(f"<tr><th>{e(k)}</th><td>{v if '<a ' in v else e(v)}</td></tr>" for k, v in facts) + "</table>"
            f'<h2>Short description</h2><p>{e(short)}</p>'
            '<h2>Long description</h2>' + "".join(f"<p>{e(p)}</p>" for p in long_) +
            '<h2>Pictures</h2><ul class="pa">' + "".join(
                f'<li><a href="/press/{name}" download>{e(what)}</a> <small>{kb(name)}</small></li>' for _, name, what in ASSETS) + "</ul>"
            f'<h2>Contact</h2><p>Questions, interviews or a test account for a class: <a href="mailto:{CONTACT}">{CONTACT}</a>. '
            'The chef who makes Toquebook answers himself. More about him on the <a href="/about/">About page</a>.</p>'
            '<style>.pf{border-collapse:collapse;width:100%;max-width:760px}.pf th,.pf td{text-align:left;vertical-align:top;padding:8px 10px;border-top:1px solid var(--line)}.pf th{width:130px;font-weight:600}'
            '.pa{list-style:none;padding-left:0}.pa li{padding:6px 0;border-top:1px solid var(--line)}.pa small{opacity:.7;margin-left:6px}</style>')
    ld = {"@context": "https://schema.org", "@type": "WebPage", "name": "Toquebook press kit", "url": "https://toquebook.app/press/",
          "about": {"@type": "SoftwareApplication", "name": "Toquebook", "applicationCategory": "FoodApplication", "operatingSystem": "Android",
                    "offers": {"@type": "Offer", "price": "0", "priceCurrency": "EUR"}, "description": short}}
    page("/press/", "Press kit | Toquebook", "Facts, descriptions, logo, screenshots and contact for writing about Toquebook, the free tech card app for professional cooks.", body, ld, "en")
    return ["/press/"]
