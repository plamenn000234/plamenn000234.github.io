#!/usr/bin/env python3
"""10.12.2026 gap analysis: classic side dishes, salads, breads, breakfasts and one soup that were tagged with the wrong course
(mostly "Mains"), so search filters such as Sides + Indian did not find them. Writes the course into tools/recipes/tags.json
(hand-set tags win) and re-runs tag_recipes.py. Also fixes one vegan card stored as non-vegetarian.
Usage: python3 tools/recipes/retag_10_12.py   (idempotent)
"""
import json, os, subprocess, sys
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
os.chdir(ROOT)
B, SAL, SOUP, SIDE, BASE, BREAD = 0, 2, 3, 5, 7, 9
COURSE = {
    # sides
    "1f1daae9": SIDE, "10e1d629": SIDE, "2d6c6c7e": SIDE, "bb05eb11": SIDE, "18e7c2d1": SIDE,  # Aloo Gobi, Baingan Bharta, Bhindi, Dum Aloo, Chitranna
    "c167e3c8": SIDE, "852c9548": SIDE, "a8a760ff": SIDE, "99d34c0d": SIDE,  # Khao Niao, Sichuan dry-fried beans, Kinpira, Namul
    "1f8b0b9e": SIDE, "867b4e1b": SIDE, "a84e1a3a": SIDE, "a0bbdf0c": SIDE, "5bd121e0": SIDE,  # Arroz Rojo, Refritos, Farofa, Rice & Peas, Charros
    "2946a7ae": SIDE, "71aa7300": SIDE,  # Prebranac, Baked Beans
    # salads
    "b8da821a": SAL, "fe702fe1": SAL, "bf5ac0fa": SAL, "f06636e3": SAL, "9c39e8f2": SAL,  # Kachumber, Pai Huang Gua, Curtido, Uborkasaláta, octopus salad
    # breads
    "09f96f6a": BREAD, "73b6cdab": BREAD, "7418780d": BREAD, "cc598ed9": BREAD,  # Poori, Tortillas de Maíz, Pão de Queijo, Koledna Pitka
    # breakfast
    "ee83e499": B, "be87ed76": B, "1df31a16": B, "66bfbab3": B, "41b48687": B, "2a00972d": B, "bd36922f": B,  # dosas, tamagoyaki, banitsa x3, gibanica
    # fine-dining components and preps that sat under Mains
    "87b61e4b": SIDE, "1bbe6292": SIDE, "5a966cf3": SIDE, "020fac37": SIDE, "64850235": SIDE,  # purées
    "0f7419ea": BASE, "1ff79933": BASE, "d2028024": BASE, "3e8497c4": BASE, "025e8242": BASE, "a5e41dae": BASE,  # soils, ash, crisps, pork prep
    "14c75bd5": SIDE, "c12db6b6": SAL,  # Sandwich Side: fries, green salad
    # soup
    "b44c3200": SOUP,  # Suān Là Tāng (hot & sour soup) was tagged as a starter
}
CUISINE = {"bf5ac0fa": 8}  # Curtido is Salvadoran (Latin America & Caribbean), not East & Southeast Asia
DIET = {"6fe465e5": 2}  # Heart of Palm "Scallops": all plant ingredients; "Palm scallops" line was read as scallops

D = json.load(open("index.json", encoding="utf-8"))
R = {r[0]: r for r in D["r"]}
T = json.load(open("tools/recipes/tags.json"))
miss = [k for k in list(COURSE) + list(DIET) if k not in R]
if miss: sys.exit("unknown ids: " + ", ".join(miss))
for k, c in COURSE.items():
    cur = T.get(k) or list(R[k][12] if len(R[k]) > 12 and R[k][12] else [None, None, None])
    cur = list(cur) + [None] * (3 - len(cur))
    cur[0] = c
    if cur[1] is None and len(R[k]) > 12 and R[k][12]: cur[1] = R[k][12][1]
    if k in CUISINE: cur[2] = CUISINE[k]
    elif cur[2] is None and len(R[k]) > 12 and R[k][12]: cur[2] = R[k][12][2]
    T[k] = cur
for k, v in DIET.items(): R[k][11] = v
json.dump(T, open("tools/recipes/tags.json", "w"), separators=(",", ":"), sort_keys=True)
json.dump(D, open("index.json", "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
subprocess.run([sys.executable, "tools/tag_recipes.py"], check=True, stdout=subprocess.DEVNULL)
D = json.load(open("index.json", encoding="utf-8"))
ok = sum(1 for r in D["r"] if r[0] in COURSE and r[12][0] == COURSE[r[0]])
print(f"retagged {ok}/{len(COURSE)}; diet fixed {len(DIET)}")
