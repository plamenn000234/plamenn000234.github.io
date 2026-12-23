"""Which cards lead with a foreign dish name and give the plain English one second:
"Joues de Bœuf au Vin Rouge · Braised Beef Cheeks · ..." -> home cooks see "Braised Beef Cheeks" first.
The stored name never changes (links, site addresses and search depend on it), only the order on the My week screens."""
import json, os, re, collections

# names a home cook knows without a translation stay first
KNOWN = set("""tiramisu tiramisù hummus houmous baba ganoush ganouj risotto lasagne lasagna carbonara bolognese ragù ragu paella moussaka musaka goulash gulasch gnocchi ravioli tortellini
cannelloni ramen pho sushi teriyaki kimchi bibimbap bulgogi satay rendang laksa pad thai biryani korma masala tikka vindaloo madras dhal dal naan samosa samosas tacos burrito burritos enchiladas quesadilla
quesadillas fajitas guacamole nachos ceviche empanadas chimichurri gazpacho tortilla tzatziki souvlaki gyros falafel tabbouleh tabouleh shawarma kebab baklava ratatouille quiche lorraine cassoulet bourguignon
coq brûlée brulee croissant croissants brioche focaccia ciabatta pizza margherita calzone bruschetta minestrone pesto panna cotta gelato cannoli panettone stollen strudel schnitzel
pretzel pretzels borscht pierogi stroganoff blini paprikash tagine tajine couscous shakshuka jambalaya gumbo chowder cheesecake brownies muffins pancakes waffles scones macarons madeleines profiteroles
eclairs éclairs tatin dauphinois niçoise nicoise caprese caesar tempura gyoza miso udon soba katsu yakitori edamame tofu piccata saltimbocca osso buco ossobuco parmigiana arancini
mole pozole churros flan sangria spanakopita dolma dolmades pierogies halloumi""".split())
DISH = re.compile(r"\b(?:soups?|stews?|stewed|braised|braise|roast(?:ed)?|baked|grilled|fried|pan-fried|stuffed|poached|steamed|smoked|cured|pickled|marinated|boiled|simmered|slow-cooked|pot|pies?|tarts?|cakes?|breads?|buns?|rolls?|loaf|"
                  r"biscuits?|cookies|pastr(?:y|ies)|puddings?|dumplings?|noodles?|pancakes?|fritters?|salads?|slaw|dips?|spread|sauces?|curry|casserole|gratin|omelette|eggs?|meatballs?|sausages?|skewers?|kebabs?|patties|broth|chowder|"
                  r"porridge|flatbreads?|sandwich|wraps?|parcels?|cutlets?|escalopes?|chops?|steaks?|hash|bake|pilaf|rice|beans|lentils|mash|terrine|pâté|jelly|cream|custard|mousse|ice cream|sorbet|jam|relish|drink|punch|tea|coffee|doughnuts?|crêpes?|cheesecake|"
                  r"cheeks?|shanks?|ribs|shoulder|leg|breasts?|chicken|beef|pork|lamb|veal|duck|fish|cod|salmon|prawns?|squid|mussels)\b", re.I)
GARNISH = re.compile(r"\b(?:jam|relish|cream|sauce|jelly|mash|salad|slaw|rice|dressing|butter|gravy|custard|noodles|beans|broth|dip)$", re.I)
SMALL = {"the", "with", "and", "in", "of", "on", "for", "a", "an", "to", "or", "from", "by"}
words = lambda s: re.findall(r"[^\W\d_]+(?:['’][^\W\d_]+)?", s)


def plain_second(rows):
    c = collections.Counter()
    for f in os.listdir("r"):
        if f.endswith(".json"):
            for d in json.load(open("r/" + f, encoding="utf-8")).values():
                for comp in d["c"]:
                    for s in comp[3]: c.update(w for w in words(s) if w.islower())
    eng = {w for w, n in c.items() if n >= 12}
    out = set()
    for r in rows:
        p = r[1].split(" · ")
        if len(p) < 2: continue
        a, b = words(p[0]), [w for w in words(p[1])]
        la = [w.lower() for w in a if len(w) > 2]
        if not la or any(w in KNOWN for w in la): continue
        unknown = [w for w in la if w not in eng]
        lb = [w.lower() for w in b if w.lower() not in SMALL]
        if len(unknown) * 2 < len(la) or len(lb) < 2: continue
        if any(w in eng and DISH.fullmatch(w) for w in la): continue  # "Dilly Beans", "Potato Latkes": plain enough
        if len(lb) == 2 and GARNISH.search(p[1]) and (r[12] or [-1])[0] not in (6, 7): continue  # "Comté Sablé · Onion Jam"
        if not DISH.search(p[1]) or "," in p[1].split(" with ")[0]: continue
        # places and people ("Corfu Veal", "Bulgarian Pea Stew") are capitalised everywhere, so one unknown word is fine
        if sum(w in eng for w in lb) * 2 < len(lb): continue
        out.add(r[0])
    return out
