#!/usr/bin/env python3
"""Solid products are bought by weight, not in litres, each product stands in the section where it is sold,
and water from the tap, ice and the cooking liquid of the dish itself are on no order list.

The keyword rules of build_order_lines.py read "linGUIne"-like names, "bones for broth" or "tea leaves" as drinks.
SOLID is the guard for new products, FIX the list of names that went wrong before,
product_shelf.txt the rest of them by section, product_trim.txt what peeling and trimming takes (grams on the board -> grams to buy).
check_cards.py calls problems().

Usage: python3 tools/product_units.py [--check]   (writes index.json; can be run again after a merge)
"""
import json, os, re, sys

M, F, DA, V, H, DR, O, ST = range(8)
SOLID = re.compile(r"\b(durum|pasta (shells|\()|linguine|spaghetti|rigatoni|farfalle|semolina|bread(?! sauce)|biscuits?|sponge|cheese|ricotta|bones?(?! broth)|fillets?|anchovies|tuna|tea leaves|(milk|syrup) powder|milk chocolate|instant coffee|ground coffee|stock cubes|cream of tartar|bicarbonate of soda|kefir grains|(halves|cherries|plums|peaches|jackfruit|ginger) in syrup|in vinegar)\b|extra-fine ground", re.I)
STOCK = re.compile(r"\b(stock|broth)\b(?! cubes)", re.I)
FIX = {
    M: "Beef bones for broth|Chicken bones for broth|Pork bones & trotters for broth",
    F: "Red drum or sea bass fillets|Anchovies in oil|Anchovy fillets in oil",
    DA: "Aged sheep cheese, brandy",
    DR: "Durum linguine, dried|Durum farfalle, dried|Durum rigatoni, dried|Durum spaghetti, dried|Durum wheat semolina|Canned tuna in olive oil|Tomatoes in juice|Plain tea biscuits|Cream of tartar|Bicarbonate of soda|Malted milk powder|Apricot halves in syrup|Morello cherries in syrup|Sour cherries in syrup|Peaches in syrup|Plums in syrup (Elvas plums)|Jackfruit in syrup, drained|Chestnut cream, sweetened|Almond milk|Soy milk|Soy milk, unsweetened|Plant milk, oat",
    O: "Umeboshi plum vinegar|Chilli vinegar|Garlic oil|Garlic-infused oil|Chicken fat or sesame oil|Lemon-lime soda|Liqueur, banana|Rosemary syrup|Balsamic cream|Irish cream liqueur",
}
SECTION = {n: s for s, names in FIX.items() for n in names.split("|")}
sec = None
for line in open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "product_shelf.txt"), encoding="utf-8"):
    if m := re.match(r"# (\d) ", line):
        sec = int(m[1])
    elif line.strip() and not line.startswith("#"):
        for n in line.strip().split("|"):
            SECTION.setdefault(n, sec)
TRIM = {}
for line in open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "product_trim.txt"), encoding="utf-8"):
    if line.strip() and not line.startswith("#"):
        k, _, names = (x.strip() for x in line.split("|"))
        TRIM.update({n.strip(): float(k) for n in names.split(";")})
WEIGHT = {"Tomatoes in juice", "Cultured cream starter", "Chestnut cream, sweetened"}

NOT_BOUGHT = re.compile(r"^((hot|warm|cold|boiling|ice|iced|lukewarm|salted) )?water( ?\(.*\)|,.*)?$|^(pasta|pasta cooking|bean cooking|soaking) (water|liquid)$|^(poaching|cooking) liquid, |^(bacon|beef) cooking liquor$|^(crushed ice|ice, (crushed|shaved))$|^dough yield$", re.I)


def wanted(name, sec, unit):
    """(section, unit) as they should be."""
    if name in SECTION:
        sec = SECTION[name]
    elif unit == "L" and STOCK.search(name) and not SOLID.search(name):
        sec = ST
    return sec, "kg" if unit == "L" and (SOLID.search(name) or name in WEIGHT) else unit


def trim(name, factor):
    """Grams to buy for 1 g on the board."""
    return TRIM.get(name, factor)


def bought(products, lines):
    """The product lines of one recipe without what nobody buys."""
    return [x for x in lines if not NOT_BOUGHT.search(products[x[0]][0])]


def problems(products, recipes=()):
    return [f"{a[1]}: water or ice on the order list" for a in recipes if len(bought(products, a[10])) < len(a[10])] + [f"{p[0]}: {p[1]} {p[2]} should be {' '.join(map(str, w))}" for p in products if (w := wanted(p[0], p[1], p[2])) != (p[1], p[2])] + [f"{p[0]}: buy factor {p[3]} should be {trim(p[0], p[3])}" for p in products if trim(p[0], p[3]) != p[3]]


if __name__ == "__main__":
    D = json.load(open("index.json", encoding="utf-8"))
    bad = problems(D["products"], D["r"])
    print("\n".join(bad), f"\n{len(bad)} to correct")
    if "--check" in sys.argv:
        sys.exit(bool(bad))
    for p in D["products"]:
        p[1], p[2] = wanted(p[0], p[1], p[2])
        p[3] = trim(p[0], p[3])
    for a in D["r"]:
        a[10] = bought(D["products"], a[10])
    with open("index.json", "w", encoding="utf-8") as f:
        json.dump(D, f, ensure_ascii=False, separators=(",", ":"))
