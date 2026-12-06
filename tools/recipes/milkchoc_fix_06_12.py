"""06.12.2026 one-off: "Milk chocolate" used to hit the generic milk row (3.3 g protein, 3.5 g fat, 4.8 g carbs).
Add the difference to the real milk chocolate row (7.5 / 30 / 57) on every existing card, by grams used. --dry to preview."""
import re, sys, os
sys.path.insert(0, os.path.dirname(__file__))
import cardfix as cf
OLD, NEW = (3.3, 3.5, 4.8), (7.5, 30, 57)
MC = re.compile(r"^(?:milk chocolate|chocolate, milk)", re.I)
n = 0
for rid, (f, c) in cf.CARDS.items():
    a = cf.IDX.get(rid)
    if not a or not (c.get("nu") or {}).get("p"): continue
    g = 0.0
    for _, _, x in cf.ings(c):
        if MC.match(x[0]):
            g += x[1]
    if not g: continue
    N = a[4] or 1; p = c["nu"]["p"]
    d = [g * (NEW[i] - OLD[i]) / 100 / N for i in range(3)]
    q = [round(p[i] + d[i], 1) for i in range(3)]; q.append(round(q[0] * 4 + q[1] * 9 + q[2] * 4))
    pg = a[5] if a[6] == "g" and a[5] else None
    if pg and sum(q[:3]) > pg:  # old batch where the portion weight is too small (or parts were used): leave it for a manual check
        print("skip", rid, a[1][:45]); continue
    c["nu"] = {"p": q, "h": ([round(x * 100 / pg, 1) for x in q[:3]] + [round(q[3] * 100 / pg)]) if pg else q}
    a[8] = q[3]; cf.DIRTY.add(f); n += 1
    print(rid, a[1][:45], p, "->", q)
print(n, "cards")
if "--dry" not in sys.argv: cf.save()
