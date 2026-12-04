"""One-off (04.12.2026): egg amounts written as a count ("Eggs 3") become grams.
Whole egg out of shell 50 g, yolk 18 g, white 30 g. Order lines, nutrition and kcal follow."""
import os, re, sys
sys.path.insert(0, os.path.dirname(__file__))
from cardfix import CARDS, ings, set_qty, save

W = [(r"yolks?", 18), (r"whites?", 30), (r"\beggs?\b", 50)]
n = 0
for rid, (f, card) in CARDS.items():
    for ci, ri, x in list(ings(card)):
        l = x[0].lower()
        if not re.search(r"\beggs?\b|yolks?|egg whites?", l) or re.search(r"powder|quail|noodle|pasta|wash|salted|dried|century|mayo|oil", l):
            continue
        if x[1] <= 8 and x[1] == int(x[1]):
            g = next(w for rx, w in W if re.search(rx, l))
            set_qty(rid, ci, ri, int(x[1]) * g); n += 1
save()
print("egg rows", n)
