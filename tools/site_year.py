"""52 weeks of dinners: /52-weeks/ and /es/52-semanas/. One ready set for every week of the year, as tickets on twelve rails,
with a calendar a phone can subscribe to (.ics) and a sheet for the fridge door (print).

The order comes from tools/sets/year.json: {"year": 2027, "north": [52 set ids], "south": [...], "why": {"13": ["Easter week", "Semana de Pascua"]},
"whyNorth": {...}, "whySouth": {...}}. Position 0 is ISO week 1 (Monday 4 January 2027); why = both halves of the world.
Set texts come from tools/site-data/sets.json, like the set pages. The page is built for the north; pass/year.js moves the tickets for the south."""
import datetime, html, json, os
from urllib.parse import quote

import site_sets as SE

e = html.escape
PATH = {"en": "/52-weeks/", "es": "/es/52-semanas/"}
ICS = {"en": ("dinners.ics", "dinners-south.ics"), "es": ("cenas.ics", "cenas-sur.ics")}
MON = {"en": ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
       "es": ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"]}
T = {"en": dict(nav="52 weeks of dinners", wk="Week {w}", title="52 weeks of dinners: a meal plan for every week of {y}",
                desc="A meal plan for every week of {y}: three dinners, one shopping list and one cooking plan a week. Subscribe in your phone calendar or print the year.",
                h1="52 weeks of dinners", lead="Every week of {y} has three dinners, one shopping list and one Sunday in the kitchen. Start with this week: no week depends on the one before.",
                go="Go to this week", cal="Put it in my calendar", half="Seasons for", n="Northern hemisphere", s="Southern hemisphere", now="This week", months="Months",
                ch="The year in your phone calendar", cp="Subscribe once. Every weekend your calendar shows what to cook for the week ahead, with the shopping list for two people and a link to the plan. When we correct a recipe, your calendar updates by itself.",
                c1="Subscribe on iPhone or Mac", c2="Add to Google Calendar", c3="Download the file", c4="Google adds calendars by link only in a browser on a computer. After that it shows on your Android phone too.",
                ph="A sheet for the fridge door", pp="The whole year on two pages: the dates, the name of the week and its three dinners.", pb="Print the year",
                hh="How the year is put together", hp=["Soups, stews and oven dishes stand in the cold months, salads, grills and one-pan dinners in the warm ones. That is why the year has two orders, one for each hemisphere.",
                    "Every week holds three dishes in four portions: five dinners and a lunch for two people. The page of the week counts the amounts for four, six or eight.",
                    "The portions for Monday and Tuesday stay in the fridge. The rest goes into the freezer on the cooking day, and each recipe says how to reheat it."],
                other="Pick a week another way", all="All weeks in one list", single="Single recipes for home", app="Open the year in the free app",
                ev="Shop and cook: {n}", ed="{wk}, {d}. {x}.", el="Shopping list for two people", eu="Recipes and cooking plan", nm="52 weeks of dinners", og="A dinner plan for every week of {y}"),
     "es": dict(nav="52 semanas de cenas", wk="Semana {w}", title="52 semanas de cenas: un menú para cada semana de {y}",
                desc="Un menú para cada semana de {y}: tres cenas, una lista de la compra y un plan de cocina por semana. Suscríbete en el calendario del móvil o imprime el año.",
                h1="52 semanas de cenas", lead="Cada semana de {y} tiene tres cenas, una lista de la compra y un domingo en la cocina. Empieza por esta: ninguna semana depende de la anterior.",
                go="Ir a esta semana", cal="Ponerlo en mi calendario", half="Estaciones del", n="Hemisferio norte", s="Hemisferio sur", now="Esta semana", months="Meses",
                ch="El año en el calendario del móvil", cp="Suscríbete una vez. Cada fin de semana tu calendario muestra qué cocinar para la semana siguiente, con la lista de la compra para dos personas y un enlace al plan. Cuando corregimos una receta, tu calendario se actualiza solo.",
                c1="Suscribirse en iPhone o Mac", c2="Añadir a Google Calendar", c3="Descargar el archivo", c4="Google añade calendarios por enlace solo en el navegador de un ordenador. Después se ve también en tu móvil Android.",
                ph="Una hoja para la nevera", pp="Todo el año en dos páginas: las fechas, el nombre de la semana y sus tres cenas.", pb="Imprimir el año",
                hh="Cómo está pensado el año", hp=["Las sopas, los guisos y los platos de horno van en los meses fríos; las ensaladas, la plancha y las cenas de una sola sartén, en los cálidos. Por eso el año tiene dos órdenes, uno para cada hemisferio.",
                    "Cada semana son tres platos de cuatro raciones: cinco cenas y un almuerzo para dos personas. La página de la semana calcula las cantidades para cuatro, seis u ocho.",
                    "Las raciones del lunes y el martes se quedan en la nevera. El resto va al congelador el mismo día, y cada receta dice cómo recalentarlo."],
                other="Elegir una semana de otra forma", all="Todas las semanas en una lista", single="Recetas sueltas para casa", app="Abrir el año en la app gratis",
                ev="Comprar y cocinar: {n}", ed="{wk}, {d}. {x}.", el="Lista de la compra para dos personas", eu="Recetas y plan de cocina", nm="52 semanas de cenas", og="Un menú para cada semana de {y}")}


def now_week(d=None):
    """The ISO week of today; week 53 (it exists in 2026) already shows week 1."""
    w = (d or datetime.date.today()).isocalendar()[1]
    return w if w <= 52 else 1


def load(root, sets):
    y = json.load(open(os.path.join(root, "tools/sets/year.json"), encoding="utf-8")); ids = [s["id"] for s in sets]
    for k in ("north", "south"):
        bad = [i for i in y[k] if i not in ids]
        if bad or len(y[k]) != 52: raise SystemExit(f"year.json {k}: {len(y[k])} weeks, unknown sets {bad}. Run tools/build_sets.py and tools/export_site_data.mjs")
    return y


def span(a, lang, short=True):
    """4–10 Jan and 29 Mar–4 Apr on a ticket, 4 to 10 January in a sentence."""
    b = a + datetime.timedelta(days=6); m = lambda d: MON[lang][d.month - 1][:3] if short else MON[lang][d.month - 1]
    if short: return f"{a.day}–{b.day} {m(b)}" if a.month == b.month else f"{a.day} {m(a)}–{b.day} {m(b)}"
    to, de = (" to ", " ") if lang == "en" else (" al ", " de ")
    return (f"{a.day}" if a.month == b.month else f"{a.day}{de}{m(a)}") + f"{to}{b.day}{de}{m(b)}"


def pictures(order, by):
    """One engraving for a week: of its three dishes, the one seen the least so far, so neighbours do not repeat it."""
    seen, out = [], {}
    for i in order:
        a = min((d["art"] for d in by[i]["dishes"]), key=lambda x: (x in seen[-6:], seen.count(x)))
        seen.append(a); out[i] = a
    return out


def ics(ctx, y, by, half, lang):
    """RFC 5545: one all-day event for every weekend (shop on Saturday, cook on Sunday), lines folded at 75 bytes."""
    t, li = T[lang], ("en", "es").index(lang); q = lambda x: x.replace("\\", "\\\\").replace(";", "\\;").replace(",", "\\,").replace("\n", "\\n")
    out = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Toquebook//52 weeks//" + lang.upper(), "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "X-WR-CALNAME:" + q(t["nm"]), "NAME:" + q(t["nm"]),
           "REFRESH-INTERVAL;VALUE=DURATION:P7D", "X-PUBLISHED-TTL:P7D"]
    for w, i in enumerate(y[half], 1):
        s = by[i]; a = datetime.date.fromisocalendar(y["year"], w, 1); u = f'{ctx["base"]}{SE.PATH[lang]}{s["id"]}/'
        buy = "\n".join(f'- {x["n"][li]}: {x["b"][li]}' for xs in s["shop"] for x in xs)
        txt = t["ed"].format(wk=t["wk"].format(w=w), d=span(a, lang, False), x=", ".join(d["n"][li] for d in s["dishes"])) + f'\n\n{t["eu"]}: {u}\n\n{t["el"]}:\n{buy}'
        out += ["BEGIN:VEVENT", f'UID:{y["year"]}-w{w:02d}-{half}-{lang}@toquebook.app', "DTSTAMP:20261225T000000Z", f'DTSTART;VALUE=DATE:{a - datetime.timedelta(days=2):%Y%m%d}', f"DTEND;VALUE=DATE:{a:%Y%m%d}",
                "SUMMARY:" + q(t["ev"].format(n=s["n"][li])), "DESCRIPTION:" + q(txt), "URL:" + u, "TRANSP:TRANSPARENT", "END:VEVENT"]
    lines = []
    for x in out + ["END:VCALENDAR"]:
        b, first = x.encode(), True
        while b:
            n = min(len(b), 75 if first else 74)
            while n < len(b) and b[n] & 0xC0 == 0x80: n -= 1  # never inside a letter
            lines.append((b"" if first else b" ") + b[:n]); b, first = b[n:], False
    return b"\r\n".join(lines) + b"\r\n"


def build(ctx, sets):
    y = load(ctx["root"], sets); by = {s["id"]: s for s in sets}; art = pictures(y["north"], by); urls = []; yr = y["year"]; host = ctx["base"].split("//")[1]
    for li, lang in enumerate(("en", "es")):
        t, p = T[lang], PATH[lang]; f = lambda k: t[k].format(y=yr); os.makedirs(ctx["out"] + p, exist_ok=True)
        for k, half in enumerate(("north", "south")): open(ctx["out"] + p + ICS[lang][k], "wb").write(ics(ctx, y, by, half, lang))
        months = [[] for _ in range(12)]
        for w, i in enumerate(y["north"], 1):
            s = by[i]; a = datetime.date.fromisocalendar(yr, w, 1); why = y["why"].get(str(w)); wn = why or y.get("whyNorth", {}).get(str(w))
            months[(a + datetime.timedelta(days=3)).month - 1].append(  # the month that holds the Thursday, as ISO weeks belong to years
                f'<li id="w{w}"><p class="yh"><b>{t["wk"].format(w=w)}</b><span>{span(a, lang)}</span></p>'
                f'<a href="{SE.PATH[lang]}{s["id"]}/" data-s="{s["id"]}"><img src="/img/dish/{art[i]}.webp" alt="" width="128" height="128" loading="lazy" decoding="async"><b>{e(s["n"][li])}</b><small>{"".join(f"<span>{e(d['n'][li])}</span>" for d in s["dishes"])}</small></a>'
                f'<p class="yw"{"" if wn else " hidden"}>{e(wn[li]) if wn else ""}</p></li>')
        cap = lambda m: m[0].upper() + m[1:]
        body = "".join(f'<section class="ym" id="m{m + 1}"><h2>{cap(MON[lang][m])}</h2><div><div class="rl"></div><ul>{"".join(x)}</ul></div></section>' for m, x in enumerate(months))
        data = json.dumps(dict(year=yr, north=y["north"], south=y["south"], wn={k: v[li] for k, v in {**y.get("whyNorth", {}), **y["why"]}.items()}, ws={k: v[li] for k, v in {**y.get("whySouth", {}), **y["why"]}.items()}, now=t["now"]), ensure_ascii=False, separators=(",", ":"))
        cal = lambda k: (f"webcal://{host}{p}{ICS[lang][k]}", "https://calendar.google.com/calendar/r?cid=" + quote(f"webcal://{host}{p}{ICS[lang][k]}", safe=""), p + ICS[lang][k])
        btn = "".join(f'<a class="btn{" p" if k == 0 else ""}" href="{e(cal(0)[k])}" data-n="{e(cal(0)[k])}" data-sh="{e(cal(1)[k])}"{" download" if k == 2 else ""}{" rel=noopener" if k == 1 else ""}>{t["c" + str(k + 1)]}</a>' for k in range(3))
        og = ctx["poster"] and f"og-site/year-{lang}.jpg"
        if og: ctx["poster"].week(os.path.join(ctx["out"], og), t["h1"], f("og"), [(by[y["north"][w]]["n"][li], by[y["north"][w]]["dishes"][0]["art"]) for w in (1, 22, 40)])
        ctx["page"](p, f("title"), f("desc"),
            f'<div class="pass only yp bleed"><div class="wall"><div class="w yhd"><div><h1>{t["h1"]}</h1><p class="lead">{f("lead")}</p></div><div class="acts"><a class="btn p" href="#w{now_week() if datetime.date.today().isocalendar()[0] == yr else 1}" data-now>{t["go"]}</a><a class="btn" href="#calendar">{t["cal"]}</a></div>'
            f'<div class="yhalf np" role="group" aria-label="{t["half"]}"><span>{t["half"]}</span><button type="button" value="north" aria-pressed="true">{t["n"]}</button><button type="button" value="south" aria-pressed="false">{t["s"]}</button></div></div></div></div>'
            f'<nav class="ybar bleed" aria-label="{t["months"]}"><div class="w">{"".join(f"""<a href="#m{m + 1}">{cap(MON[lang][m][:3])}</a>""" for m in range(12))}</div></nav>'
            f'<div class="yr">{body}</div>'
            f'<div class="ycal np" id="calendar"><section><h2>{t["ch"]}</h2><p>{t["cp"]}</p><div class="acts">{btn}</div><p class="note">{t["c4"]}</p></section>'
            f'<section><h2>{t["ph"]}</h2><p>{t["pp"]}</p><div class="acts"><button class="btn" type="button" onclick="print()">{t["pb"]}</button></div></section></div>'
            f'<div class="np"><h2>{t["hh"]}</h2><div class="yhow">{"".join(f"<p>{x}</p>" for x in t["hp"])}</div><h2>{t["other"]}</h2>{SE.hub_links(lang)}<p class="ln"><a href="{SE.PATH[lang]}">{t["all"]}</a><a href="{SE.HR.PATHS[lang]}">{t["single"]}</a><a href="{SE.APP}#year">{t["app"]}</a></p></div>'
            f'<script type="application/json" id="yj">{data}</script><script src="/year.js" defer></script>',
            {"@context": "https://schema.org", "@type": "ItemList", "name": t["h1"], "numberOfItems": 52, "itemListElement": [{"@type": "ListItem", "position": w, "name": f'{t["wk"].format(w=w)}: {by[i]["n"][li]}', "url": f'{ctx["base"]}{SE.PATH[lang]}{i}/'} for w, i in enumerate(y["north"], 1)]},
            lang, PATH, og and f'{ctx["base"]}/{og}')
        urls.append(p)
    return urls
