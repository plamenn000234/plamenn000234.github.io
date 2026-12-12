#!/usr/bin/env python3
"""Show existing library cards in thin theme collections too, via the "also" field (analysis 10.12.2026, item 7).

Stocks, Fonds & Consommés had 17 own cards while ~50 stock, fond, dashi and consommé cards lived in
other collections; Gelato & Frozen Desserts had 64 while ~60 ice creams, sorbets, granitas and
semifreddi lived elsewhere. A card keeps its home collection; it is only listed here as well.
10.12 (second pass, collection check): Vegetarian Mains had 40 cards while ~240 real vegetarian main
courses (portion >= 200 g, not sides, sauces, breads or sandwiches) lived in cuisine and diet collections;
steaks, game, burgers, sandwiches and raw-bar dishes likewise sat outside their theme collections.
Idempotent.  Usage: python3 tools/recipes/collections_also.py [--dry]
"""
import os, re, sys, unicodedata
sys.path.insert(0, os.path.dirname(__file__))
import jsonio

ROOT = os.path.join(os.path.dirname(__file__), "..", "..")


def fold(s):
    return "".join(c for c in unicodedata.normalize("NFD", s) if unicodedata.category(c) != "Mn").lower()


VEG_SUBX = r"side|bread|sauce|sweet|breakfast|dessert|snack|break\b|amuse|canap|starter|appeti|meze|tapas|dip|condiment|pickle|preserve|drink|soup|salad jar|the menu|base"
VEG_NX = r"sauce|jelly|shot|relish|^plant-based menu|crepe|poffertjes|pancake|waffle|porridge|smoothie|\btoast\b|soup|\bdip\b|bread|flatbread|\bpot\b|\bjar\b|sandwich|baguette|stock|brodo|broth|lunch bag|assembly|\bspec\b|focaccia|\bmelt\b|^burrata"


def veg_main(r):  # vegetarian or vegan, a main-course portion, not a part or a side
    return r[11] >= 1 and (r[5] or 0) >= 200 and not re.search(VEG_SUBX, fold(r[3] or ""))


RULES = [
    # collection name, courses (None = any), pattern on the head name (before the first " · "), exclude on the whole name, extra test
    ("Stocks, Fonds & Consommés", (3, 7),
     r"(\bstock|\bfond\b|\bfondo\b|\bfumet|\bdashi|\bconsomme|\bbroth\b|bouillon|\bbrodo\b|^glace de )",
     r"syrup|dumpling|barley|noodle|soup|tofu|ramen bowl|in brodo|caldo|scotch broth|hot pot"),
    ("Gelato & Frozen Desserts", (8,),
     r"(gelato|ice cream|sorbet|sorbetto|granita|semifreddo|kulfi|frozen yoghurt|nougat glace|vacherin glace|bastani|pagoto|lollies|lolly)",
     r"sundae bar|fondant|cake"),
    ("Vegetarian Mains", (4,), r".", VEG_NX, veg_main),
    ("Grill & Steak", (4,),
     r"(steak|ribeye|rib-eye|sirloin|striploin|t-bone|tomahawk|entrecote|cote de b|onglet|bavette|picanha|flank|hanger|porterhouse)",
     r"celeriac|cauliflower|cabbage|tuna|salmon|swordfish|vegan|seitan|tofu|mushroom|fish|sandwich|\bpie\b|tartare|pudding|kidney|sauce for|butter for|chicken|breadfruit|halibut|swiss steak"),
    ("Game", (1, 3, 4),
     r"(venison|pheasant|partridge|grouse|wild boar|\bboar\b|rabbit|\bhare\b|pigeon|quail|reindeer|\belk\b|guinea fowl|wild duck|mallard|woodcock|roe deer|chamois|deer)",
     r"vegan|sauce for|marinade|rabbitfish"),
    ("Burgers", (1, 4), r"burger", r"\bbun\b|sauce|relish|patty mix|labskaus"),
    ("Sandwiches", (0, 1, 4),
     r"(sandwich|toastie|panini|banh mi|croque (?:monsieur|madame)|\bclub\b|bocadillo|tramezzin|smorrebrod|reuben|po' ?boy|muffuletta|cubano|tosti)",
     r"bread for|loaf|sandwich side"),
    ("Seafood & Raw Bar", None,
     r"(ceviche|crudo|sashimi|oysters?\b|tuna tartare|salmon tartare|tartare of (tuna|salmon|sea)|aguachile|tiradito|\bpoke\b|carpaccio of (tuna|salmon|scallop)|raw bar|plateau de fruits)",
     r"vegan|tofu|mushroom|watermelon|sauce|mignonette|oyster sauce|oyster mushroom|prosciutto|pizza|leche de tigre for|emulsion|stew|\bpie\b|tempura|chicken oyster|charbroiled"),
]


def main():
    dry = "--dry" in sys.argv
    D = jsonio.load(os.path.join(ROOT, "index.json"))
    names = [f[0] for f in D["folders"]]
    for cname, courses, pat, ex, *more in RULES:
        test = more[0] if more else (lambda r: True)
        fi = names.index(cname)
        add = []
        for r in D["r"]:
            head = fold(r[1].split(" · ")[0])
            if r[2] == fi or fi in r[9] or (courses and (r[12] or [-1])[0] not in courses):
                continue
            if re.search(pat, head) and not re.search(ex, fold(r[1])) and test(r):
                r[9].append(fi)
                add.append(r)
        print(f"{cname}: +{len(add)}")
        for r in add:
            print("   ", r[0], r[1][:70], "|", names[r[2]])
    if not dry:
        jsonio.save(os.path.join(ROOT, "index.json"), D)


if __name__ == "__main__":
    main()
