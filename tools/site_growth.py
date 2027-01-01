"""Search pages from the PR plan of 14.12.2026 (items 2-5), built by tools/build_site.py.

- /portions/ and /portions/<food>-per-person/: how much to cook per guest, with a table for 10 to 500 guests
  and a guest box that recalculates every number (item 2)
- /templates/ and /templates/<name>/: free Excel and PDF kitchen templates from tools/site-data/templates/,
  made by tools/make_templates.py (item 3)
- /faq/: chefs' common questions with FAQPage data, for search and AI answers (item 4)
- /ingredient/<x>/ and /technique/<x>/: every tech card by main ingredient and by technique, a second
  path to cards that Google has not indexed yet (item 5)
"""
import json, os, re, shutil

from site_look import SUBJECT_PIC, art_src, small_pic

GUESTS = [10, 20, 30, 50, 75, 100, 150, 200, 250, 300, 400, 500]

# Per guest, as bought for meat and fish (raw, boneless unless said), dry weight for rice and pasta.
# (slug, name, unit, (column A, per guest), (column B, per guest), lead, notes, ingredient hub)
PORTIONS = [
    ("beef", "Beef", "g", ("Plated main", 200), ("Buffet, 2+ mains", 120),
     "200 g of raw boneless beef per guest for a plated main, 120 g on a buffet with two or more mains.",
     ["On the bone (rib, T-bone): 300 to 350 g per guest.", "Roasting loses 25 to 35 % of the weight: 200 g raw gives about 140 g cooked.", "Stews and braises: 180 g of diced shoulder or chuck."], "beef"),
    ("chicken", "Chicken", "g", ("Plated main", 180), ("Buffet, 2+ mains", 120),
     "180 g of raw boneless chicken (breast or thigh) per guest for a plated main, 120 g on a buffet.",
     ["Bone-in pieces: 300 g per guest.", "A whole bird of about 1.6 kg serves 4 plated portions.", "Supremes: one 180 to 200 g supreme per guest."], "chicken"),
    ("pork", "Pork", "g", ("Plated main", 200), ("Buffet, 2+ mains", 120),
     "200 g of raw boneless pork per guest for a plated main, 120 g on a buffet.",
     ["Pork belly: 250 g raw, the fat renders out.", "Ribs: 400 to 500 g on the bone.", "Pulled pork: buy 300 g of raw shoulder per guest, it loses about 40 %."], "pork"),
    ("lamb", "Lamb", "g", ("Plated main", 200), ("Buffet, 2+ mains", 120),
     "200 g of raw boneless lamb per guest for a plated main, 120 g on a buffet.",
     ["Rack: 3 cutlets, about 250 g on the bone.", "Leg on the bone: 350 g per guest.", "Shoulder for slow cooking: 300 g on the bone."], "lamb"),
    ("fish", "Fish fillet", "g", ("Plated main", 160), ("Buffet, 2+ mains", 100),
     "160 g of skinless fish fillet per guest for a plated main, 100 g on a buffet.",
     ["Whole fish: 350 to 400 g per guest.", "Skin-on fillet: add 10 %.", "Starter: 80 to 100 g."], "white-fish"),
    ("salmon", "Salmon", "g", ("Plated main", 160), ("Buffet, 2+ mains", 100),
     "160 g of salmon fillet per guest for a plated main, 100 g on a buffet.",
     ["A whole side of salmon (about 1.4 kg trimmed) gives 8 to 9 plated portions.", "Smoked salmon starter: 60 to 80 g.", "Gravlax on a buffet: 50 g."], "salmon"),
    ("prawns", "Prawns", "g", ("Main, peeled", 180), ("Starter or buffet, peeled", 80),
     "180 g of peeled prawns per guest for a main, 80 g for a starter or a buffet.",
     ["Shell-on, head-on prawns weigh about twice the peeled weight.", "Canapés: 1 to 2 prawns per piece."], "prawns"),
    ("potatoes", "Potatoes", "g", ("Plated side", 180), ("Buffet side", 120),
     "180 g of peeled potatoes per guest as a plated side, 120 g on a buffet.",
     ["Buy 15 to 20 % more if they come unpeeled.", "Mash: 200 g cooked per guest.", "Gratin: 200 g raw per guest."], "potatoes"),
    ("rice", "Rice", "g", ("Main (risotto, paella)", 90), ("Side or buffet", 60),
     "90 g of dry rice per guest for a rice main, 60 g as a side or on a buffet.",
     ["Cooked rice weighs about 2.5 to 3 times the dry weight.", "Sushi rice: 70 g dry per guest for 8 pieces."], "rice"),
    ("pasta", "Pasta", "g", ("Main", 100), ("Starter or buffet", 60),
     "100 g of dry pasta per guest for a main, 60 g as a starter or on a buffet.",
     ["Fresh pasta: 130 g for a main, 80 g for a starter.", "Filled pasta (ravioli): 150 g."], "pasta"),
    ("vegetables", "Vegetables", "g", ("One plated side", 120), ("Buffet, each of 2 sides", 80),
     "120 g of prepared vegetables per guest for one plated side; 80 g of each when there are two sides.",
     ["Buy more for trim: carrots about 15 %, broccoli and cauliflower about 35 %.", "Leafy greens shrink: 150 g raw spinach gives about 50 g cooked."], "vegetables"),
    ("salad", "Salad", "g", ("Plated side salad", 60), ("Buffet, all salads together", 150),
     "60 g of dressed leaves for a plated side salad; 150 g per guest of all salads together on a buffet.",
     ["Leaves only: 30 to 40 g per guest for a side salad.", "Dressing: 20 to 25 ml per guest."], None),
    ("sauce", "Sauce", "ml", ("Main course", 60), ("Buffet", 50),
     "60 ml of sauce per guest for a plated main, 50 ml on a buffet.",
     ["Gravy with a roast: 80 ml.", "Dressings and cold sauces: 25 ml.", "Make 10 % more: some stays in the pans."], None),
    ("soup", "Soup", "ml", ("Starter", 250), ("Buffet or cup", 180),
     "250 ml of soup per guest as a starter, 180 ml from a buffet or in a cup.",
     ["Soup as a main: 400 ml.", "Amuse-bouche shot: 60 ml."], None),
    ("bread", "Bread", "g", ("Plated dinner", 70), ("Buffet", 80),
     "70 g of bread per guest at a plated dinner (one or two rolls), 80 g on a buffet.",
     ["Butter: 15 g per guest.", "Sandwich lunch: 2 rounds, about 120 g of bread."], None),
    ("dessert", "Dessert", "g", ("Plated dessert", 120), ("Buffet, 3 to 4 small pieces", 150),
     "120 g of plated dessert per guest; 150 g on a dessert buffet (3 to 4 small pieces).",
     ["Wedding cake alongside dessert: 50 g a slice.", "Petits fours with coffee: 2 to 3 pieces."], "chocolate"),
    ("canapes", "Canapés", "pcs", ("Before a dinner, 1 hour", 5), ("Canapé-only reception, 2 hours", 12),
     "5 canapés per guest for an hour before a dinner; 12 per guest for a two-hour reception with no meal.",
     ["After the first hour guests eat about 3 pieces an hour.", "Count 2 to 3 cold and 1 to 2 hot kinds per 100 guests.", "Late in the evening: add 2 bowl-food portions."], None),
    ("cheese", "Cheese", "g", ("Cheese course", 60), ("Cheese board on a buffet", 100),
     "60 g of cheese per guest for a cheese course, 100 g when a cheese board is a main item of a buffet.",
     ["Three to five cheeses; buy whole pieces, the rind and trim are about 10 %.", "Crackers and bread: 40 g."], "cheese"),
    ("fruit", "Fruit", "g", ("Plated or platter", 120), ("Buffet alongside desserts", 80),
     "120 g of prepared fruit per guest on a platter, 80 g when it sits next to desserts.",
     ["Pineapple loses about 45 %, melon about 40 %, berries almost nothing.", "Breakfast buffet: 150 g."], None),
    ("coffee", "Coffee", "g", ("After dinner (1.5 cups)", 15), ("Conference day (3 cups)", 30),
     "15 g of ground coffee per guest after dinner (1.5 cups); 30 g for a full conference day (3 cups).",
     ["About 10 g of ground coffee per cup of filter coffee, 7 to 9 g per espresso.", "Milk: 20 ml per cup."], None),
    ("wine", "Wine", "ml", ("Dinner with wine", 375), ("2-hour standing reception", 300),
     "375 ml of wine per guest (half a bottle) for a dinner; 300 ml for a two-hour reception.",
     ["A 750 ml bottle pours 6 glasses of 125 ml.", "Water: 500 ml per guest for a dinner, 750 ml for a day event."], None),
]

# ingredient hubs: (slug, title, product regex, minimum grams per portion)
NOT_BASE = r"bones?|stock|broth|fat\b|dripping|powder|extract|flavou?r|marrow|lard|cracklings|liver|kidney|intestine|tripe|caviar|crackers|shells|heads|essence|glace|jus|gelatin"
HUBS = [
    ("beef", "Beef", r"^(beef|ox|steak|veal)\b(?!.*(?:%s))" % NOT_BASE, 60),
    ("chicken", "Chicken", r"^(chicken|poussin|capon)\b(?!.*(?:%s))" % NOT_BASE, 60),
    ("pork", "Pork", r"^(pork|ham|gammon|bacon|pancetta|guanciale|sausages?)\b(?!.*(?:%s))" % NOT_BASE, 40),
    ("lamb", "Lamb", r"^(lamb|mutton|goat meat)\b(?!.*(?:%s))" % NOT_BASE, 60),
    ("duck", "Duck and goose", r"^(duck|goose)\b(?!.*(?:%s))" % NOT_BASE, 60),
    ("turkey", "Turkey", r"^turkey\b(?!.*(?:%s))" % NOT_BASE, 60),
    ("game", "Game", r"^(venison|rabbit|hare|wild boar|pheasant|partridge|quail|pigeon|grouse|guinea fowl|elk|reindeer)\b(?!.*(?:%s))" % NOT_BASE, 50),
    ("salmon", "Salmon and trout", r"^(salmon|trout|char)\b(?!.*(?:%s))" % NOT_BASE, 50),
    ("white-fish", "Cod, hake and white fish", r"^(cod|hake|haddock|pollock|whiting|monkfish|halibut|turbot|sole|plaice|pike-?perch|zander|catfish|tilapia|fish fillet|white fish)\b(?!.*(?:%s))" % NOT_BASE, 50),
    ("sea-bass", "Sea bass and sea bream", r"^(sea bass|sea bream|bream|bass|dorade|branzino)\b(?!.*(?:%s))" % NOT_BASE, 50),
    ("tuna", "Tuna and mackerel", r"^(tuna|mackerel|bonito|sardines?|anchov(y|ies) fresh)\b(?!.*(?:%s))" % NOT_BASE, 40),
    ("prawns", "Prawns and shrimp", r"^(prawns?|shrimps?|langoustines?|crayfish|lobster|crab)\b(?!.*(?:%s))" % NOT_BASE, 30),
    ("shellfish", "Mussels, clams, scallops and squid", r"^(mussels?|clams?|scallops?|oysters?|squid|octopus|cuttlefish|calamari)\b(?!.*(?:%s))" % NOT_BASE, 30),
    ("eggs", "Eggs", r"^(eggs?|egg yolks?|egg whites?)\b", 50),
    ("tofu", "Tofu and tempeh", r"^(tofu|tempeh|seitan)\b", 50),
    ("cheese", "Cheese", r"(cheese|mozzarella|burrata|ricotta|feta|halloumi|parmesan|parmigiano|gruy[eè]re|comt[eé]|cheddar|brie|camembert|gorgonzola|mascarpone|sirene|kashkaval|paneer|quark|labneh)", 40),
    ("potatoes", "Potatoes", r"^(potato(es)?|new potatoes|sweet potato(es)?)\b(?!.*(?:starch|flour))", 80),
    ("rice", "Rice and risotto", r"^(rice|basmati|jasmine rice|arborio|carnaroli|sushi rice|long-grain rice|glutinous rice|paella rice|wild rice)\b(?!.*(?:flour|paper|noodle|vinegar|wine|bars?|milk))", 40),
    ("pasta", "Pasta and noodles", r"^(spaghetti|penne|pasta|linguine|tagliatelle|fusilli|rigatoni|orzo|pappardelle|lasagne|macaroni|fettuccine|noodles|udon|soba|ramen noodles|rice noodles|egg noodles|gnocchi)\b(?!.*(?:water|frolla))", 40),
    ("pulses", "Chickpeas, lentils and beans", r"^(chickpeas?|lentils?|beans?|black beans|kidney beans|white beans|cannellini|borlotti|butter beans|black-eyed|split peas|fava|broad beans|mung beans)\b", 40),
    ("tomatoes", "Tomatoes", r"^(tomato(es)?|cherry tomatoes|plum tomatoes|heirloom tomatoes)\b(?!.*(?:paste|ketchup|powder))", 60),
    ("aubergine", "Aubergine", r"^(aubergines?|eggplants?)\b", 60),
    ("mushrooms", "Mushrooms", r"(mushrooms?|porcini|chanterelles?|shiitake|morels?|ceps?|oyster mushrooms|truffles?)(?!.*(?:powder|oil|stock))", 40),
    ("squash", "Pumpkin and squash", r"^(pumpkin|butternut|squash|courgettes?|zucchini)\b(?!.*seeds)", 60),
    ("root-vegetables", "Beetroot, carrots and root vegetables", r"^(beetroot|beets?|carrots?|celeriac|parsnips?|turnips?|swede|kohlrabi|radish(es)?)\b", 60),
    ("greens", "Spinach, cabbage and greens", r"^(spinach|kale|cabbage|savoy|chard|cavolo nero|brussels sprouts|sauerkraut|pak choi|bok choy|collard)\b", 50),
    ("brassicas", "Cauliflower and broccoli", r"^(cauliflower|broccoli|broccolini|romanesco|tenderstem)\b", 60),
    ("apples-pears", "Apples, pears and quince", r"^(apples?|pears?|quinces?)\b(?!.*(?:juice|cider|vinegar|sauce))", 50),
    ("berries", "Berries and stone fruit", r"^(strawberr(y|ies)|raspberr(y|ies)|blueberr(y|ies)|blackberr(y|ies)|cherr(y|ies)|plums?|apricots?|peach(es)?|nectarines?|redcurrants?|blackcurrants?|gooseberr(y|ies)|mixed berries)\b(?!.*(?:jam|liqueur|juice))", 40),
    ("citrus-tropical", "Citrus and tropical fruit", r"^(lemons?|limes?|oranges?|grapefruit|mandarins?|clementines?|mangoe?s?|pineapple|passion fruit|bananas?|coconut flesh|papaya|lychees?)\b(?!.*(?:juice|zest|liqueur|leaves))", 40),
    ("chocolate", "Chocolate", r"(chocolate|cocoa mass|couverture)(?!.*(?:liqueur))", 20),
    ("bread-dough", "Bread and dough", r"^(strong white flour|strong flour|bread flour|wholemeal flour|rye flour|spelt flour|00 flour|type 00|tipo 00|plain flour|all-purpose flour|white bread flour)\b", 40),
]

# technique hubs: (slug, title, method regex, lead)
TECHNIQUES = [
    ("sous-vide", "Sous-vide", r"sous[- ]vide|water bath at \d", "Cooked in a vacuum bag in a water bath at an exact temperature, with core temperatures and pasteurisation times."),
    ("braising", "Braising", r"\bbrais(e|ed|ing)\b", "Seared, then cooked slowly in a covered pan with liquid until tender."),
    ("confit", "Confit", r"\bconfit\b", "Cooked slowly in fat below a simmer, then stored under the fat."),
    ("smoking", "Smoking", r"\b(hot|cold)[- ]smok|smoker|smoke (it |them |over )|smoking chips|wood chips", "Hot and cold smoking with wood chips, in a smoker or a gun."),
    ("curing", "Curing", r"\bcur(e|ed|ing) (for|in the fridge|\d)|\bdry[- ]cure|curing salt|nitrite salt|\bbrine (for|in|it|them) ", "Dry cures and wet brines for fish, meat and vegetables, with salt percentages and days."),
    ("fermenting", "Fermentation", r"\bferment(ed|ing|ation)?\b", "Lacto-fermented vegetables, doughs and drinks, with salt, temperature and days."),
    ("pickling", "Pickling", r"\bpickl(e|ed|ing)\b", "Quick pickles and preserved pickles with the brine ratio."),
    ("poaching", "Poaching", r"\bpoach(ed|ing)?\b", "Cooked gently in liquid below the boil: fish, eggs, fruit and poultry."),
    ("deep-frying", "Deep-frying", r"deep[- ]?fr(y|ied|ying)|\bfryer\b|fry at 1[6-9]\d ?°C", "Fried in oil at a set temperature, with batch sizes and oil care."),
    ("grilling", "Grilling and chargrilling", r"\b(char-?grill|grill(ed|ing)?|plancha|barbecue|bbq|over charcoal|robata)\b", "On the grill, the plancha or over charcoal, with heat zones and times."),
    ("slow-roasting", "Slow roasting", r"(slow[- ]roast|roast at 1[0-4]\d ?°C|\b1[0-4]\d ?°C for [3-9] h)", "Low oven temperatures for many hours, until tender, with core temperatures."),
    ("baking-bread", "Bread baking", r"\b(proof|prove|bulk ferment|shape (into|the) (loaves|boules|rolls|baguettes)|knock back)\b", "Yeasted and sourdough breads with baker's percentages, proofing and baking."),
]

CSS = """<style>.ptq{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:14px 0}.ptq input{width:110px;font:inherit;padding:8px 10px;border:1px solid currentColor;border-radius:8px}.ptq .pre button{margin:2px}.ptq .pre button.on{font-weight:700;text-decoration:underline}
.hl{columns:2 280px;list-style:none;padding-left:0}.hl li{break-inside:avoid;margin:0;padding:5px 0}.hub details{border-top:1px solid rgba(127,127,127,.3);padding:8px 0}.hub{margin-top:14px}.hub summary{cursor:pointer;font-weight:600}.tq{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(260px,1fr))}.tq .card h2{margin-top:0;font-size:1.1rem}</style>"""

PT_JS = r"""(function(){var i=document.getElementById("pg");if(!i)return;var L="en";
function f(x,u){if(!(x>0))return"–";if(u=="pcs")return Math.ceil(x).toLocaleString(L)+" pcs";if(u=="ml")return x>=1000?(Math.round(x/100)/10).toLocaleString(L)+" L":Math.round(x).toLocaleString(L)+" ml";if(x>=100000)return Math.round(x/1000).toLocaleString(L)+" kg";if(x>=1000)return(Math.round(x/100)/10).toLocaleString(L)+" kg";return Math.round(x).toLocaleString(L)+" g"}
var pre=[].slice.call(document.querySelectorAll(".ptq .pre button"));
function set(v){v=Math.round(v);if(!(v>=1&&v<=5000))return;i.value=v;document.querySelectorAll("[data-pp]").forEach(function(c){c.textContent=f(v*+c.dataset.pp,c.dataset.u)});document.querySelectorAll(".pgn").forEach(function(c){c.textContent=v;var t=c.nextSibling;if(t&&t.data)t.data=t.data.replace(/^ guests?\b/,v==1?" guest":" guests")});
document.querySelectorAll("[data-href]").forEach(function(a){a.href=a.dataset.href+"?p="+v});pre.forEach(function(b){b.classList.toggle("on",+b.dataset.p==v)});if(window.tq1)tq1("site:portions")}
i.addEventListener("input",function(){set(+i.value)});i.addEventListener("change",function(){set(Math.min(5000,Math.max(1,+i.value||100)))});pre.forEach(function(b){b.addEventListener("click",function(){set(+b.dataset.p)})})})();"""


def fmt(x, u):
    if u == "pcs": return f"{-(-x // 1):,.0f} pcs"
    if u == "ml": return f"{x / 1000:,.1f} L" if x >= 1000 else f"{round(x):,} ml"
    if x >= 100000: return f"{round(x / 1000):,} kg"
    return f"{x / 1000:,.1f} kg" if x >= 1000 else f"{round(x):,} g"


def per(v, u):
    return f"{v:g} pcs" if u == "pcs" else f"{v:g} {u}"


def guest_box(default=100):
    return (f'<div class="ptq"><label for="pg"><b>Guests</b></label><input id="pg" type="number" min="1" max="5000" inputmode="numeric" value="{default}">'
            f'<span class="pre">{"".join(f"<button type=button data-p={x}{chr(32) + chr(99) + chr(108) + chr(97) + chr(115) + chr(115) + chr(61) + chr(111) + chr(110) if x == default else chr(32)}>{x}</button>" for x in (50, 100, 150, 200, 300))}</span>'
            f'<button class="btn pr" type="button" onclick="print()">Print</button></div>')


def main_cards(rows, products, rx, min_g):
    """Cards where a matching product is at least min_g per portion and at least a fifth of the heaviest ingredient."""
    r = re.compile(rx, re.I)
    match = {i for i, p in enumerate(products) if r.search(p[0])}
    out = []
    for a in rows:
        ing = a[10] or []
        if not ing: continue
        top = max(x[1] for x in ing)
        best = max((x[1] for x in ing if x[0] in match), default=0)
        if best >= min_g and best >= top * 0.2: out.append((best, a))
    return [a for _, a in out]


def build(ctx):
    rows, details, recipe_url, page, e, short, folders, products, out = (ctx[k] for k in ("rows", "details", "recipe_url", "page", "e", "short", "folders", "products", "out"))
    root = ctx["root"]
    rows = [a for a in rows if a[0] in recipe_url]
    urls = []
    open(os.path.join(out, "pt.js"), "w", encoding="utf-8").write(PT_JS)

    def card_list(cards, scaled=None, limit=None):
        cs = cards[:limit] if limit else cards
        return '<ul class="hl">' + "".join(f'<li><a href="{recipe_url[a[0]]}{f"?p={scaled}" if scaled else ""}"{f" data-href={chr(34)}{recipe_url[a[0]]}{chr(34)}" if scaled else ""}>{ctx["two_lines"](a[1])}</a></li>' for a in cs) + "</ul>"

    def grouped(cards):
        byf = {}
        for a in cards: byf.setdefault(a[2], []).append(a)
        h, n_open = "", 0
        for fi in sorted(byf, key=lambda k: (-len(byf[k]), folders[k][0])):
            cs = sorted(byf[fi], key=lambda a: a[1])
            h += f'<details{" open" if n_open < 12 or len(byf) < 4 else ""}><summary>{e(folders[fi][0])} ({len(cs)})</summary>{card_list(cs)}</details>'
            n_open += len(cs)
        # 400 cards were a page of 40 phone screens: the first collections stay open, the field opens the rest
        find = '<input class="cf tf" type="search" placeholder="Find a dish on this page" aria-label="Find a dish on this page">' if len(cards) > 30 else ""
        return f'{find}<div class="hub" data-tf><div class="tfs">{h}</div></div>'

    # ---------- item 5: ingredient and technique hubs ----------
    hub_cards, hub_url = {}, {}
    for slug, title, rx, min_g in HUBS:
        cs = main_cards(rows, products, rx, min_g)
        if len(cs) < 8: continue
        hub_cards[slug] = cs; hub_url[slug] = f"/ingredient/{slug}/"
    for slug, title, rx, min_g in HUBS:
        if slug not in hub_cards: continue
        cs = hub_cards[slug]; u = hub_url[slug]
        pq = next((f'<p>How much to buy per guest: <a href="/portions/{s}-per-person/">{e(n.lower())} per person, for 10 to 500 guests</a></p>' for s, n, *_r in PORTIONS if _r[5] == slug), "")
        body = (f'<p class="crumb"><a href="/recipes/">Tech cards</a> › <a href="/ingredient/">By ingredient</a></p><h1>{e(title)}: {len(cs):,} tech cards</h1>'
                f'<p class="lead">Professional tech cards where {e(title.lower())} is a main ingredient: grams, batch yield, method with temperatures and core temperatures, storage and the 14 allergens. Every card scales to your number of portions.</p>{pq}'
                f'{grouped(cs)}<div class="cta"><h2>Take them to the kitchen</h2><p>The same cards in the free Toquebook app: scale, order list for the whole menu, cook mode. Works offline.</p><div class="acts"><a class="btn p" href="/app/">Get the app</a></div></div>')
        page(u, f"{title} recipes for chefs: {len(cs):,} tech cards in grams | Toquebook"[:200], f"{len(cs):,} professional {title.lower()} tech cards in grams with yields, method, core temperatures, storage and allergens. Scale any card to your guests.", body + CSS, None, "en")
        urls.append(u)
    page("/ingredient/", "Tech cards by main ingredient | Toquebook", "Find professional tech cards by main ingredient: beef, chicken, fish, shellfish, vegetables, rice, pasta, cheese, chocolate and more.",
         '<p class="crumb"><a href="/recipes/">Tech cards</a></p><h1>Tech cards by main ingredient</h1><p class="lead">Every card where the ingredient carries the dish, grouped by collection.</p>'
         + '<ul class="dsh sbl">' + "".join(f'<li><a href="{hub_url[s]}">{small_pic(SUBJECT_PIC["ingredient"][s])}<span><b>{e(t)}</b><small>{len(hub_cards[s]):,} cards</small></span></a></li>' for s, t, *_x in HUBS if s in hub_cards) + "</ul>"
         + '<p><a href="/technique/">Tech cards by technique</a></p>' + CSS, None, "en")
    urls.append("/ingredient/")

    def method_text(rid):
        return " ".join(" ".join(c[3]) for c in details[rid].get("c", []) if len(c) > 3).lower()
    texts = {a[0]: method_text(a[0]) for a in rows if a[0] in details}
    tech_n = {}
    for slug, title, rx, lead in TECHNIQUES:
        r = re.compile(rx, re.I)
        cs = [a for a in rows if r.search(texts.get(a[0], ""))]
        if len(cs) < 8: continue
        tech_n[slug] = len(cs)
        u = f"/technique/{slug}/"
        body = (f'<p class="crumb"><a href="/recipes/">Tech cards</a> › <a href="/technique/">By technique</a></p><h1>{e(title)}: {len(cs):,} tech cards</h1>'
                f'<p class="lead">{e(lead)} Every card is in grams with temperatures, core temperatures, HACCP points and storage.</p>{grouped(cs)}')
        page(u, f"{title} recipes for chefs: {len(cs):,} tech cards | Toquebook"[:200], f"{len(cs):,} professional tech cards that use {title.lower()}: grams, temperatures, core temperatures, storage and allergens.", body + CSS, None, "en")
        urls.append(u)
    page("/technique/", "Tech cards by technique | Toquebook", "Professional tech cards by cooking technique: sous-vide, braising, confit, smoking, curing, fermentation, pickling, poaching, frying, grilling and bread.",
         '<p class="crumb"><a href="/recipes/">Tech cards</a></p><h1>Tech cards by technique</h1><p class="lead">Cards grouped by the technique in their method.</p>'
         + '<ul class="dsh sbl">' + "".join(f'<li><a href="/technique/{s}/">{small_pic(SUBJECT_PIC["technique"][s])}<span><b>{e(t)}</b><small>{tech_n[s]:,} cards</small></span></a></li>' for s, t, *_x in TECHNIQUES if s in tech_n) + "</ul>"
         + '<p><a href="/ingredient/">Tech cards by main ingredient</a></p>' + CSS, None, "en")
    urls.append("/technique/")

    # ---------- item 2: portions per person ----------
    all_rows = ""
    for slug, name, unit, (la, va), (lb, vb), lead, notes, hub in PORTIONS:
        u = f"/portions/{slug}-per-person/"
        trows = "".join(f'<tr><td class="num">{g:,}</td><td class="num">{fmt(g * va, unit)}</td><td class="num">{fmt(g * vb, unit)}</td></tr>' for g in GUESTS)
        cards = sorted(hub_cards.get(hub, []), key=lambda a: -(a[8] or 0))[:12] if hub else []
        cl = (f'<h2>Tech cards to cook it</h2><p class="note">Each card opens scaled to <span class="pgn">100</span> portions.</p>{card_list(cards, 100)}'
              f'<p><a href="{hub_url[hub]}">All {len(hub_cards[hub]):,} {e(name.lower())} tech cards</a></p>') if cards else ""
        how = "How many" if slug in ("prawns", "potatoes", "vegetables", "canapes") else "How much"
        q1, q2 = f"{how} {name.lower()} per person?", f"{how} {name.lower()} for 100 guests?"
        a2 = f"{fmt(100 * va, unit)} for a {la.lower()} and {fmt(100 * vb, unit)} for {lb[0].lower() + lb[1:]}."
        ld = {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
            {"@type": "Question", "name": q1, "acceptedAnswer": {"@type": "Answer", "text": lead}},
            {"@type": "Question", "name": q2, "acceptedAnswer": {"@type": "Answer", "text": a2}}]}
        body = (f'<p class="crumb"><a href="/plan/">Event planners</a> › <a href="/portions/">Quantities per person</a></p><h1>{how} {e(name.lower())} per person</h1>'
                f'<p class="lead">{e(lead)}</p>{guest_box()}'
                f'<div class="card"><p style="margin:0"><b>For <span class="pgn">100</span> guests:</b> <span data-pp="{va}" data-u="{unit}">{fmt(100 * va, unit)}</span> ({e(la.lower())}) or <span data-pp="{vb}" data-u="{unit}">{fmt(100 * vb, unit)}</span> ({e(lb[0].lower() + lb[1:])}).</p></div>'
                f'<h2>Quantities for 10 to 500 guests</h2><div class="tw"><table class="rt"><thead><tr><th class="num">Guests</th><th class="num">{e(la)}, {per(va, unit)}</th><th class="num">{e(lb)}, {per(vb, unit)}</th></tr></thead><tbody>{trows}</tbody></table></div>'
                f'<h2>Chef notes</h2><ul class="std">{"".join(f"<li>{e(x)}</li>" for x in notes)}</ul>'
                f'<p class="note">Rule-of-thumb weights from professional catering, as bought unless the note says cooked. Add 3 to 5 % for the pass and replacements; add about 10 % for guests doing physical work and take 10 % off for a light lunch.</p>{cl}'
                f'<div class="cta"><h2>Plan the whole menu</h2><p>The <a href="/plan/">event planners</a> turn a full menu into portions, kilos, one purchase list and a prep plan. The free app does it for your own dishes.</p><div class="acts"><a class="btn p" href="/plan/">Event planners</a><a class="btn" href="/app/">Get the app</a></div></div>'
                f'<h2>Other quantities</h2><p class="gl">{" ".join(f"<a href=/portions/{s}-per-person/>{e(n)}</a>" for s, n, *_x in PORTIONS if s != slug)}</p><script src="/pt.js" defer></script>')
        page(u, f"{how} {name.lower()} per person: chart for 10 to 500 guests | Toquebook", f"{lead} Quantities for 10 to 500 guests, chef notes and tech cards that scale to your number.", body + CSS, ld, "en")
        urls.append(u)
        all_rows += (f'<tr><td><a href="{u}">{small_pic(SUBJECT_PIC["portions"][slug], 44)}{e(name)}</a></td><td class="num">{per(va, unit)}<br><small class="note">{e(la)}</small></td><td class="num">{per(vb, unit)}<br><small class="note">{e(lb)}</small></td>'
                     f'<td class="num"><span data-pp="{va}" data-u="{unit}">{fmt(100 * va, unit)}</span></td><td class="num"><span data-pp="{vb}" data-u="{unit}">{fmt(100 * vb, unit)}</span></td></tr>')
    page("/portions/", "Food quantities per person: catering chart for 10 to 500 guests | Toquebook",
         "How much meat, fish, potatoes, rice, pasta, vegetables, sauce, bread, dessert, canapés, coffee and wine per guest, plated and buffet. Type your guest count and every number follows.",
         f'<p class="crumb"><a href="/plan/">Event planners</a></p><h1>Food quantities per person</h1><p class="lead">How much to buy and cook per guest, the way banquet kitchens plan it. Type your guest count: the last two columns follow.</p>{guest_box()}'
         f'<div class="tw"><table class="rt qt"><thead><tr><th>Food</th><th class="num">Per guest</th><th class="num">Per guest</th><th class="num">For <span class="pgn">100</span> guests</th><th class="num">For <span class="pgn">100</span> guests</th></tr></thead><tbody>{all_rows}</tbody></table></div>'
         '<p class="note">Meat and fish as bought, raw and boneless unless the note says otherwise; rice and pasta dry. Add 3 to 5 % for the pass and replacements.</p>'
         '<div class="cta"><h2>A whole menu, planned</h2><p>Ready menus for 50 to 300 guests with a purchase list and a prep plan: the <a href="/plan/">event planners</a>.</p></div><script src="/pt.js" defer></script>' + CSS,
         {"@context": "https://schema.org", "@type": "Dataset", "name": "Food quantities per person for catering", "description": "Per-guest quantities for plated and buffet service, from a professional banquet kitchen.", "creator": {"@type": "Organization", "name": "Toquebook", "url": "https://toquebook.app"}, "isAccessibleForFree": True}, "en")
    urls.append("/portions/")

    # ---------- item 3: templates ----------
    tdir = os.path.join(root, "tools", "site-data", "templates")
    meta = json.load(open(os.path.join(tdir, "templates.json"), encoding="utf-8"))
    os.makedirs(os.path.join(out, "templates", "files"), exist_ok=True)
    for f in os.listdir(tdir):
        if f.endswith((".xlsx", ".pdf")): shutil.copy(os.path.join(tdir, f), os.path.join(out, "templates", "files", f))
    tcards = ""
    for T in meta:
        u = f'/templates/{T["slug"]}/'
        dl = "".join(f'<a class="btn{" p" if i == 0 else ""}" href="/templates/files/{fn}" download>{"Excel" if fn.endswith(".xlsx") else "PDF"} ({os.path.getsize(os.path.join(tdir, fn)) // 1024 + 1} KB)</a>' for i, fn in enumerate(T["files"]))
        body = (f'<p class="crumb"><a href="/templates/">Free kitchen templates</a></p><h1>{e(T["h1"])}</h1><p class="lead">{e(T["lead"])}</p><div class="acts">{dl}</div>'
                f'<h2>What is inside</h2><ul class="std">{"".join(f"<li>{e(x)}</li>" for x in T["inside"])}</ul>'
                f'<h2>Columns</h2><p>{", ".join(e(c) for c in T["columns"])}</p>'
                f'<p class="note">Free to use, change and print in your kitchen. No sign-up.</p>'
                f'<div class="cta"><h2>{e(T["app_h"])}</h2><p>{e(T["app_p"])}</p><div class="acts"><a class="btn p" href="/app/">Get the free app</a></div></div>'
                f'<h2>Other templates</h2><ul class="list">{"".join(f"<li><a href=/templates/{o[chr(115) + chr(108) + chr(117) + chr(103)]}/>{e(o[chr(104) + chr(49)])}</a></li>" for o in meta if o is not T)}</ul>')
        page(u, T["title"], T["desc"], body + CSS, {"@context": "https://schema.org", "@type": "DigitalDocument", "name": T["h1"], "description": T["desc"], "isAccessibleForFree": True, "url": "https://toquebook.app" + u, "publisher": {"@type": "Organization", "name": "Toquebook"}}, "en")
        urls.append(u)
        tcards += f'<li><img src="{art_src(SUBJECT_PIC["templates"][T["slug"]], True)}" alt="" width="128" height="128" loading="lazy" decoding="async"><div><h2><a href="{u}">{e(re.sub(" [(](Excel|PDF).*[)]$", "", T["h1"]))}</a></h2><p>{e(T["lead"])}</p><p class="note">{" and ".join("Excel" if f.endswith(".xlsx") else "PDF" for f in T["files"])}</p></div></li>'
    page("/templates/", "Free kitchen templates: tech card, food cost, HACCP logs, allergen matrix | Toquebook",
         "Free Excel and PDF templates for professional kitchens: tech card with scaling, food cost calculator, fridge and freezer temperature log, cooling log, 14-allergen matrix and an order sheet.",
         f'<h1>Free kitchen templates</h1><p class="lead">Excel and PDF files a kitchen uses every day. Download, print, change them: no sign-up.</p><ul class="evs">{tcards}</ul>' + CSS, None, "en")
    urls.append("/templates/")

    # ---------- item 4: FAQ for search and AI answers ----------
    faq = FAQ(hub_url)
    ld = {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": re.sub(r"<[^>]+>", "", a)}} for q, a in faq]}
    page("/faq/", "Chef questions: tech cards, scaling, food cost, portions, HACCP | Toquebook",
         "Short answers from a working chef: what a tech card is, how to scale a recipe, food cost percentage, quantities per guest, core temperatures, cooling and the 14 allergens.",
         '<h1>Questions chefs ask</h1><p class="lead">Short answers from a working banquet chef, with links to the tools and tech cards.</p><div class="faq">'
         + "".join(f"<details open><summary>{e(q)}</summary><p>{a}</p></details>" for q, a in faq) + "</div>", ld, "en")
    urls.append("/faq/")
    return urls


def FAQ(hub_url):
    return [
        ("What is a tech card in a professional kitchen?", 'A tech card (technical recipe card) is the kitchen\'s written standard for one dish: every ingredient in grams, the batch yield and portion weight, a numbered method with temperatures and times, core temperatures, storage, allergens and the plating step. It lets any cook make the dish the same way. See <a href="/standard/">how Toquebook cards are written</a>.'),
        ("How do I scale a recipe for more portions?", 'Divide the portions you need by the portions the recipe makes and multiply every ingredient by that factor. A sauce for 6 portions scaled to 80 is a factor of 13.3. Round salt, spices and gelatine carefully and taste. Every Toquebook card does it for you: add <code>?p=80</code> to its address, or use the <a href="/tools/">recipe scaler</a>.'),
        ("How do I calculate food cost percentage?", 'Food cost % = cost of the ingredients in one portion ÷ selling price without VAT × 100. A dish that costs €3.20 and sells for €12 net runs at 26.7 %. Most restaurants aim for 25 to 35 %. The <a href="/tools/">food cost calculator</a> gives the menu price from a target percentage, and the <a href="/templates/food-cost-calculator/">Excel template</a> does it for a whole recipe.'),
        ("How much food per person for a banquet?", 'For a plated main: about 200 g of raw boneless meat or 160 g of fish fillet, 180 g of potatoes, 120 g of vegetables and 60 ml of sauce per guest. On a buffet with several mains, about 120 g of each meat. The <a href="/portions/">quantities chart</a> has 21 foods for 10 to 500 guests.'),
        ("How many canapés per person?", 'Five pieces per guest for an hour before a dinner. For a two-hour reception with no meal, 12 pieces per guest; after the first hour guests eat about 3 an hour. See <a href="/portions/canapes-per-person/">canapés per person</a>.'),
        ("What core temperature makes meat and fish safe?", 'Poultry and minced meat: 75 °C in the thickest part (or 70 °C for 2 minutes). Reheating: at least 75 °C. Hot holding: at least 63 °C. Whole cuts of beef and lamb can be served below that when the outside is seared. The <a href="/tools/">doneness tool</a> lists temperatures by cut.'),
        ("How fast must cooked food be cooled?", 'Cool cooked food below 10 °C within 90 minutes, then store it at 0 to 5 °C. Spread it in shallow trays, use a blast chiller or an ice bath, and record the times in a <a href="/templates/cooling-log/">cooling log</a>.'),
        ("What are the 14 allergens in the EU?", 'Cereals containing gluten, crustaceans, eggs, fish, peanuts, soybeans, milk, nuts, celery, mustard, sesame, sulphites (above 10 mg per kg or litre), lupin and molluscs. Every Toquebook card lists them, and the <a href="/templates/allergen-matrix/">allergen matrix template</a> covers a whole menu.'),
        ("What is the difference between gross and net weight?", 'Gross (as-bought) weight is what you order; net weight is what is left after peeling, trimming and boning. Yield % = net ÷ gross × 100. Carrots yield about 85 %, a whole salmon about 60 % as skinless fillet. Order by gross weight: the <a href="/tools/">trim calculator</a> converts.'),
        ("What temperature should a kitchen fridge and freezer be?", 'Fridges at 0 to 5 °C (legal maximum 8 °C in the UK), freezers at −18 °C or colder. Check and record them at least twice a day in a <a href="/templates/fridge-freezer-temperature-log/">temperature log</a>.'),
        ("Does Toquebook show cups, ounces and °F?", 'Yes. Home recipes and weeks have a switch between grams and US cups, with ounces, pounds, inches and °F. Tech cards stay in grams, because a kitchen weighs, and show ounces and °F beside them to readers in the US. The <a href="/tools/kitchen-unit-converter/">unit converter</a> turns cups into grams for butter, flour, sugar and more.'),
        ("Is there something for cooking at home?", 'Yes. <a href="/52-weeks/">52 weeks of dinners</a> has three dishes for each week, one shopping list and one cooking session. Every dish also has <a href="/meal-prep/recipes/">its own page</a> for 2 to 8 portions, in spoons and grams, with how long it keeps.'),
        ("Is Toquebook free?", 'Yes. The library of tech cards, the calculators, the templates and the Android app are free, with no ads and no account needed. The app also works offline. A chef can write tech cards for your own menu as a paid service.'),
    ]
