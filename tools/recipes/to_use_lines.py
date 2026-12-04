"""One-off (04.12.2026): "To use: batch ≈ 30 g" lines that give the portion as if it were the batch.
They now name the portion and the real batch. A plated dish served at once loses the batch/label wording."""
import os, re, sys
sys.path.insert(0, os.path.dirname(__file__))
from cardfix import CARDS, IDX, DIRTY, YIELD, save

n = m = 0
for rid, (f, c) in CARDS.items():
    a = IDX[rid]; N = a[4] or 1
    ys = [x[1] for comp in c["c"] for x in comp[2] if isinstance(x[0], str) and YIELD.match(x[0]) and isinstance(x[1], (int, float))]
    y = max(ys) if ys else (N * a[5] if a[5] else 0)
    allt = " ".join(s for comp in c["c"] for s in comp[3])
    at_once = re.search(r"serve at once|serve immediately|à la minute|to order", allt, re.I)
    for comp in c["c"]:
        new = []
        for s in comp[3]:
            mm = re.match(r"To use: batch ≈ ?([\d.,]+) ?g;?\s*(.*)$", s)
            if mm and a[5] and a[6] == "g":
                g = float(mm.group(1).replace(",", ""))
                if abs(g - a[5]) <= 0.05 * a[5] and (y > 1.5 * a[5]):
                    if at_once and N == 1:
                        s = f"To serve: {a[5]:g} g per portion, at once."; m += 1
                    else:
                        s = f"To use: {a[5]:g} g per portion, {N} portion{'s' if N > 1 else ''} per batch of ≈ {y:g} g; " + mm.group(2)
                        s = s.rstrip("; ").rstrip() + ("" if s.rstrip().endswith(".") else ".")
                    n += 1; DIRTY.add(f)
            new.append(s)
        comp[3] = new
save()
print("To use lines", n, "of them plated at once", m)
