#!/usr/bin/env python3
"""Check tools/sets/year.json: which set is cooked in which ISO week of the year, for the northern and the southern half of the world.

north, south: 52 set ids, position 0 = ISO week 1 (Monday 4 January 2027; the cooking day is the Sunday before the Monday).
why: week number (from 1) -> [English, Spanish], an occasion that holds for both lists; whyNorth, whySouth: the same for one list only.
Every set stands exactly once in each list, two weeks in a row never come from the same kind of kitchen, and an occasion in "why" has the same set in both.
Usage: python3 tools/year_check.py
"""
import glob, json, os, re

HERE = os.path.dirname(os.path.abspath(__file__))
Y = json.load(open(os.path.join(HERE, "sets/year.json"), encoding="utf-8"))
IDS = [m for f in sorted(glob.glob(os.path.join(HERE, "sets/*.txt"))) for m in re.findall(r"^%% (?!@)(\S+)", open(f, encoding="utf-8").read(), re.M)]
# sets that feel alike when they follow each other
KIN = ["curry curryhouse pumpkinpots", "asian thai japanese korean filipino", "iftar moroccan levant turkish", "turkish greek balkan", "spanish portuguese latin",
       "italian easter oven vegbakes", "lent plant veganpots veganclassics meatfree vegbakes", "pulses veganpots veganclassics", "fishveg fishmonday vegbakes", "american diner barbecue",
       "british winter comfort budget", "german nordic eastern balkan", "protein proteintwo", "soups winter", "spring easter", "leftturkey proteintwo"]
errs = []
for k in ("north", "south"):
    L = Y[k]
    if sorted(L) != sorted(IDS): errs.append(f"{k}: missing {sorted(set(IDS) - set(L))}, unknown {sorted(set(L) - set(IDS))}, twice {sorted({x for x in L if L.count(x) > 1})}")
    for w, (a, b) in enumerate(zip(L, L[1:] + L[:1]), 1):
        if any({a, b} <= set(g.split()) for g in KIN): errs.append(f"{k}: weeks {w} and {w % 52 + 1} are alike: {a}, {b}")
for k in ("why", "whyNorth", "whySouth"):
    for w, t in Y.get(k, {}).items():
        if not 1 <= int(w) <= 52 or len(t) != 2 or not all(t) or max(map(len, t)) > 60: errs.append(f"{k} {w}: {t}")
        if k == "why" and Y["north"][int(w) - 1] != Y["south"][int(w) - 1]: errs.append(f"why {w}: {Y['north'][int(w) - 1]} in the north, {Y['south'][int(w) - 1]} in the south")
if errs: raise SystemExit("\n".join(errs))
print(f"{Y['year']}: {len(IDS)} sets, each once in both lists")
