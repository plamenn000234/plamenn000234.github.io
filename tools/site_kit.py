"""/services/: what a kitchen sends and what comes back. A scribbled note beside the ticket of the real card (Boeuf bourguignon),
with the grams read from the card itself, so the two never drift apart."""
import html

e = html.escape
T = {
    "en": dict(h="From a note to a tech card", p="Most kitchens have notes like this one. Here it is again as a tech card, and any cook on the shift can make the dish.", a="You send", b="You get back",
               note=["Beef burgundy, 10 pers.", "2 kilo chuck, big cubes", "bacon, 1 onion, some carrots", "garlic + tomato paste", "a bottle of red", "stock to cover", "braise slow until soft", "mushrooms + small onions at the end!", "parsley on top"],
               rows=["Beef chuck, 3–4 cm dice", "Smoked bacon, lardons", "Dry red wine", "Beef stock", "Button mushrooms, halved"], more="and {n} more products, each in grams",
               f=[("Braise", "150 °C for 2½–3 h, core 90 °C or more"), ("Keep", "0–4 °C for 72 h, −18 °C for 3 months"), ("Allergens", "gluten, milk, celery, sulphites"), ("Portion", "{w} g, {k} kcal")],
               base="BASE {n}", open="Open this card", pdf="Download a PDF sample", std="Read the standard", ex="See a whole banquet for 300 guests", send="Send my 5 recipes", price="See the prices", ph="Services and prices"),
    "es": dict(h="De una nota a una ficha técnica", p="Casi todas las cocinas tienen notas así. Aquí está el mismo plato como ficha técnica: cualquier cocinero del turno puede hacerlo.", a="Tú envías", b="Recibes",
               note=["Ternera borgoña, 10 pax", "2 kilos de aguja, dados grandes", "bacon, 1 cebolla, zanahorias", "ajo + tomate concentrado", "una botella de tinto", "fondo hasta cubrir", "guisar lento hasta que esté tierna", "champis + cebollitas al final!", "perejil por encima"],
               rows=["Aguja de ternera, dados de 3–4 cm", "Bacon ahumado, lardones", "Vino tinto seco", "Fondo de ternera", "Champiñones, en mitades"], more="y {n} productos más, todos en gramos",
               f=[("Brasear", "150 °C durante 2½–3 h, interior a 90 °C o más"), ("Conservar", "0–4 °C 72 h, −18 °C 3 meses"), ("Alérgenos", "gluten, leche, apio, sulfitos"), ("Ración", "{w} g, {k} kcal")],
               base="BASE {n}", open="Abrir esta ficha (EN)", pdf="Descargar un PDF de muestra", std="Leer el estándar (EN)", ex="Ver un banquete para 300 (EN)", send="Enviar mis 5 recetas", price="Ver los precios", ph="Servicios y precios"),
    "de": dict(h="Vom Zettel zur Rezeptur", p="So ein Zettel liegt in fast jeder Küche. Hier dasselbe Gericht als Rezeptur: jeder Koch der Schicht kann es kochen.", a="Du schickst", b="Du bekommst",
               note=["Rind Burgunder, 10 Pers.", "2 Kilo Schulter, grob gewürfelt", "Speck, 1 Zwiebel, paar Karotten", "Knoblauch + Tomatenmark", "eine Flasche Rotwein", "Fond bis alles bedeckt ist", "langsam schmoren bis weich", "Pilze + Perlzwiebeln zum Schluss!", "Petersilie drüber"],
               rows=["Rinderschulter, 3–4 cm gewürfelt", "Räucherspeck, in Streifen", "Trockener Rotwein", "Rinderfond", "Champignons, halbiert"], more="und {n} weitere Produkte, alle in Gramm",
               f=[("Schmoren", "150 °C, 2½–3 h, Kern 90 °C oder mehr"), ("Lagern", "0–4 °C 72 h, −18 °C 3 Monate"), ("Allergene", "Gluten, Milch, Sellerie, Sulfite"), ("Portion", "{w} g, {k} kcal")],
               base="BASIS {n}", open="Diese Rezeptur öffnen (EN)", pdf="PDF-Beispiel laden", std="Standard lesen (EN)", ex="Ein Bankett für 300 Gäste (EN)", send="Meine 5 Rezepte schicken", price="Preise ansehen", ph="Leistungen und Preise"),
}
ABT = {"en": ("80 guests become 140", "The order from the same tech card, before and after the phone call.", "guests"),
       "es": ("De 80 a 140 comensales", "El pedido de la misma ficha técnica, antes y después de la llamada.", "comensales"),
       "de": ("Aus 80 Gästen werden 140", "Die Bestellung aus derselben Rezeptur, vor und nach dem Anruf.", "Gäste")}
ABOUT_PIC = ("t-yield", "t-doneness", "k-diets", "k-mine")  # the drawings of the four rules
LINES = ["Beef chuck, 3–4 cm dice", "Smoked bacon, lardons", "Dry red wine", "Beef stock", "Button mushrooms, halved"]  # names on the card, in the order of `rows`

CSS = """<style>@font-face{font-family:Caveat;src:url(/fonts/caveat-600.woff2) format("woff2");font-weight:600;font-display:swap}
.ntc{display:grid;grid-template-columns:minmax(0,5fr) minmax(0,7fr);gap:22px clamp(28px,5vw,72px);align-items:start;margin:8px 0 22px}
.ntc h3{margin:0 0 12px;font-size:17px}
.note1{position:relative;margin:0;padding:26px 24px 30px 30px;list-style:none;font:600 28px/37px Caveat,cursive;color:#22314F;background:repeating-linear-gradient(transparent 0 36px,#C9D3DE 36px 37px) 0 24px,#FBF7EA;box-shadow:0 18px 30px -22px rgba(0,0,0,.5);transform:rotate(-1.4deg);clip-path:polygon(0 0,100% 0,100% calc(100% - 22px),calc(100% - 22px) 100%,0 100%)}
.note1 li{margin:0;padding:0}.note1 li:first-child{font-size:32px;text-decoration:underline;text-decoration-thickness:2px;text-underline-offset:5px}.note1 .x{text-decoration:line-through;opacity:.6}
.tkc{background:var(--ticket);color:#1A1C1F;--line:#D6D9DD;padding:16px 24px 24px;box-shadow:0 18px 30px -22px rgba(0,0,0,.5);border-radius:2px;color-scheme:light}
.tkc .tks{margin:0 0 10px;padding-bottom:9px;border-bottom:1.5px dashed #B9BEC4;font:500 13px var(--num);letter-spacing:.04em;color:#5A5F66}
.tkc .tkn{margin:0 0 8px;font:700 34px/1.05 var(--head);font-stretch:75%}
.tkc ul{list-style:none;margin:0;padding:0}.tkc li{display:flex;justify-content:space-between;gap:16px;margin:0;padding:8px 0;border-bottom:1px solid var(--line)}.tkc li b{font:700 17px var(--num);letter-spacing:-.03em;white-space:nowrap}.tkc li.m{color:#5A5F66}
.tkc dl{display:grid;grid-template-columns:auto minmax(0,1fr);gap:7px 18px;margin:16px 0 0}.tkc dt{font-weight:600}.tkc dd{margin:0}
.ntl{display:flex;flex-wrap:wrap;gap:0 26px;margin:0 0 34px}.ntl a{display:inline-flex;align-items:center;min-height:44px;font-weight:600}
@media(max-width:860px){.ntc{grid-template-columns:minmax(0,1fr)}.note1{font-size:25px;line-height:34px;background:repeating-linear-gradient(transparent 0 33px,#C9D3DE 33px 34px) 0 24px,#FBF7EA;margin:0 4px}.note1 li:first-child{font-size:29px}.tkc{margin-inline:-16px;padding:16px 16px 22px}.ntl{display:block}.ntl a{display:flex}}
@media(prefers-color-scheme:dark){.note1{filter:brightness(.92)}}
.how>ol{gap:0 28px}.how li{border:0;border-top:1.5px solid var(--ink);border-radius:0;background:none;padding:14px 0 20px}.how li.now{box-shadow:0 -2px 0 var(--acc);border-color:var(--acc)}.how>.fgo{transform:translate(150px,-69px)}
.cta .msg{margin-top:18px}.cta .msg .btn{background:none;color:#fff;border:1px solid #4A4F57}
.bq{background:none;border:0;padding:0;margin:40px 0 48px}</style>"""


def grams(g):
    return f"{g / 1000:g} kg" if g >= 1000 else f"{g:g} g"


def demo(lang, card, base, portion, kcal, url):
    """card: the sample card (components with lines)."""
    t = T[lang]
    got = {x[0]: x[1] for c in card["c"] for x in c[2] if isinstance(x[1], (int, float))}
    num = (lambda s: s.replace(".", ",")) if lang != "en" else str
    rows = "".join(f"<li><span>{e(n)}</span><b>{num(grams(got[k]))}</b></li>" for n, k in zip(t["rows"], LINES))
    facts = "".join(f"<dt>{a}</dt><dd>{b.format(w=portion, k=kcal)}</dd>" for a, b in t["f"])
    return (f'<h2>{t["h"]}</h2><p class="apl">{t["p"]}</p><div class="ntc"><div><h3>{t["a"]}</h3><ul class="note1">{"".join(f"<li>{e(x)}</li>" for x in t["note"])}</ul></div>'
            f'<div><h3>{t["b"]}</h3><div class="tkc"><p class="tks">TQ-{card["id"][:5].upper()} · {t["base"].format(n=base)}</p><p class="tkn" lang="fr">Bœuf bourguignon</p><ul>{rows}<li class="m">{t["more"].format(n=len(got) - len(LINES))}</li></ul><dl>{facts}</dl></div></div></div>'
            f'<p class="ntl"><a href="{url}">{t["open"]}</a><a href="/img/toquebook-tech-card-sample.pdf" download>{t["pdf"]}</a><a href="/standard/">{t["std"]}</a><a href="/plan/wedding-banquet-300-guests/">{t["ex"]}</a></p>')


ABOUT_CSS = """<style>.abt{display:grid;grid-template-columns:minmax(0,7fr) minmax(0,5fr);gap:8px clamp(32px,5vw,80px);align-items:start}.abt h1,.abt .abx>.lead{max-width:none}.abt .abx p{max-width:66ch}
.tkc{position:sticky;top:92px;background:var(--ticket);color:#1A1C1F;padding:22px 24px 26px;box-shadow:0 18px 30px -22px rgba(0,0,0,.5);border-radius:2px;color-scheme:light;margin-top:14px}
.tkc h2{margin:0 0 6px!important;font-size:28px;color:#1A1C1F}.tkc p{margin:0 0 14px;color:#4A4F57}.tkc table{width:100%;border-collapse:collapse;background:none;border:0}.tkc :is(th,td){padding:10px 0;border:0;border-bottom:1px solid #D6D9DD;text-align:left;font-size:16px;background:none;color:#1A1C1F}.tkc :is(th,td)+:is(th,td){text-align:right;padding-left:14px;white-space:nowrap}.tkc td+td{font:700 17px var(--num);letter-spacing:-.03em}.tkc th:last-child,.tkc td:last-child{color:#B23A0A}
.abr{list-style:none;margin:0 0 30px;padding:0;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:20px 32px}.abr li{margin:0;padding-top:12px;border-top:1.5px solid var(--ink)}.abr img{display:block;width:84px;height:84px;margin-bottom:8px;mix-blend-mode:multiply}
@media(max-width:980px){.abt{grid-template-columns:minmax(0,1fr)}.tkc{position:static;margin-inline:-16px;padding:20px 16px 24px}.abr{grid-template-columns:repeat(2,minmax(0,1fr));gap:20px}}@media(max-width:520px){.abr{grid-template-columns:minmax(0,1fr);gap:0}.abr li{display:grid;grid-template-columns:72px minmax(0,1fr);gap:14px;align-items:center;padding:12px 0;border-top:1px solid var(--line)}.abr img{width:72px;height:72px;margin:0}}
@media(prefers-color-scheme:dark){.abr img{mix-blend-mode:normal;filter:brightness(.94)}}</style>"""


def about(lang, card, base):
    """The story of the page in numbers: one card for 80 guests and for 140."""
    h, p, g = ABT[lang]; t = T[lang]
    got = {x[0]: x[1] for c in card["c"] for x in c[2] if isinstance(x[1], (int, float))}
    num = (lambda s: s.replace(".", ",")) if lang != "en" else str
    rows = "".join(f"<tr><td>{e(n)}</td><td>{num(grams(got[k] / base * 80))}</td><td>{num(grams(got[k] / base * 140))}</td></tr>" for n, k in zip(t["rows"], LINES))
    return f'<aside class="tkc"><h2>{h}</h2><p>{p}</p><table><tr><th scope="col">Bœuf bourguignon</th><th scope="col">80 {g}</th><th scope="col">140 {g}</th></tr>{rows}</table></aside>'
