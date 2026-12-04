"""Merge tiny subsections (<= 3 cards) into a sibling subsection (plan item 3, 04.12.2026).

Updates index.json row[3] and the 'at Collection / Sub' lines in tools/recipes/*.txt,
so re-running add_recipes keeps the new placement. Safe to re-run.
"""
import json, glob, re, unicodedata

MERGE = {
    ("Après-Ski", "Sweet"): "Snacks & Shared Plates",
    ("Bakery & Bread", "Butters, Dips & Starters"): "Bread Basket Loaves & Rolls",
    ("Bar & Lounge", "Soups"): "Pasta, Risotto & Mains",
    ("Batch Cocktails & Event Punches", "Station & Service"): "Pre-Batched Classics",
    ("Batch Cocktails & Event Punches", "Sparkling & Frozen"): "Punch Bowls & Sangria",
    ("Cheese Course & Trolley", "Warm Cheese"): "Plated Cheese Courses",
    ("Creole", "Soups"): "Main Courses",
    ("Creole", "Garnishes & Sides"): "Main Courses",
    ("Fermentation & Pickling", "Cultures & Koji"): "Lacto-Ferments & Kimchi",
    ("Garde Manger & Charcuterie", "Boards & Platters"): "House Cures & Smoked",
    ("House Dairy & Cheese-Making", "Brined & Halloumi"): "Fresh Cheeses",
    ("House Dairy & Cheese-Making", "Yoghurt & Cream Cheese"): "Cultured Cream & Butter",
    ("Island Resort", "Indian Ocean"): "Maldivian",
    ("Prep & Mise en Place", "Doughs & Breads"): "Batters, Breadings & Thickeners",
    ("Room Service & Snacks", "Sweet & Light"): "Late-Night Snacks",
    ("Salumi & Dry-Curing", "Cure Basics & Protocols"): "Quick Cures & Service",
    ("Soups", "Asian Soups"): "Meat & Broth Soups",
    ("Sugar & Chocolate Décor", "Pastes, Icing & Piped Décor"): "Sugar Work & Isomalt",
    ("Zero-Waste & By-Product Kitchen", "Condiments & Seasonings"): "Vegetable & Fruit Trim",
    ("Sourdough & Long-Fermentation Bread", "Levain & Method"): "Wheat & Wholegrain Loaves",
    ("Viennoiserie Lab", "Lamination Technique"): "Croissant Variations",
    ("Bonbons & Confectionery", "Technique & Reference"): "Moulded Bonbons",
    ("Asian Pâtisserie", "Bases & Reference"): "Hong Kong & Chinese Bakery",
    ("Stocks, Fonds & Consommés", "Reference"): "Stocks (Fonds)",
    ("Stocks, Fonds & Consommés", "Glaces & Aspics"): "Consommés",
}

d = json.load(open("index.json"))
F = d["folders"]
subs = {}
for r in d["r"]:
    subs.setdefault(F[r[2]][0], set()).add(r[3])

def nf(s):
    return unicodedata.normalize("NFC", s)

# Same-name subsections that differ only in Unicode form (e.g. Turkish İ): fold into the commonest spelling.
from collections import Counter
cnt = Counter((F[r[2]][0], r[3]) for r in d["r"])
for (f, s), n in list(cnt.items()):
    for (f2, s2), n2 in cnt.items():
        if f == f2 and s != s2 and nf(s).casefold() == nf(s2).casefold() and n < n2:
            MERGE[(f, s)] = s2

moved = Counter()
for r in d["r"]:
    k = (F[r[2]][0], r[3])
    if k in MERGE:
        assert MERGE[k] in subs[k[0]], k
        r[3] = MERGE[k]
        moved[k] += 1

open("index.json", "w").write(json.dumps(d, ensure_ascii=False, separators=(",", ":")))

for p in glob.glob("tools/recipes/*.txt"):
    s = open(p).read(); o = s
    for (f, sub), to in MERGE.items():
        s = re.sub(r"^(at " + re.escape(f) + r" / )" + re.escape(sub) + r"(?= ·| *$)", lambda m: m.group(1) + to, s, flags=re.M)
    if s != o:
        open(p, "w").write(s)

for k, n in sorted(moved.items()):
    print(n, " / ".join(k), "->", MERGE[k])
