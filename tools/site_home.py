"""One page for every home recipe on the website: /meal-prep/recipes/<name>/ and /es/meal-prep/recetas/<nombre>/, and a page that lists them.
The set pages (site_sets.py) show the week; a search for "beef goulash meal prep" needs the dish alone, with how long it keeps.
Text: tools/site-data/sets.json and home-more.json, written by tools/export_site_data.mjs from the app's own recipes."""
import html, json, os, re

APP = "https://app.toquebook.app/"
PUBLISHED = "2026-12-25"  # the home recipes went on the site
PATHS = {"en": "/meal-prep/recipes/", "es": "/es/meal-prep/recetas/"}
WEEK = {"en": "/meal-prep/", "es": "/es/meal-prep/"}
AL_ES = ["Gluten", "Crustáceos", "Huevos", "Pescado", "Cacahuetes", "Soja", "Leche", "Frutos secos", "Apio", "Mostaza", "Sésamo", "Sulfitos", "Altramuces", "Moluscos"]
GROUPS = ["chicken", "beef", "pork", "fish", "vegan", "veg"]
MEAT = [("chicken", r"\b(chicken|turkey)\b"), ("beef", r"\b(beef|lamb|veal)\b"), ("pork", r"\b(pork|bacon|ham|chorizo|sausages?)\b"), ("fish", r"\b(salmon|haddock|cod|prawns|fish)\b")]
T = {
    "en": dict(all="All {n} home recipes", weeks="All meal prep sets", h1="Meal prep recipes: {n} dishes that keep", title="Meal prep recipes: {n} dishes that keep | Toquebook",
               desc="{n} home recipes to cook ahead: dinners, breakfasts and something sweet, with grams, spoons, protein, calories and how long each one keeps.",
               lead="Every dish here can be cooked ahead. The page of a dish says how many days it keeps in the fridge, whether it freezes and how to reheat it. Amounts are for 4 portions, in spoons and grams.",
               g=dict(chicken="Chicken and turkey", beef="Beef and lamb", pork="Pork", fish="Fish and seafood", vegan="Vegan dinners", veg="Meat-free dinners", b="Breakfasts", s="Something sweet"),
               t="{n}: meal prep recipe", d="{q} {m}, {a} hands-on, {k} kcal and {p} g of protein a portion.", w=" With {i}.",
               lead1="{m} from start to finish, {a} hands-on. One of the 4 portions has {k} kcal and {p} g of protein.",
               ing="Ingredients for 4", how="Method", eve="On the evening", eve2="To serve", serve="Serve with", keep="How it keeps", fr="Fridge", fz="Freezer", re="Reheat", two="Two days at 5 °C or colder", days="{n} days at 5 °C or colder", mon="{m} months at −18 °C", mon1="1 month at −18 °C",
               nofz="Not this one: eat it within the days above", no2="We keep this one for the fridge only", ret="Once, to 75 °C all through", cool="Cool it within 2 hours, in shallow boxes.", store="Storage",
               nut="In one portion", nc=["Calories", "Protein", "Fat", "Carbohydrate"], nn="An estimate from the ingredients, without the side dish.", al="Allergens", none="none of the 14", lab="Check the labels of what you buy.",
               card="The professional tech card of this dish, with every gram", week="Part of a week", like="More that uses the same food", app="Put this dish into your week", appb="Open the recipe in the free app", cook="Cook mode", por="Portions", segn="The times in the method are for 4 portions. For 6 or 8 take a wider pot and add a few minutes.", print="Print the recipe", appn="The free app writes one shopping list for all your dinners and reminds you what to thaw.",
               fx=("Start to finish", "Hands-on", "One portion", "Protein", "Fridge", "Freezer"), fk="Keeps", fd="{n} days", sub="If you do not have it", subp="What to use instead, and how much of it.", brings="Brings in: {a}.", sharet="Share", shared="Link copied", slist="Send the list",
               src="Written from a Toquebook tech card in plain words.", cat=dict(b="Breakfast", s="Dessert", d="Dinner"), yl="4 portions", act="hands-on", pp="g of protein a portion", ff="Freezes for {f}", kw="meal prep, make ahead", qf="Keeps two days in the fridge and {f} in the freezer.", q2="Keeps two days in the fridge.", qd="Keeps {n} days.", mo="{m} months", mo1="1 month"),
    "es": dict(all="Las {n} recetas de casa", weeks="Todos los menús", h1="Recetas de meal prep: {n} platos que aguantan", title="Recetas de meal prep: {n} platos que aguantan | Toquebook",
               desc="{n} recetas para cocinar con antelación: cenas, desayunos y algo dulce, con gramos, cucharadas, proteína, calorías y cuánto aguanta cada una.",
               lead="Todos estos platos se pueden cocinar con antelación. La página de cada plato dice cuántos días aguanta en la nevera, si se congela y cómo recalentarlo. Las cantidades son para 4 raciones, en cucharadas y gramos.",
               g=dict(chicken="Pollo y pavo", beef="Ternera y cordero", pork="Cerdo", fish="Pescado y marisco", vegan="Cenas veganas", veg="Cenas sin carne", b="Desayunos", s="Algo dulce"),
               t="{n}: receta de meal prep", d="{q} {m}, {a} de trabajo activo, {k} kcal y {p} g de proteína por ración.", w=" Con {i}.",
               lead1="{m} de principio a fin, {a} de trabajo activo. Una de las 4 raciones tiene {k} kcal y {p} g de proteína.",
               ing="Ingredientes para 4", how="Preparación", eve="Por la noche", eve2="Para servir", serve="Servir con", keep="Cómo se conserva", fr="Nevera", fz="Congelador", re="Recalentar", two="Dos días a 5 °C o menos", days="{n} días a 5 °C o menos", mon="{m} meses a −18 °C", mon1="1 mes a −18 °C",
               nofz="Este no: cómelo en los días de arriba", no2="Este plato lo dejamos solo para la nevera", ret="Una sola vez, a 75 °C en el centro", cool="Enfríalo en menos de 2 horas, en recipientes bajos.", store="Conservación",
               nut="En una ración", nc=["Calorías", "Proteína", "Grasa", "Hidratos de carbono"], nn="Es una estimación según los ingredientes, sin la guarnición.", al="Alérgenos", none="ninguno de los 14", lab="Revisa las etiquetas de lo que compras.",
               card="La ficha técnica profesional de este plato, con cada gramo", week="Parte de una semana", like="Más platos con los mismos productos", app="Pon este plato en tu semana", appb="Abrir la receta en la app gratis", cook="Modo cocina", por="Raciones", segn="Los tiempos de la preparación son para 4 raciones. Para 6 u 8 usa una olla más ancha y añade unos minutos.", print="Imprimir la receta", appn="La app gratis escribe una sola lista de la compra para todas tus cenas y te recuerda qué descongelar.",
               fx=("De principio a fin", "Trabajo activo", "Una ración", "Proteína", "Nevera", "Congelador"), fk="Aguanta", fd="{n} días", sub="Si te falta algo", subp="Qué usar en su lugar y cuánto.", brings="Añade: {a}.", sharet="Compartir", shared="Enlace copiado", slist="Enviar la lista",
               src="Escrito a partir de una ficha técnica de Toquebook, en palabras sencillas.", cat=dict(b="Desayuno", s="Postre", d="Cena"), yl="4 raciones", act="de trabajo activo", pp="g de proteína por ración", ff="Aguanta {f} en el congelador", kw="meal prep, batch cooking, cocinar con antelación", qf="Aguanta dos días en la nevera y {f} en el congelador.", q2="Aguanta dos días en la nevera.", qd="Aguanta {n} días.", mo="{m} meses", mo1="1 mes"),
}


def mins(m):
    """Rounded to 5 minutes, as in the app."""
    h, r = divmod(5 * round(m / 5), 60)
    return " ".join(x for x in (f"{h} h" if h else "", f"{r} min" if r else "") if x)


def address(ctx, d, lang):
    return f'{PATHS[lang]}{ctx["slug"](d["n"][0 if lang == "en" else 1])}/'


def words(d):
    """The main products of a dish, for "more that uses the same food": no spices, oil or stock, no onion and garlic."""
    return {re.sub(r"(es|s)$", "", x["n"][0].lower().split(",")[0]) for x in d["i"] if not x["home"] and not re.search(r"stock|onion|garlic|carrot|butter$|tomato paste|bunch|celery", x["n"][0], re.I)}


def tonight(dishes, n=8, top=45):
    """Quick dinners for the home page: one from each kind of food in turn, the shortest first, no two with the same drawing."""
    kinds = {}
    for d in sorted((d for d in dishes if d["min"] <= top and not d.get("c")), key=lambda d: (d["min"], d["n"][0])): kinds.setdefault(group(d), []).append(d)
    out = []
    while len(out) < n and any(kinds.values()):
        for k in list(kinds):
            while kinds[k]:
                d = kinds[k].pop(0)
                if d["art"] not in {x["art"] for x in out}: out.append(d); break
    return out[:n]


def group(d):
    """The heading a dinner stands under: by the meat or fish there is most of. Stock, pâté and fish sauce do not count."""
    if d["dt"]: return "vegan" if d["dt"] == 2 else "veg"
    got = [(x["g"], k) for x in d["i"] for k, rx in MEAT if re.search(rx, x["n"][0].lower()) and not re.search(r"stock|sauce|pâté", x["n"][0].lower())]
    # an onion soup on beef stock is not meat-free
    return max(got)[1] if got else next((k for x in d["i"] for k, rx in MEAT if re.search(rx, x["n"][0].lower())), "veg")


def fridge(d, t):
    n = round(d.get("kp", 48) / 24)
    return t["two"] if n == 2 else t["days"].format(n=n)


def brand(title):
    """Google cuts a title after about 60 letters, so the name of the site goes on only where it fits."""
    return title + " | Toquebook" if len(title) <= 50 else title


def describe(t, f, food):
    """The description for Google: how long it keeps and the numbers first, then as many products as fit in 158 letters."""
    d = t["d"].format(**f)
    for n in range(min(len(food), 6), 1, -1):
        w = t["w"].format(i=", ".join(food[:n]))
        if len(d + w) <= 158: return d + w
    return d


HOME = {}


def from_card(rid, lang, slug, root):
    """The line on a professional tech card that leads to the same dish for 4 at home."""
    if not HOME:
        for f in ("sets.json", "home-more.json"):
            for x in json.load(open(os.path.join(root, "tools/site-data", f), encoding="utf-8")):
                for d in x.get("dishes", [x]): HOME[d["id"]] = d
    d = HOME.get(rid)
    if not d: return ""
    n = html.escape(d["n"][0 if lang == "en" else 1]); u = address({"slug": slug}, d, lang)
    return (f'<p class="ath np">Cooking at home? <a href="{u}">{n} for 4, in plain words</a></p>' if lang == "en"
            else f'<p class="ath np">¿Cocinas en casa? <a href="{u}">{n} para 4, en palabras sencillas</a></p>')


FT = {"en": dict(ph="What is in the fridge?", lab="Search by food", st="{n} of {a}", no="Nothing fits all of that. Take one filter off.", clr="Clear",
                 k=dict(m45="Up to 45 min", m60="Up to an hour", m90="Up to 1½ hours", veg="Meat-free", vegan="Vegan", fish="With fish", gf="Without gluten", df="Without dairy", p25="25 g of protein or more", fz="Can be frozen")),
      "es": dict(ph="¿Qué hay en la nevera?", lab="Buscar por producto", st="{n} de {a}", no="Nada cumple todo eso. Quita un filtro.", clr="Borrar",
                 k=dict(m45="Hasta 45 min", m60="Hasta una hora", m90="Hasta 1 h 30 min", veg="Sin carne", vegan="Vegano", fish="Con pescado", gf="Sin gluten", df="Sin lácteos", p25="25 g de proteína o más", fz="Se puede congelar"))}


def filters(lang, keys):
    """A search field and buttons over a list; pass/list.js hides what does not fit, so no new pages are needed."""
    t = FT[lang]
    return (f'<div class="flt np" role="search"><input type="search" class="cf" placeholder="{t["ph"]}" aria-label="{t["lab"]}" autocomplete="off"><div class="flk">'
            + "".join(f'<button type="button" value="{k}" aria-pressed="false">{t["k"][k]}</button>' for k in keys)
            + f'<span role="status" data-t="{t["st"]}"></span><button type="button" class="flx">{t["clr"]}</button></div><p class="fl0" hidden>{t["no"]}</p></div>')


def marks(ds, m):
    """What a dish (or all dishes of a week) can be filtered by."""
    al = lambda n: all(n not in d["al"] for d in ds)
    return " ".join(k for k, on in (("m45", m <= 45), ("m60", m <= 60), ("m90", m <= 90), ("veg", all(d["dt"] >= 1 for d in ds)), ("vegan", all(d["dt"] == 2 for d in ds)), ("fish", any({4, 2, 14} & set(d["al"]) and re.search(MEAT[3][1], " ".join(x["n"][0].lower() for x in d["i"])) for d in ds)),
                                    ("gf", al(1)), ("df", al(7)), ("p25", sum(d["nu"][0] for d in ds) / len(ds) >= 25), ("fz", all(d["fz"] for d in ds))) if on)


def food(ds, li):
    return html.escape(" ".join(dict.fromkeys(x["n"][li].split(",")[0].split(" (")[0].lower() for d in ds for x in d["i"] if not x["home"])))


def seg(base, label, people=0):
    """The number of portions (or people) as four buttons; cook.js counts the amounts. base: what the page is written for."""
    return (f'<div class="segr np"><span>{label}</span><div class="seg" role="group" aria-label="{label}" data-base="{base}"{" data-keep" if people else ""}>'
            + "".join(f'<button type="button" value="{v}" aria-pressed="{"true" if v == base else "false"}">{v}</button>' for v in (2, 4, 6, 8)) + "</div></div>")


# grams or cups, ounces and °F: only on the English pages, us.js does the counting
MEASURES = ('<div class="segr np nu"><span>Measures</span><div class="seg" role="group" aria-label="Measures"><button type="button" value="g" aria-pressed="true">Grams</button>'
            '<button type="button" value="us" aria-pressed="false">US cups</button></div></div>')


def save_button(art, line, kind, lang, cls="btn"):
    """Keeps the page on this device: cook.js puts it on the list /saved/ and stores a copy for the times without internet."""
    d = html.escape(json.dumps(dict(i=art, m=line, k=kind), ensure_ascii=False, separators=(",", ":")))
    return f'<button class="{cls} sv" type="button" aria-pressed="false" data-save="{d}"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6 3.5h12v17l-6-4.6-6 4.6z"/></svg><span>{"Save" if lang == "en" else "Guardar"}</span></button>'


SUBS = []
def instead(ctx, d, lang, al):
    """What to use in place of a product the cook does not have (app/src/core/subs.ts). Only what keeps the dish what it is:
    nothing with meat in a meat-free dish, nothing from an animal in a vegan one; a new allergen is named."""
    li, t, e = 0 if lang == "en" else 1, T[lang], ctx["e"]
    if not SUBS:
        for x in json.load(open(os.path.join(ctx["root"], "tools/site-data/subs.json"), encoding="utf-8")): SUBS.append((re.compile(x["re"], re.I), x["o"]))
    out, seen = "", set()
    for x in d["i"]:
        k = next((i for i, (rx, _) in enumerate(SUBS) if rx.search(x["n"][0])), None)
        if k is None or k in seen: continue
        seen.add(k); ps = ""
        for o in SUBS[k][1]:
            new, m = (o[2] if len(o) > 2 else []), (o[3] if len(o) > 3 else "")
            if d["dt"] >= 1 and (set(m) & set("pblcf") or {2, 4, 14} & set(new)): continue
            if d["dt"] == 2 and ("w" in m or {3, 7} & set(new)): continue
            add = [al[a - 1] for a in new if a not in d["al"]]
            ps += f'<p>{e(o[li])}{" " + e(t["brings"].format(a=", ".join(add))) if add else ""}</p>'
        if ps: out += f'<details><summary>{e(x["n"][li].split(",")[0].split(" (")[0])}</summary>{ps}</details>'
    return f'<h2>{t["sub"]}</h2><p class="note">{t["subp"]}</p><div class="sb">{out}</div>' if out else ""


def build(ctx, sets):
    e, page, urls = ctx["e"], ctx["page"], []
    more = json.load(open(os.path.join(ctx["root"], "tools/site-data/home-more.json"), encoding="utf-8"))
    home = {}
    for s in sets:
        for d in s["dishes"]: home.setdefault(d["id"], (d, []))[1].append(s)
    for d in more: home[d["id"]] = (d, [])
    n = len(home); alld = [d for d, _ in home.values()]
    for li, lang in enumerate(("en", "es")):
        t, al = T[lang], (ctx["alg"] if lang == "en" else AL_ES)
        seen = {}
        for d in alld:
            u = address(ctx, d, lang)
            if u in seen: raise SystemExit(f"site_home: {u} is the address of {seen[u]} and {d['k']}")
            seen[u] = d["k"]
        row = lambda d: (f'<li><a href="{address(ctx, d, lang)}"><img src="/img/dish/{d["art"]}.webp" alt="" width="64" height="64" loading="lazy" decoding="async"><span><b>{e(d["n"][li])}</b><small>{mins(d["min"])}, {d["nu"][3]} kcal, {d["nu"][0]} g {"protein" if li == 0 else "proteína"}</small></span></a></li>')
        # the list of all of them
        blocks = ""; full = lambda d: row(d).replace("<li>", f'<li data-f="{marks([d], d["min"])}" data-q="{food([d], li)}">', 1)
        for k in GROUPS:
            here = [d for d in alld if not d.get("c") and group(d) == k]
            blocks += f'<section data-grp id="g-{k}"><h2>{t["g"][k]}</h2><ul class="hl">{"".join(map(full, sorted(here, key=lambda d: d["n"][li])))}</ul></section>'
        for k in "bs": blocks += f'<section data-grp id="g-{k}"><h2>{t["g"][k]}</h2><ul class="hl">{"".join(full(d) for d in more if d.get("c") == k)}</ul></section>'
        page(PATHS[lang], t["title"].format(n=n), t["desc"].format(n=n), f'<p class="crumb"><a href="{WEEK[lang]}">{t["weeks"]}</a></p><h1>{t["h1"].format(n=n)}</h1><p class="lead">{t["lead"]}</p>{filters(lang, ("m45", "m60", "veg", "vegan", "gf", "df", "p25", "fz"))}<nav class="wbar np" aria-label="{"Kinds of dish" if li == 0 else "Tipos de plato"}">{"".join(f"<a href='#g-{k}'>{x}</a>" for k, x in re.findall(r'id="g-([^"]+)"><h2>([^<]+)', blocks))}</nav>{blocks}<p class="note">{t["nn"]} {t["src"]}</p><script src="/list.js" defer></script>',
             {"@context": "https://schema.org", "@type": "ItemList", "numberOfItems": n, "itemListElement": [{"@type": "ListItem", "position": i + 1, "name": d["n"][li], "url": ctx["base"] + address(ctx, d, lang)} for i, d in enumerate(alld)]},
             lang, PATHS, ctx["og_week"](lang))
        urls.append(PATHS[lang])
        for d, ins in home.values():
            u, name, nu = address(ctx, d, lang), d["n"][li], d["nu"]
            room = d["l"] and re.search(r"room temperature", d["l"][0]); warm = not d.get("c"); fm = round(d["fz"] / 30)
            amt = lambda x: e(x["a"][li] or f'{x["g"]} g') + (f' <small>({round(x["g2"])} g)</small>' if x["a"][li] and x["g2"] >= 1 else "")
            keep = [(t["store"], e(d["l"][li]))] if room else [(t["fr"], fridge(d, t))]
            keep.append((t["fz"], (t["mon"].format(m=fm) if fm > 1 else t["mon1"]) if d["fz"] else t["no2"] if warm else t["nofz"]))
            if warm: keep.append((t["re"], t["ret"]))
            label = e(d["l"][li]) if d["l"] and not room else t["lab"]
            mo = t["mo"].format(m=fm) if fm > 1 else t["mo1"]
            q = (t["qf"].format(f=mo) if d["fz"] else t["q2"]) if warm else t["qd"].format(n=round(d["kp"] / 24))
            f = dict(n=name, m=mins(d["min"]), a=mins(d["act"]), k=nu[3], p=nu[0], q=q); desc = describe(t, f, [x["n"][li].split(",")[0].split(" (")[0].lower() for x in d["i"] if not x["home"]])
            mine = words(d); like = sorted((x for x in alld if x is not d and bool(x.get("c")) == bool(d.get("c"))), key=lambda x: (-len(mine & words(x)) / (len(mine | words(x)) or 1), x["n"][0]))[:4]
            weeks = "".join(f'<li><a href="{WEEK[lang]}{s["id"]}/"><img src="/img/dish/{next(x for x in s["dishes"] if x["id"] != d["id"])["art"]}.webp" alt="" width="64" height="64" loading="lazy" decoding="async"><span><b>{e(s["n"][li])}</b><small>{e(", ".join(x["n"][li] for x in s["dishes"]))}</small></span></a></li>' for s in ins[:4])
            side = f' {t["serve"]}: {e(d["d"][li])}.' if d["d"] else ""
            step = lambda x: ctx["hot"](e(x))
            days_ = round(d.get("kp", 48) / 24); use = ctx["uses"].get(d["id"], [])
            facts = "".join(f"<div><dt>{a}</dt><dd>{b}</dd></div>" for a, b in zip((*t["fx"][:4], t["fk"] if room else t["fx"][4], t["fx"][5]), (f["m"], f["a"], f"{nu[3]} kcal", f"{nu[0]} g", t["fd"].format(n=days_), mo if d["fz"] else "")) if b)
            body = (f'<p class="crumb"><a href="{PATHS[lang]}">{t["all"].format(n=n)}</a></p><div class="hhd"><div><h1>{e(name)}</h1><dl class="fx">{facts}</dl><div class="acts"><button class="btn p" type="button" data-cook>{t["cook"]}</button>{save_button(d["art"], f'{f["m"]}, {nu[3]} kcal, {nu[0]} g {"protein" if li == 0 else "proteína"}', "h", lang)}</div><div class="qa"><button type="button" data-share="{t["shared"]}">{t["sharet"]}</button><button class="pr" type="button" onclick="print()">{t["print"]}</button></div></div><img src="/img/big/{d["art"]}.webp" alt="" width="520" height="520" fetchpriority="high" decoding="async"></div>'
                    f'<div class="hcols hone"><div class="ingp"><h2>{t["ing"].replace("4", '<span data-x="1">4</span>')}</h2>{seg(4, t["por"])}{MEASURES if lang == "en" else ""}<ul class="hi">{"".join(f"<li><span>{e(x['n'][li])}</span> <b>{amt(x)}</b></li>" for x in d["i"])}</ul><p class="segn" hidden>{t["segn"]}</p><p class="np lsb"><button class="btn" type="button" data-list=".hone .hi:not(.alt)">{t["slist"]}</button></p></div>'
                    f'<div><h2>{t["how"]}</h2><ol>{"".join(f"<li{ctx['du'](use, i)}>{step(x[li])}</li>" for i, x in enumerate(d["s"]))}</ol><h3>{t["eve"] if warm else t["eve2"]}</h3><div data-eve{ctx["du"](use, len(d["s"]))}><p>{e(d["e"][li])}{side}</p></div>'
                    f'{instead(ctx, d, lang, al).replace("<h2>", '<h2 class="np">', 1).replace('class="note"', 'class="note np"', 1).replace('class="sb"', 'class="sb np"', 1)}<h2>{t["keep"]}</h2>{"<p>" + t["cool"] + "</p>" if warm else ""}<ul class="hi alt">{"".join(f"<li><span>{a}</span> <b>{b}</b></li>" for a, b in keep)}</ul>'
                    f'<h2>{t["nut"]}</h2><ul class="hi alt">{"".join(f"<li><span>{a}</span> <b>{v}</b></li>" for a, v in zip(t["nc"], (f"{nu[3]} kcal", f"{nu[0]} g", f"{nu[1]} g", f"{nu[2]} g")))}<li><span>{t["al"]}</span> <b>{e(", ".join(al[a - 1] for a in d["al"])) or t["none"]}</b></li></ul><p class="note">{t["nn"]} {label}</p>'
                    f'<p class="ponly">{ctx["base"].split("//")[1]}{u}</p></div></div><div class="np">'
                    + (f'<h2>{t["week"]}</h2><ul class="hl">{weeks}</ul>' if weeks else "")
                    + f'<h2>{t["like"]}</h2><ul class="hl">{"".join(map(row, like))}</ul>'
                    f'<div class="cta"><h2>{t["app"]}</h2><p>{t["appn"]}</p>{ctx["buttons"](lang=lang, medium="recipe", campaign=d["k"], tail="#h-" + d["k"], text=t["appb"])}</div>'
                    + (f'<p class="ln"><a href="{ctx["recipe_url"][d["id"]]}">{t["card"]}</a></p>' if d["id"] in ctx["recipe_url"] else "") + f'<p class="note">{t["src"]}</p></div><script src="/s.js" defer></script>{'<script src="/us.js" defer></script>' if lang == "en" else ""}<script src="/cook.js" defer></script>')
            ld = {"@context": "https://schema.org", "@type": "Recipe", "name": name, "url": ctx["base"] + u, "image": [f'{ctx["base"]}/img/rich/{d["art"]}-{k}.jpg' for k in ("1x1", "4x3", "16x9")], "inLanguage": lang, "author": ctx["author"], "description": desc,
                  "recipeYield": ["4", t["yl"]], "totalTime": f'PT{d["min"]}M', "datePublished": PUBLISHED, "recipeCategory": t["cat"][d.get("c", "d")], "keywords": t["kw"],
                  "recipeIngredient": [f'{x["a"][li] or str(x["g"]) + " g"} {x["n"][li]}' for x in d["i"]], "recipeInstructions": [{"@type": "HowToStep", "text": x[li]} for x in d["s"]] + [{"@type": "HowToStep", "text": d["e"][li]}],
                  "nutrition": {"@type": "NutritionInformation", "servingSize": "1 portion" if li == 0 else "1 ración", "calories": f'{nu[3]} calories', "proteinContent": f'{nu[0]} g', "fatContent": f'{nu[1]} g', "carbohydrateContent": f'{nu[2]} g'}}
            if d["min"] - d["act"] >= 5: ld.update(prepTime=f'PT{d["act"]}M', cookTime=f'PT{d["min"] - d["act"]}M')  # hands-on, then on the stove or in the oven by itself
            og = ctx["poster"] and f'og-site/home/{lang}-{d["k"]}.jpg'
            if og: ctx["poster"].dish(os.path.join(ctx["out"], og), name, [f'{f["m"]}, {f["a"]} {t["act"]}', f'{nu[3]} kcal, {nu[0]} {t["pp"]}', q if not d["fz"] else t["ff"].format(f=mo)], d["art"])
            page(u, brand(t["t"].format(n=name)), desc, body, ld, lang, {k: address(ctx, d, k) for k in PATHS}, og and f'{ctx["base"]}/{og}')
            urls.append(u)
    return urls


CSS = """
.hhd{display:flex;gap:24px;align-items:center;justify-content:space-between}.hhd img{flex:none;width:clamp(96px,22vw,180px);height:auto}.hone{margin-top:8px}.hone ol{padding-left:22px}.hone ol li{margin:0 0 10px;line-height:1.55}.hone h2{margin-top:20px}
.hl{list-style:none;margin:0;padding:0;display:grid;column-gap:40px;grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr))}.hl a{display:flex;gap:14px;align-items:center;padding:8px 0;border-bottom:1px solid var(--line);color:var(--ink);text-decoration:none}.hl img{flex:none}.hl span{display:grid;gap:2px}.hl b{font-size:17px;line-height:1.25}.hl small{color:var(--muted);font-size:14px}.hl a:hover b{text-decoration:underline;text-underline-offset:3px}
.hdish .hh h2 a{color:inherit;text-decoration-thickness:1px;text-underline-offset:4px}
@media(prefers-color-scheme:dark){.hhd img,.hl img{filter:brightness(.92)}}
"""
