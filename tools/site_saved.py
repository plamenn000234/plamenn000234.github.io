"""/saved/ and /es/guardados/: what the visitor kept with the Save button. The list lives in the browser (localStorage "tq-saved"), nothing is sent.
Out of the index: for a search engine the page is empty."""
PATHS = {"en": "/saved/", "es": "/es/guardados/"}
NAV = {"en": "Saved recipes", "es": "Recetas guardadas", "de": "Gespeichert (EN)"}
T = {
    "en": dict(h1="Saved recipes", lead="Recipes, weeks and tech cards you kept on this device. They also open without internet.", h="Home recipes", w="Weeks of dinners", c="Tech cards", rm="Remove {n}", gone="Removed: {n}.", undo="Put it back", off="No internet right now. These pages open without it.",
               none="Nothing here yet", nonep="Press Save on any recipe and it stays on this list, in this browser only. No account.", a=(("Choose a dinner", "/meal-prep/recipes/"), ("Search the tech cards", "/search/")),
               app="Keep them on your phone", appp="In the free app favourites sit in folders, go on a shopping or order list and work offline.", js="The list needs JavaScript."),
    "es": dict(h1="Recetas guardadas", lead="Recetas, menús y fichas que guardaste en este dispositivo. También se abren sin internet.", h="Recetas para casa", w="Semanas de cenas", c="Fichas técnicas", rm="Quitar {n}", gone="Quitada: {n}.", undo="Volver a ponerla", off="Ahora no hay internet. Estas páginas se abren sin conexión.",
               none="Aún no hay nada", nonep="Pulsa Guardar en cualquier receta y se queda en esta lista, solo en este navegador. Sin cuenta.", a=(("Elegir una cena", "/es/meal-prep/recetas/"), ("Ver las fichas técnicas", "/es/recetas/")),
               app="Llévalas en el móvil", appp="En la app gratis los favoritos van en carpetas, pasan a una lista de la compra o de pedido y funcionan sin conexión.", js="La lista necesita JavaScript."),
}


def build(page, buttons, noindex):
    for lang, t in T.items():
        noindex.add(PATHS[lang])
        sec = "".join(f'<section data-k="{k}" hidden><h2>{t[k]}</h2><ul class="dsh"></ul></section>' for k in "hwc")
        page(PATHS[lang], t["h1"] + " | Toquebook", t["lead"],
             f'<h1>{t["h1"]}</h1><p class="lead">{t["lead"]}</p><noscript><p>{t["js"]}</p></noscript>'
             f'<div id="sv" data-rm="{t["rm"]}" data-gone="{t["gone"]}" data-undo="{t["undo"]}" data-off="{t["off"]}">{sec}<div class="sv0" hidden><img src="/img/big/pot.webp" alt="" width="200" height="200"><div><h2>{t["none"]}</h2><p>{t["nonep"]}</p><div class="acts"><a class="btn p" href="{t["a"][0][1]}">{t["a"][0][0]}</a><a class="btn" href="{t["a"][1][1]}">{t["a"][1][0]}</a></div></div></div></div>'
             f'<div class="cta"><h2>{t["app"]}</h2><p>{t["appp"]}</p>{buttons(lang=lang, medium="saved")}</div><script src="/saved.js" defer></script>', None, lang, PATHS)
