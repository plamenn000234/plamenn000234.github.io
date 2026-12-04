"""Recompute nutrition (same method as tools/add_recipes.py) for cards whose values look copied or missing:
protein equal to fat (≥ 1 g), None values, or no nutrition. Skipped when more than 15 % of the weight is unknown."""
import re, sys, os
sys.path.insert(0, os.path.dirname(__file__))
import cardfix as cf
from nutrition import look

FRY = re.compile(r"frying|for frying|deep[- ]fry|oil, fry|fryer", re.I)
def compute(c, N):
    tot = [0.0, 0.0, 0.0]; known = unk = 0
    for comp in c["c"]:
        for row in comp[2]:
            n, q = row[0], row[1]
            if not isinstance(n, str) or not isinstance(q, (int, float)) or cf.YIELD.match(n) or n.endswith("(above)"):
                continue
            if re.search(r"salt (crust|bed)|rock salt|coarse salt for|for the crust", n, re.I):
                continue
            v = look(n)
            if v is None:
                unk += q; continue
            known += q
            pr, fa, ca = v[:3]
            k = q / 100 * (0.15 if re.search(r"heads|bones|carcass", n, re.I) else 0.6 if re.search(r"\bribs\b|hock|knuckle|trotter", n, re.I) else 1) \
                * (0.3 if re.search(r"\blive\b|in shell|in the shell|shell-on", n, re.I) else 1) \
                * (0.7 if re.search(r"bone-in|jointed|on the bone|whole,", n, re.I) else 1) * (0.05 if FRY.search(n) else 1)
            tot[0] += pr * k; tot[1] += fa * k; tot[2] += ca * k
    if known == 0 or unk > 0.15 * (known + unk):
        return None
    p = [round(x / N, 1) for x in tot]; p.append(round(p[0] * 4 + p[1] * 9 + p[2] * 4))
    return p

n = skip = 0
for rid, (f, c) in cf.CARDS.items():
    a = cf.IDX.get(rid)
    if not a or rid in ("32937ae0", "da02e015"): continue  # décor not eaten; crispy rice checked by hand
    nu = c.get("nu") or {}
    p = nu.get("p")
    bad = not p or None in p or (p[0] == p[1] and p[0] >= 1)
    if not bad: continue
    q = compute(c, a[4] or 1)
    if not q: skip += 1; print("skip", rid, a[1][:50]); continue
    pg = a[5] if a[6] == "g" and a[5] else None
    c["nu"] = {"p": q, "h": ([round(x * 100 / pg, 1) for x in q[:3]] + [round(q[3] * 100 / pg)]) if pg else nu.get("h") or q}
    print(rid, a[1][:40], p, "->", q)
    a[8] = q[3]; cf.DIRTY.add(f); n += 1
print(n, "recomputed,", skip, "skipped")
if "--dry" not in sys.argv:
    cf.save()
