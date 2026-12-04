"""Vegetarian cards cannot use cheeses made with animal rennet by their PDO rules (Parmigiano Reggiano, Grana Padano,
Pecorino Romano, Gorgonzola, Roquefort, Gruyère AOP, Comté). In cards marked vegetarian (diet 1) they become the
vegetarian style cheese; the milk allergen stays. Also: Alheira (meat sausage) is not vegetarian."""
import re, sys, os
sys.path.insert(0, os.path.dirname(__file__))
import cardfix as cf

P = cf.D["products"]
def prod(name, sec=2):
    for i, p in enumerate(P):
        if p[0] == name:
            return i
    P.append([name, sec, "kg", 1.0, 1000.0, ""]); return len(P) - 1

HARD = prod("Vegetarian hard cheese")
BLUE = prod("Vegetarian blue cheese")
ALP = prod("Vegetarian Alpine-style cheese")
RULES = [  # (regex on ingredient/step text, replacement text, product)
    (re.compile(r"\b(?:Parmigiano(?:[- ]Reggiano)?|Parmesan|Grana Padano|Grana|Pecorino(?: Romano| sardo| toscano)?)\b", re.I), "vegetarian hard cheese (Parmesan-style)", HARD),
    (re.compile(r"\b(?:Gorgonzola(?: dolce| piccante)?|Roquefort)\b", re.I), "vegetarian blue cheese", BLUE),
    (re.compile(r"\b(?:Gruy[eè]re(?: or Comt[ée])?|Comt[ée])\b", re.I), "vegetarian Alpine-style cheese (Gruyère-style)", ALP),
]
SKIP_ING = re.compile(r"fresh pecorino|rind", re.I)
OLD = {i for i, p in enumerate(P) if any(r.search(p[0]) for r, _, _ in RULES) and not SKIP_ING.search(p[0])}

def cap(s):
    return s[:1].upper() + s[1:]

n_cards = n_ing = 0
for rid, (f, c) in cf.CARDS.items():
    a = cf.IDX.get(rid)
    if not a or a[11] != 1:
        continue
    hit = False
    for comp in c["c"]:
        for row in comp[2]:
            if not isinstance(row[0], str) or SKIP_ING.search(row[0]):
                continue
            for r, rep, pi in RULES:
                if r.search(row[0]):
                    new = r.sub(rep, row[0], count=1)
                    new = cap(re.sub(r"\(vegetarian ([^)]*)\)", lambda m: "", new).strip())
                    row[0] = new; n_ing += 1; hit = True
                    break
        for i, s in enumerate(comp[3]):
            t = s
            for r, rep, _ in RULES:
                t = r.sub(lambda m, rep=rep: rep.split(" (")[0], t)
            if t != s:
                comp[3][i] = t; hit = True
    if c.get("al"):
        al = c["al"]
        for r, rep, _ in RULES:
            al = r.sub(lambda m, rep=rep: rep.split(" (")[0], al)
        if al != c["al"]:
            c["al"] = al; hit = True
    if hit:
        for l in a[10]:
            if l[0] in OLD:
                nm = P[l[0]][0]
                for r, _, pi in RULES:
                    if r.search(nm):
                        l[0] = pi; break
        # merge duplicate product lines
        acc = {}
        for pi, g in a[10]:
            acc[pi] = round(acc.get(pi, 0) + g, 2)
        a[10] = [[pi, g] for pi, g in acc.items()]
        n_cards += 1; cf.DIRTY.add(f)

# Alheira de Mirandela: bread-and-meat (poultry, pork) sausage
al = cf.IDX.get("59043df8")
if al and al[11]:
    al[11] = 0; print("Alheira diet -> 0")
print(n_cards, "cards,", n_ing, "ingredient rows")
if "--dry" not in sys.argv:
    cf.save()
