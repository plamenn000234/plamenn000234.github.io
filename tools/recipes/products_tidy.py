"""Product catalogue tidy-up (index.json products stay at their positions; the app hides products no card uses).
1. Exact duplicate names: cards point to one entry (the one with the trim note).
2. A cut in the name ("Onion, diced") when the plain product exists: cards point to the plain product,
   so the order list buys one product (the cut stays in the card's ingredient text).
3. Whole fresh items with trim factor 1.0: usual trim (peel, stems, hull, core)."""
import re, sys, os, json, unicodedata
from collections import Counter
sys.path.insert(0, os.path.dirname(__file__))
import cardfix as cf

D = cf.D; P = D["products"]
use = Counter(pi for r in D["r"] for pi, g in r[10])
def f(s): return re.sub(r"\s+", " ", unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower()).strip()

remap = {}
groups = {}
for i, p in enumerate(P):
    groups.setdefault(f(p[0]), []).append(i)
for k, v in groups.items():
    if len(v) > 1:
        keep = max(v, key=lambda i: (bool(P[i][5]), P[i][3], -i))
        for i in v:
            if i != keep: remap[i] = keep

CUT = re.compile(r",\s*(finely |thinly |roughly |coarsely )?(diced|sliced|chopped|minced|grated|julienne|cubed|shredded|brunoise|batons|in strips|halved|quartered)\b.*$", re.I)
cut_moves = []
for i, p in enumerate(P):
    if not use[i] or i in remap: continue
    m = CUT.search(p[0])
    if not m: continue
    base = p[0][:m.start()].strip()
    j = next((x for x in groups.get(f(base), []) if P[x][2] == p[2]), None)
    if j is not None and j != i:
        remap[i] = remap.get(j, j); cut_moves.append((p[0], P[j][0]))

TRIM = {"Potatoes, floury": (1.25, "peel"), "Potatoes, waxy": (1.2, "peel"), "Green chilli": (1.1, "stems"),
        "Spinach": (1.25, "stems, wilted leaves"), "Rocket": (1.1, "pick over"), "Daikon": (1.15, "peel"),
        "Strawberries": (1.1, "hull"), "Jalapeño": (1.15, "stems, seeds"), "Bananas, ripe": (1.5, "peel"),
        "Japanese leek": (1.3, "roots, dark tops"), "Okra": (1.1, "stem caps"), "Pearl onions": (1.15, "peel"),
        "Shiitake": (1.15, "stems"), "Watercress": (1.3, "thick stems"), "Red chillies": (1.1, "stems"),
        "Turnips": (1.2, "peel"), "Pak choi": (1.15, "base"), "Swede": (1.2, "peel"), "Quince": (1.25, "peel, core"),
        "Pears, firm": (1.2, "peel, core"), "Cassava": (1.3, "peel, core"), "Plums": (1.1, "stones"),
        "Habanero / Scotch bonnet chilli": (1.1, "stems, seeds"), "Bird's eye chilli": (1.05, "stems")}
nt = 0
for i, p in enumerate(P):
    if p[0] in TRIM and p[3] == 1.0:
        p[3], note = TRIM[p[0]]
        if not p[5]: p[5] = note
        nt += 1

nl = 0
for r in D["r"]:
    acc = {}
    for pi, g in r[10]:
        pj = remap.get(pi, pi); nl += pj != pi
        acc[pj] = round(acc.get(pj, 0) + g, 2)
    r[10] = [[pi, g] for pi, g in acc.items()]
print(len([1 for i in remap if P[i][0].lower() == P[remap[i]][0].lower()]), "duplicates,", len(cut_moves), "cut names,", nt, "trim factors,", nl, "card lines moved")
for a, b in cut_moves: print("  ", a, "->", b)
if "--dry" not in sys.argv:
    cf.save()
