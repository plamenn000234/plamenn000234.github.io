"""Nutrition of drinks with the alcohol counted (7 kcal per g of ethanol), 25.12.2026. About half of the cocktail cards
had only the sugar in the kcal (Dry Martini 2 kcal). Works out protein, fat, carbs and kcal of every card in DRINKS from
its ingredient rows and writes nu and the kcal of the index row. Alcohol cooked off in food is not touched.
Usage from the repo root: python3 tools/recipes/alcohol_kcal.py [--dry]
"""
import os, re, sys
sys.path.insert(0, os.path.dirname(__file__))
import cardfix as cf

FOLDERS = {"Drinks", "Batch Cocktails & Event Punches", "Classic Cocktails & Bar Spec"}
SUBS = {"Hot Drinks", "Mulled & Hot Punches", "Desserts & Drinks (Desserts & Getränke)"}
# name: ethanol, carbs, fat, protein in g per 100 g (typical strength of the bottle)
T = [(r"non-alcoholic|ginger (ale|beer)|vinegar|flavouring", None),
     (r"overproof", (55, 0, 0, 0)), (r"absinthe", (50, 0, 0, 0)), (r"bitters", (36, 5, 0, 0)),
     (r"irish cream", (13, 20, 13, 3)), (r"advocaat", (11, 28, 6, 4)), (r"bitter orange aperitif|aperol", (8.5, 23, 0, 0)), (r"campari", (19, 22, 0, 0)),
     (r"chartreuse", (43, 25, 0, 0)), (r"maraschino", (23, 35, 0, 0)), (r"orange liqueur", (30, 25, 0, 0)), (r"coffee liqueur", (14, 40, 0, 0)),
     (r"amaretto", (20.5, 30, 0, 0)), (r"cassis", (10.5, 45, 0, 0)), (r"elderflower liqueur|peach liqueur", (14.5, 30, 0, 0)), (r"herbal liqueur", (29, 28, 0, 0)),
     (r"dry vermouth", (14.5, 3, 0, 0)), (r"vermouth", (12.5, 14, 0, 0)), (r"prosecco|champagne|cava|sparkling wine", (9.5, 1.5, 0, 0)),
     (r"\bwine\b", (10, 2, 0, 0)), (r"\b(gin|vodka|rum|tequila|whisky|whiskey|bourbon|brandy|cognac|pisco|cacha[cç]a)\b", (33.4, 0, 0, 0)),
     (r"syrup 1:1", (0, 50, 0, 0)),
     (r"\b(beer|ale|cider)\b", (4, 3.5, 0, 0))]
# steeped, squeezed or strained out, or only a garnish: not in the glass
OUT = re.compile(r"(?i)^(cloves|star anise|cinnamon stick|bay|vanilla pod|black tea|coffee beans|ice\b|ice,|water|sparkling water|soda water|ice water|cucumbers?$|(orange|lemon) zest)")
WHOLE = re.compile(r"(?i)^(oranges?|lemons?|limes?|apples|peaches, fresh|fresh ginger|ginger|lemon, wedges|celery stalk)$")   # sliced fruit steeped in the drink gives about a fifth of its sugar


def alc(name):
    for r, v in T:
        if re.search(r, name, re.I): return v
    return None


def main():
    dry = "--dry" in sys.argv; fo = [x[0] for x in cf.D["folders"]]; n = 0
    for a in cf.D["r"]:
        if fo[a[2]] not in FOLDERS and a[3] not in SUBS: continue
        f, c = cf.CARDS[a[0]]; rows = [r for k in c["c"] for r in k[2] if not cf.YIELD.match(r[0])]
        if not any(alc(r[0]) and alc(r[0])[0] for r in rows) or not c.get("nu", {}).get("p"): continue
        E = P = F = C = 0; miss = []
        for name, g in [(r[0], float(r[1])) for r in rows]:
            v = alc(name)
            if v: E += v[0] * g; C += v[1] * g; F += v[2] * g; P += v[3] * g; continue
            if OUT.match(name): continue
            v = cf.look(name)
            if v is None: miss.append(name); continue
            k = .2 if WHOLE.match(name) else 1
            P += v[0] * g * k; F += v[1] * g * k; C += v[2] * g * k
        N = a[4] or 1; E, P, F, C = (x / 100 / N for x in (E, P, F, C)); kcal = round(4 * P + 9 * F + 4 * C + 7 * E)
        old = c["nu"]["p"]; food = 4 * old[0] + 9 * old[1] + 4 * old[2]
        if 7 * E < 10 or old[3] > food * 1.1 + 5: continue      # hardly any alcohol, or it is counted already
        n += 1; print(a[0], a[1][:55], f"{old} -> {[round(P,1), round(F,1), round(C,1), kcal]} alcohol {E:.1f} g", miss or "")
        if dry: continue
        p = [round(P, 1), round(F, 1), round(C, 1), kcal]; pg = a[5]
        c["nu"]["p"] = p; c["nu"]["h"] = [round(x * 100 / pg, 1) for x in p[:3]] + [round(kcal * 100 / pg)]
        a[8] = kcal; cf.DIRTY.add(f)
    print(n, "drinks")
    if not dry: cf.save()


if __name__ == "__main__": main()
