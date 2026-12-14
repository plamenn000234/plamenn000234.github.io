"""New look "Steel and paper" (deep design analysis 10.12.2026, variant A chosen by Plamen): the site in the same
system as app 3.0. Neutral steel ground (no cream, 13.12), paper tickets with a serial and a torn edge, condensed headings (Archivo cut to
width 72, OFL, files in tools/site-data/fonts), ruled lists instead of a white box per row, allergens as an outlined strip
with the EU number, engravings without discs in the dark theme, one container width.

LOOK_CSS goes last in s.css. dish_kind() is the app's dishType (app/src/core/catalog.ts) in Python, so a card page shows
the dish (Beef Wellington: the meat engraving), not its collection's picture (a champagne bottle for Festive & Holidays)."""
import re
import unicodedata

FONTS = ("archivo-cond-latin-wght.woff2", "LICENSE-archivo.txt")  # wordmark only; text and headings use IBM Plex Sans from app/public/fonts


def fold(s):
    s = unicodedata.normalize("NFD", str(s).lower())
    s = "".join(c for c in s if not ("̀" <= c <= "ͯ"))
    return s.replace("ı", "i").replace("ø", "o").replace("æ", "ae").replace("œ", "oe").replace("ß", "ss")


_SWEET = re.compile(r"(\b(cake|tart|tarte|mousse|ice cream|gelato|sorbet|cookies?|biscuits?|pudding|panna cotta|tiramisu|brownies?|meringue|macarons?|cheesecake|baklava|praline|ganache|caramel|truffles?|eclairs?|profiteroles?|churros|donuts?|doughnuts?|halva|fudge|parfait|creme brulee|crepes?|compote|jam|tres leches|dacquoise|sponge)\b)|torte\b|kaka\b")


def dish_kind(title, folder, lines, products, diet):
    """The engraving for one card: same rules and order as dishType in the app. title = the dish part of the name."""
    t = " " + fold(title) + " "
    sec = [0.0] * 8
    for pi, g in lines or []:
        p = products[pi]
        if p[2] != "pcs": sec[p[1]] += g or 0
    W = lambda r: re.search(r"\b(" + r + ")", t, re.I) is not None
    f = folder
    if f in ("Drinks", "Bar & Lounge") or re.search(r"Cocktail|Punch|Mocktail|Bar Spec", f) or W("cocktail|smoothie|lemonade|spritz|mocktail|punch|juice|negroni|martini|mojito|sangria|liqueur"):
        return "coffee" if W("coffee|espresso|latte|chai|tea|cocoa|chocolate|lassi|ayran") else "glass"
    if f == "Desserts": return "ice" if W("ice cream|gelato|sorbet|semifreddo|granita|affogato|popsicle|kulfi") else "cake"
    if f == "Soups" or W("soup|chorba|veloute|bisque|shorba|ramen|pho|chowder|gazpacho|consomme|minestrone|borscht|tarator"): return "soup"
    if W("burger|slider"): return "burger"
    if W("taco|burrito|quesadilla|nacho|enchilada|tostada|fajita"): return "taco"
    if W("risotto|pilaf|paella|biryani|fried rice|rice|pulao|jollof|congee|arancini"): return "rice"
    if W("noodle|udon|soba|pad thai|chow mein|lo mein|japchae"): return "noodle"
    if W("pizza|calzone|pinsa|pide|lahmacun"): return "pizza"
    if W("pasta|tagliolini|taglierini|bucatini|trofie|orecchiette|pici|paccheri|ziti|farfalle|conchiglie|fusilli|cannelloni|spaghetti|penne|tagliatelle|linguine|lasagn|ravioli|tortellini|gnocchi|risotto|noodle|orzo|macaroni|fettuccine|pappardelle|rigatoni|carbonara"): return "pasta"
    if W("skewer|kebab|souvlaki|yakitori|satay|brochette|shish"): return "skewer"
    if W("canape|crostini|bruschetta|tapas|pintxo|mezze"): return "tapas"
    if f in ("Sauces", "Marinades", "Fermentation & Pickling"): return "jar"
    if sec[1] >= sec[0] and sec[1] > 15: return "fish"
    if sec[0] > 15: return "meat"
    if W("sauce|dressing|marinade|vinaigrette|pesto|salsa|chutney|relish|aioli|mayonnaise|jus|gravy|coulis|stock|pickle|pickled|ferment|kimchi|sauerkraut|brine|rub"): return "jar"
    if _SWEET.search(t): return "cake"
    if f == "Bakery & Bread" or W("bread|focaccia|brioche|baguette|loaf|sourdough|dough|buns?|rolls?|pita|naan|flatbread|croissant|bagel|muffin|scone|pretzel|banitsa|pie|tortilla|pizza|toast|sandwich|crostini|bruschetta"): return "bread"
    if f == "Breakfast" or W("uova|huevos|oeufs|omelette|omelet|benedict|shakshuka|frittata|scrambled|eggs?|pancake|waffle|porridge|granola|oats"): return "egg"
    if W("cheese|burrata|halloumi|feta|camembert|brie|fondue|raclette|mozzarella|labneh"): return "cheese"
    if f == "Salads" or W("salad|slaw|tabbouleh|ceviche|carpaccio"): return "leaf"
    if W("curry|stew|tagine|ragout|ragu|goulash|chili|casserole|braise|kapama|moussaka|dal|daal"): return "pot"
    if diet == 0 and W("goose|turkey|capon|duck|chicken|poussin|guinea fowl|pheasant|quail|lamb|beef|pork|veal|venison|steak|ham|ribs|brisket|shank|loin|wellington|roast"): return "meat"
    return "leaf"


def radio_chips(name, pairs, any_label):
    """A filter as one row of chips (radio buttons) instead of a native select: every choice visible, one tap.
    form.elements[name].value reads and sets it like a select, so the search script needs no change."""
    opts = [("", any_label)] + list(pairs)
    return "".join(f'<label><input type="radio" name="{name}" value="{v}"{" checked" if v == "" else ""}>{n}</label>' for v, n in opts)


LOOK_CSS = r"""
/* wordmark: Archivo condensed, the same letters as the app, icon and store graphics (Latin only) */
@font-face{font-family:"Toque Mark";src:url(/fonts/archivo-cond-latin-wght.woff2) format("woff2");font-weight:500 800;font-display:swap}
:root{--head:Plex,Inter,system-ui,sans-serif;--mark:"Toque Mark",Plex,system-ui,sans-serif;--bg:#EBEDEF;--surface:#F6F7F8;--ink:#1A1C1F;--ink2:#363A40;--muted:#5A5F66;--line:#CCD1D6;--acc:#B23A0A;--accs:#FDEEE5;--r:12px;
--ticket:#FFFFFF;--t-rule:#B9BEC4;--alg:#A3231B;--graph:#1A1C1F;--eng-f:none}
@media (prefers-color-scheme:dark){:root{--bg:#131210;--surface:#1C1B18;--ink:#EEEAE2;--ink2:#CFCAC0;--muted:#9A958B;--line:#36332D;--acc:#FF7A33;--accs:#3A2014;
--ticket:#E8E9EA;--alg:#FF8F7A;--graph:#25231F;--eng-f:invert(.88) hue-rotate(180deg) saturate(.55)}}
/* condensed headings (Plex at 75% width), Plex for reading, as in the app */
p,li{text-wrap:pretty}h1,h2,h3{text-wrap:balance}::placeholder{color:var(--muted);opacity:1}
h1,h2,.cgh{font-family:var(--head);font-stretch:75%;font-weight:700;letter-spacing:-.01em}
h1{font-size:clamp(34px,5.4vw,52px);line-height:1.02}h2{font-size:26px;line-height:1.08}.grp h2{font-size:22px}
.hero h1{font-family:var(--head);font-stretch:75%;font-size:clamp(46px,7.2vw,78px);line-height:.96;letter-spacing:-.008em}
.hero h1 .kick{font-family:var(--num)}
.logo{font:800 25px/1 var(--mark);letter-spacing:-.01em}.logo i{width:9px;height:9px;box-shadow:none}
@media(max-width:600px){.logo{font-size:22px}}
header.top{background:var(--bg);border-bottom:1px solid var(--line)}
footer{background:transparent;border-top:1.5px solid var(--ink)}
/* one container width on every page (was 1040 for text pages, 1200 for lists): text keeps its own measure */
.w{max-width:1200px}
.lead{max-width:62ch}
/* flat surfaces: a hairline, no floating shadows */
.card{box-shadow:none}
.paper{box-shadow:none;background:var(--ticket);border-color:var(--line)}
@media (prefers-color-scheme:dark){.paper{background:var(--surface);border-color:var(--line)}}
/* the dark blocks are warm graphite, not blue-black */
.hero{background:var(--graph)}
@media (prefers-color-scheme:dark){.cta{background:var(--graph)}.cta .enq input,.cta .enq select,.cta .enq textarea{background:#131210}}
/* the card page head is a kitchen ticket: paper in both themes, serial line, torn bottom edge */
.rh{position:relative;background:var(--ticket);color:#1A1C1F;color-scheme:light;border:0;border-radius:3px 3px 0 0;margin:14px 0 22px;
box-shadow:0 1px 0 rgba(28,27,24,.06),0 12px 26px -16px rgba(28,27,24,.45);
--ink:#1A1C1F;--ink2:#363A40;--muted:#5A5F66;--line:#D6D9DD;--surface:#FFFFFF;--acc:#B23A0A;--accs:#FDEEE5;--alg:#A3231B;--eng-f:none}
.rh::after{content:"";position:absolute;left:0;right:0;bottom:-7px;height:8px;background:radial-gradient(circle at 6px 8px,transparent 5px,var(--ticket) 5.5px) 0 0/12px 8px repeat-x}
.rh .ser{border-bottom:1px dashed var(--t-rule);padding-bottom:10px;margin-bottom:4px;color:#5A5F66}
.rh h1{font-size:clamp(34px,5vw,50px)}
.rh .rhi{background:#EEF0F2;border-radius:50%;padding:8px;filter:none}
/* allergens: one strip, the EU number and the word, a warning colour that is not the brand orange */
span.chip.al{background:transparent;border:0;color:var(--alg);box-shadow:inset 0 0 0 1.5px var(--alg);border-radius:4px;padding:3px 10px;font-weight:600}
span.chip.al b{font:700 12px var(--num);margin-right:6px}
span.chip.al+span.chip.al::before,span.chip+span.chip.al::before{content:none;display:none}
/* one chip shape */
.chip,.rj a,.jump a,.libl a,.gl a,.sf .alg label,.pre button{border-radius:6px}
/* engravings: no light disc in the dark, the drawing itself turns light */
@media (prefers-color-scheme:dark){.ico{background:transparent;padding:0;border-radius:0;filter:var(--eng-f)}}
/* lists are ruled sheets: a firm rule on top, a hairline under each line */
ul.list{gap:0 28px;border-top:1.5px solid var(--ink)}
ul.list a{background:transparent;border:0;border-bottom:1px solid var(--line);border-radius:0;padding:12px 2px}
ul.list a:hover{text-decoration:none;color:var(--acc)}
@media(max-width:600px){ul.list{border:0;border-top:1.5px solid var(--ink);border-radius:0;background:transparent;overflow:visible}ul.list a{border-top:0;padding:11px 2px}.lmore{border-radius:6px}}
/* tools: one ruled sheet in three columns, the engraving beside each name */
.grid.tools{gap:0 28px;border-top:1.5px solid var(--ink)}
.grid.tools .card{background:transparent;border:0;border-bottom:1px solid var(--line);border-radius:0;padding:14px 2px;display:flex;gap:14px;align-items:flex-start}
.grid.tools .card .ico{width:56px;height:56px;flex:none}
.grid.tools .card b{display:block;font-size:17px;color:var(--ink)}.grid.tools .card small{display:block;color:var(--muted);font-size:14px;line-height:1.45;margin-top:2px}
.grid.tools .card:hover{text-decoration:none}.grid.tools .card:hover b{color:var(--acc)}
@media(min-width:980px){.grid.tools{grid-template-columns:repeat(3,1fr)}}
/* app page: the three ways in as one ruled sheet */
ol.ways{list-style:none;padding:0;margin:22px 0 8px;border-top:1.5px solid var(--ink);display:grid;gap:0 32px}
@media(min-width:860px){ol.ways{grid-template-columns:repeat(3,1fr)}}
ol.ways>li{border-bottom:1px solid var(--line);padding:18px 0 20px}
ol.ways .wn{font:700 12px var(--num);letter-spacing:.08em;text-transform:uppercase;color:var(--muted);margin:0}
ol.ways h2{margin:6px 0 8px;font-size:28px}ol.ways p{margin:0 0 14px;color:var(--ink2)}
/* search: filters as chips, every choice in sight */
.sf{background:transparent;border:0;border-top:1.5px solid var(--ink);border-radius:0;padding:16px 0 0;grid-template-columns:1fr}
.sf .alg label{min-height:40px;border-radius:6px}
.sf .alg label:has(input[type=radio]:checked){background:var(--ink);border-color:var(--ink);color:var(--bg)}
.sf .alg input[type=radio]{position:absolute;opacity:0;width:1px;height:1px}
.sf .alg label:has(input:focus-visible){outline:3px solid var(--acc);outline-offset:2px}
.sf .two-in{display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(200px,1fr))}
"""
