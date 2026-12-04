"""Cards are written for 10 or more portions (tools/recipes/STANDARD.md).
A. N=1 cards whose yield line counts pieces ("Yield: 20 éclairs") and have no yield rows: N = that count.
B. Plated dishes written for 1 portion: scaled ×10.
C. Cards for 2-9 portions: scaled by the smallest whole factor that reaches 10 (4 -> 12, 6 -> 12, 8 -> 16...).
Scaling multiplies ingredient and yield rows; numbers in the steps that equal a row amount follow.
Order lines (grams per portion) and nutrition per portion do not change."""
import re, sys, os, glob, math
sys.path.insert(0, os.path.dirname(__file__))
import cardfix as cf, jsonio

F = cf.D["folders"]
PLATED = {"Italian", "Main Courses", "Starters", "Burgers", "Sandwiches", "Salads", "Desserts", "Sides", "Soups", "Greek",
          "Middle Eastern", "Latin American", "BBQ & Smokehouse", "Grill & Steak", "Breakfast", "Room Service & Snacks"}
KEEP = {"Bakery & Bread", "Hot Pot, Shabu-Shabu & Table Cooking", "Sugar & Chocolate Décor", "Classic Cocktails & Bar Spec",
        "Celebration & Wedding Cakes", "Zero-Proof & Hot Beverages", "Marinades", "Prep & Mise en Place"}
UNIT = re.compile(r"^(g|kg|l|ml|cm|mm|°c|%|x|×|h|min|days?|portions?|batch|trays?|card|tins?|frames?|tiers?)$", re.I)
NUM = re.compile(r"(?<![\d.,×x])(\d+(?:[.,]\d+)?)(\s?)(kg|g|ml|l)\b")

def fmt(x):
    x = round(x, 1)
    return str(int(x)) if x == int(x) else str(x)

PIECE = re.compile(r"(each|per|patty|patties|piece|ball|portion|scoop|slice|disc|one|1|a|every|bun|skewer|of one)\W*$", re.I)
AFTER = re.compile(r"^\s*(each|per|a piece|portion|for each|on each|in each)", re.I)
PLURAL = {"patty": "patties", "burger": "burgers", "portion": "portions", "plate": "plates", "bowl": "bowls", "sandwich": "sandwiches",
          "hot dog": "hot dogs", "bun": "buns", "steak": "steaks", "fillet": "fillets", "skewer": "skewers", "wrap": "wraps",
          "pizza": "pizzas", "taco": "tacos", "omelette": "omelettes", "crêpe": "crêpes", "chop": "chops", "breast": "breasts"}

def scale_text(s, amounts, k, top):
    def rep(m):
        v = float(m.group(1).replace(",", "."))
        before = s[max(0, m.start() - 14):m.start()]; after = s[m.end():m.end() + 12]
        if v in amounts or (v <= top and not PIECE.search(before) and not AFTER.match(after)):
            return fmt(v * k) + m.group(2) + m.group(3)
        return m.group(0)
    return NUM.sub(rep, s)

def plural(s, n):
    return re.sub(r"\b(one|1) (" + "|".join(PLURAL) + r")\b", lambda m: f"{n} {PLURAL[m.group(2)]}", s)

ES = {f: jsonio.load(f) for f in glob.glob("tools/site-data/es/*.json") if not f.endswith(("ing.json", "collections.json"))}
ES_ID = {rid: f for f, d in ES.items() for rid in d if isinstance(d[rid], dict)}
ES_DIRTY = set()
stats = {"A": 0, "B": 0, "C": 0}

for rid, (f, c) in cf.CARDS.items():
    a = cf.IDX.get(rid)
    if not a or a[6] != "g" or not a[5]:
        continue
    coll = F[a[2]][0]; N = a[4] or 1; pg = a[5]; yl = c.get("yl", "")
    rows = [r for cm in c["c"] for r in cm[2] if isinstance(r[0], str) and isinstance(r[1], (int, float))]
    yrows = [r for r in rows if cf.YIELD.match(r[0])]
    tot = sum(r[1] for r in rows if not cf.YIELD.match(r[0]))
    if N == 1 and not yrows and coll not in ("Classic Cocktails & Bar Spec", "Zero-Proof & Hot Beverages"):
        m = next((m for m in re.finditer(r"(\d[\d,]*)\s+([A-Za-zéè]+)", yl) if int(m.group(1).replace(",", "")) > 1 and not UNIT.match(m.group(2))), None)
        if m:
            n = int(m.group(1).replace(",", ""))
            if 0.5 * tot / n <= pg <= 2 * tot / n:
                a[4] = n; a[10] = [[pi, round(g / n, 2)] for pi, g in a[10]]
                for cm in c["c"]:
                    cm[3] = [re.sub(r"^To use: batch ≈ ?[\d.,]+ ?g", f"To use: {pg:g} g per portion, {n} portions per batch of ≈ {fmt(tot)} g", s) for s in cm[3]]
                cf.DIRTY.add(f); stats["A"] += 1
                continue
    if coll in KEEP:
        continue
    if N == 1 and re.search(r"\b1 portion\b", yl) and coll in PLATED:
        k, kind = 10, "B"
    elif 2 <= N <= 9:
        k, kind = math.ceil(10 / N), "C"
    else:
        continue
    amounts = {float(r[1]) for r in rows}
    top = max([r[1] for r in rows if not cf.YIELD.match(r[0])] or [0])
    for cm in c["c"]:
        cm[0] = re.sub(rf"\b{N}( (?:PORTIONS?|PCS|GUESTS))\b", lambda m: f"{N * k}{m.group(1)}", cm[0])
        cm[3] = [scale_text(s, amounts, k, top) for s in cm[3]]
        if kind == "B":
            cm[3] = [plural(s, N * k) if not s.startswith("To serve") else s for s in cm[3]]
        cm[3] = [re.sub(rf"\b{N} (portions|servings|plates|bowls|guests)\b", lambda m: f"{N * k} {m.group(1)}", s) for s in cm[3]]
        if kind == "B":
            cm[3] = [re.sub(r"^To use: batch ≈ ?[\d.,]+ ?g; label with name, date and use-by\.", f"To serve: {pg:g} g per portion, plated to order; serve at once.", s) for s in cm[3]]
        for r in cm[2]:
            if isinstance(r[1], (int, float)):
                r[1] = float(fmt(r[1] * k)) if isinstance(r[1], float) else (int(r[1] * k) if float(r[1] * k).is_integer() else round(r[1] * k, 1))
            if isinstance(r[0], str):
                r[0] = re.sub(rf"\b{N} ×", f"{N * k} ×", r[0])
    c["yl"] = re.sub(rf"^Yield: {N} portions?", f"Yield: {N * k} portions", yl)
    if c["yl"] == yl:
        c["yl"] = re.sub(rf"\b{N}\b", str(N * k), yl, count=1)
    a[4] = N * k
    cf.DIRTY.add(f); stats[kind] += 1
    if rid in ES_ID:
        e = ES[ES_ID[rid]][rid]
        for cm in e["c"]:
            cm[1] = [scale_text(s, amounts, k, top) for s in cm[1]]
            cm[1] = [re.sub(rf"\b{N} (raciones|porciones|platos|cuencos|comensales)\b", lambda m: f"{N * k} {m.group(1)}", s) for s in cm[1]]
        if isinstance(e.get("yl"), str):
            e["yl"] = re.sub(rf"\b{N}\b", str(N * k), e["yl"], count=1)
        ES_DIRTY.add(ES_ID[rid])
print(stats)
if "--dry" not in sys.argv:
    cf.save()
    for fn in ES_DIRTY: jsonio.save(fn, ES[fn])
