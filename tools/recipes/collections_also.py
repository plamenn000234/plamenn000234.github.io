#!/usr/bin/env python3
"""Show existing library cards in thin theme collections too, via the "also" field (analysis 10.12.2026, item 7).

Stocks, Fonds & Consommés had 17 own cards while ~50 stock, fond, dashi and consommé cards lived in
other collections; Gelato & Frozen Desserts had 64 while ~60 ice creams, sorbets, granitas and
semifreddi lived elsewhere. A card keeps its home collection; it is only listed here as well.
Idempotent.  Usage: python3 tools/recipes/collections_also.py [--dry]
"""
import os, re, sys, unicodedata
sys.path.insert(0, os.path.dirname(__file__))
import jsonio

ROOT = os.path.join(os.path.dirname(__file__), "..", "..")


def fold(s):
    return "".join(c for c in unicodedata.normalize("NFD", s) if unicodedata.category(c) != "Mn").lower()


RULES = [
    # collection name, courses, pattern on the head name (before the first " · "), exclude
    ("Stocks, Fonds & Consommés", (3, 7),
     r"(\bstock|\bfond\b|\bfondo\b|\bfumet|\bdashi|\bconsomme|\bbroth\b|bouillon|\bbrodo\b|^glace de )",
     r"syrup|dumpling|barley|noodle|soup|tofu|ramen bowl|in brodo|caldo|scotch broth|hot pot"),
    ("Gelato & Frozen Desserts", (8,),
     r"(gelato|ice cream|sorbet|sorbetto|granita|semifreddo|kulfi|frozen yoghurt|nougat glace|vacherin glace|bastani|pagoto|lollies|lolly)",
     r"sundae bar|fondant|cake"),
]


def main():
    dry = "--dry" in sys.argv
    D = jsonio.load(os.path.join(ROOT, "index.json"))
    names = [f[0] for f in D["folders"]]
    for cname, courses, pat, ex in RULES:
        fi = names.index(cname)
        add = []
        for r in D["r"]:
            head = fold(r[1].split(" · ")[0])
            if r[2] == fi or fi in r[9] or (r[12] or [-1])[0] not in courses:
                continue
            if re.search(pat, head) and not re.search(ex, fold(r[1])):
                r[9].append(fi)
                add.append(r)
        print(f"{cname}: +{len(add)}")
        for r in add:
            print("   ", r[0], r[1][:70], "|", names[r[2]])
    if not dry:
        jsonio.save(os.path.join(ROOT, "index.json"), D)


if __name__ == "__main__":
    main()
