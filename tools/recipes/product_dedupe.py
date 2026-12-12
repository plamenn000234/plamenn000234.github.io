#!/usr/bin/env python3
"""Merge duplicate order products (analysis 10.12.2026, item 6).

The order list and food cost add up recipe lines by product. The same bought item often had
several product rows ("Coriander" twice, "Orange"/"Oranges", "Fresh ginger"/"Ginger",
"Onion, rough cut", "Butter, browned", "Sparkling water, iced"). Lines of such rows are moved
to one canonical row, so they add up to one order line and share one price.

Rows are NOT deleted (recipe lines and saved filters point at product positions); a merged row
just has no recipe lines left. Rules, all within the same unit:
  1. identical names (case and accents ignored);
  2. a kitchen-state suffix that is not a different purchase: rough cut, bruised, chilled, iced ...;
  3. "Fresh X" when "X" exists, only for items bought fresh anyway (FRESH);
  4. singular/plural only.
The canonical row is the one most recipes use.

Usage: python3 tools/recipes/product_dedupe.py [--dry]
"""
import os, re, sys, unicodedata
from collections import Counter, defaultdict

sys.path.insert(0, os.path.dirname(__file__))
import jsonio

ROOT = os.path.join(os.path.dirname(__file__), "..", "..")
STATE = r"rough cut|roughly chopped|chopped|diced|sliced|bruised|browned|sauteed|marinade|chilled|ice.cold|iced|cold|warm|for dusting|dusting|halves|whole head|crack|cracked|spears|breakfast|for garnish|garnish|to finish|for frying|for greasing|extra"


FRESH = {"ginger", "sage", "horseradish", "red chilli", "breadcrumbs", "white breadcrumbs", "orange juice, fresh"}
# hand-checked pairs: same bought item under another name
EXTRA = {"flour, plain": "flour", "flour, plain wheat": "flour", "flour, wheat": "flour", "whole milk 3.5%": "milk 3.5%",
         "fresh orange juice": "orange juice, fresh", "condensed milk, sweet": "condensed milk, sweetened",
         "black pepper, cracked": "black peppercorns"}


def fold(s):
    return re.sub(r"\s+", " ", "".join(c for c in unicodedata.normalize("NFD", s) if unicodedata.category(c) != "Mn").lower()).strip()


def sing(s):
    s = re.sub(r"ies\b", "y", s)
    s = re.sub(r"oes\b", "o", s)
    return re.sub(r"(?<![su])s\b", "", s)


def main():
    dry = "--dry" in sys.argv
    D = jsonio.load(os.path.join(ROOT, "index.json"))
    P = D["products"]
    use = Counter(pi for r in D["r"] for pi, _ in r[10])
    by = defaultdict(list)
    for i, p in enumerate(P):
        by[(fold(p[0]), p[2])].append(i)

    def canon(ids):
        return max(ids, key=lambda i: (use[i], -i))

    target = {}
    # 1 identical names
    for ids in by.values():
        if len(ids) > 1:
            c = canon(ids)
            for i in ids:
                if i != c:
                    target[i] = c
    names = {k: canon(v) for k, v in by.items()}
    sn = defaultdict(list)
    for (n, u), i in names.items():
        sn[(sing(n), u)].append(i)
    for i, p in enumerate(P):
        if i in target:
            continue
        n, u = fold(p[0]), p[2]
        c = None
        m = re.match(r"^(.*?),\s*(" + STATE + r")$", n)
        if m and (m.group(1), u) in names:  # 2 kitchen state
            c = names[(m.group(1), u)]
        elif n in EXTRA:
            c = next((names[k] for k in names if k[0] == EXTRA[n]), None)
        elif n.startswith("fresh ") and n[6:] in FRESH and (n[6:], u) in names:  # 3 fresh X
            c = names[(n[6:], u)]
        else:  # 4 plural
            ids = sn.get((sing(n), u), [])
            if len(ids) > 1:
                c = canon(ids)
        if c is not None and c != i and P[c][2] == u:
            target[i] = c
    # resolve chains
    for i in list(target):
        while target[i] in target:
            target[i] = target[target[i]]
    moved = 0
    for r in D["r"]:
        acc, order, ch = {}, [], False
        for pi, g in r[10]:
            t = target.get(pi, pi)
            ch |= t != pi
            if t in acc:
                acc[t] += g
            else:
                acc[t] = g
                order.append(t)
        if ch:
            r[10] = [[t, round(acc[t], 4)] for t in order]
            moved += 1
    groups = defaultdict(list)
    for i, c in target.items():
        groups[c].append(i)
    print(f"{len(target)} product rows merged into {len(groups)}; {moved} recipes' order lines updated")
    for c, ids in sorted(groups.items(), key=lambda kv: -use[kv[0]]):
        print(f"  {P[c][0]} <= " + " | ".join(f"{P[i][0]} ({use[i]})" for i in ids))
    if not dry:
        jsonio.save(os.path.join(ROOT, "index.json"), D)


if __name__ == "__main__":
    main()
