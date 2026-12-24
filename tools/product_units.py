#!/usr/bin/env python3
"""Solid products are bought by weight, not in litres, and each product stands in the section where it is sold.

The keyword rules of build_order_lines.py read "linGUIne"-like names, "bones for broth" or "tea leaves" as drinks.
SOLID is the guard for new products, FIX the list of names that went wrong before. check_cards.py calls problems().

Usage: python3 tools/product_units.py [--check]   (writes index.json; can be run again after a merge)
"""
import json, re, sys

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
WEIGHT = {"Tomatoes in juice", "Cultured cream starter", "Chestnut cream, sweetened"}


def wanted(name, sec, unit):
    """(section, unit) as they should be."""
    if name in SECTION:
        sec = SECTION[name]
    elif unit == "L" and STOCK.search(name) and not SOLID.search(name):
        sec = ST
    return sec, "kg" if unit == "L" and (SOLID.search(name) or name in WEIGHT) else unit


def problems(products):
    return [f"{p[0]}: {p[1]} {p[2]} should be {' '.join(map(str, w))}" for p in products if (w := wanted(p[0], p[1], p[2])) != (p[1], p[2])]


if __name__ == "__main__":
    D = json.load(open("index.json", encoding="utf-8"))
    bad = problems(D["products"])
    print("\n".join(bad), f"\n{len(bad)} products")
    if "--check" in sys.argv:
        sys.exit(bool(bad))
    for p in D["products"]:
        p[1], p[2] = wanted(p[0], p[1], p[2])
    with open("index.json", "w", encoding="utf-8") as f:
        json.dump(D, f, ensure_ascii=False, separators=(",", ":"))
