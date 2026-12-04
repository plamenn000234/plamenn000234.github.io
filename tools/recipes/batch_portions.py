"""One-off (04.12.2026): batch preps that were saved as "1 portion" get their real number of portions,
so "10 guests" in the app, menus and order lists means 10 portions and not 10 whole batches.
N comes from a count in the yield line ("168 discs", "20 pcs") or from batch yield ÷ portion weight.
Order lines (index r[10], grams per portion) are divided by N; nutrition per portion stays.
The "To use" line names the portion and the real batch weight."""
import os, re, sys
sys.path.insert(0, os.path.dirname(__file__))
from cardfix import CARDS, IDX, DIRTY, YIELD, ings, save

DRY = "--dry" in sys.argv
UNIT = re.compile(r"^(g|kg|l|ml|cm|mm|°c|%|x|×|h|min|days?|portions?|portion|batch|tray|trays|card)$", re.I)
out = []
for rid, (f, c) in CARDS.items():
    a = IDX[rid]
    if (a[4] or 1) != 1 or a[6] != "g" or not a[5]:
        continue
    ys = [x[1] for comp in c["c"] for x in comp[2] if isinstance(x[0], str) and YIELD.match(x[0]) and isinstance(x[1], (int, float))]
    if not ys or re.search(r"\bcard\b|\b1 portion\b", c.get("yl", ""), re.I):
        continue
    y = max(ys); tot = sum(x[1] for _, _, x in ings(c))
    if not (a[5] < 0.5 * y and tot > 0.5 * y):
        continue
    n = None
    for m in re.finditer(r"(\d[\d,]*)\s+([A-Za-zé]+)", c.get("yl", "")):
        k = int(m.group(1).replace(",", ""))
        if k > 1 and not UNIT.match(m.group(2)):
            n = k; break
    est = y / a[5]
    if n is None or not (0.5 * est <= n <= 2 * est):
        n = max(2, round(est))
    out.append((rid, a[1][:50], n, a[5], y))
    if DRY:
        continue
    a[4] = n
    a[10] = [[pi, round(g / n, 2)] for pi, g in a[10]]
    for comp in c["c"]:
        comp[3] = [re.sub(r"^To use: (?:batch ≈ ?[\d.,]+ ?g|portion [\d.,]+ ?g)(;?)",
                          lambda m: f"To use: {a[5]:g} g per portion, {n} portions per batch of ≈ {y:g} g{m.group(1)}", s) for s in comp[3]]
    DIRTY.add(f)
for x in out[:15]:
    print(x)
print(len(out))
if not DRY:
    save()
