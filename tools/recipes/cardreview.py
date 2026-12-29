"""Hand corrections of tech cards found by reading them (25.12.2026). Keeps the method, the ingredient rows, the order
lines, nutrition, allergens and the Spanish text (tools/site-data/es) in step.

Edit file: one block per card, starting with "@@ <card id>". Operations:
    r <old> => <new>        replace in the card text (steps, storage, component titles and notes, yield line, allergen note); must be found once
    r- <old> => <new>       the same, the Spanish text is right already
    sub <ingredient> <g>    a component made in the same card was counted twice in the nutrition: take it out once
    q <ingredient> <g> => <g>   new amount (order line, nutrition and kcal follow); works for Yield rows too
    a <component> <ingredient> <g>   add an ingredient to component number <component> (0 = first)
    x <ingredient> <g>      remove an ingredient
    d <text>                delete the step that contains the text
    + <component>[.<position>] <text>   add a step (at the end, or before step <position>, 0 = first)
    pg <g>                  portion weight (nutrition per 100 g and the yield line follow)
    n <N>                   number of portions; order lines per portion follow. n* also when nutrition was per old portion
    al+ <number> <source> / al- <number>    allergen
    name <new> / ename <new>    English / Spanish card name (keep the part before the first " · ")
    w <name>, <name>        served beside the dish, not weighed in the card (names in SIDES): the last step names their allergens
    swap <ingr> <g> => <ingr>   another product in place of one, same grams
    e <old> => <new>        replace in the Spanish text; e+ / ed do the same as + / d for the Spanish steps
Numbers that change inside a step are changed in the Spanish step by themselves.
Usage from the repo root: python3 tools/recipes/cardreview.py FILE... [--dry]
"""
import glob, os, re, sys
sys.path.insert(0, os.path.dirname(__file__))
import cardfix as cf, jsonio

# What the serving step puts beside the dish but the card does not weigh: name -> (Spanish, allergen numbers)
SIDES = {"smetana": ("smetana", 7), "rye thins": ("rye thins", 1), "tortellini": ("tortellini", 1, 3), "savoiardi": ("savoiardi", 1, 3), "injera": ("injera", 1), "knedlíky": ("knedlíky", 1, 3, 7), "mashed potato": ("puré de patata", 7), "wafers": ("barquillos", 1), "Semmelknödel": ("Semmelknödel", 1, 3, 7), "pide": ("pide", 1), "nokedli": ("nokedli", 1, 3), "tarator": ("tarator", 7, 8), "pretzel": ("brezel", 1), "challah": ("jalá", 1, 3), "shito": ("shito", 2, 4), "bread": ("pan", 1), "toast": ("pan tostado", 1), "pita": ("pan de pita", 1), "flatbread": ("pan plano", 1), "flour tortillas": ("tortillas de trigo", 1),
         "roti": ("roti", 1), "brioche": ("brioche", 1, 3, 7), "crackers": ("galletas saladas", 1), "bread dumplings": ("albóndigas de pan", 1), "burger bun": ("pan de hamburguesa", 1),
         "skyr": ("skyr", 7), "mojo picón": ("mojo picón", 1), "oatcakes": ("oatcakes", 1), "yoghurt": ("yogur", 7), "sour cream": ("nata agria", 7), "crème fraîche": ("crème fraîche", 7), "butter": ("mantequilla", 7), "herb butter": ("mantequilla de hierbas", 7), "Parmesan": ("parmesano", 7),
         "whipped cream": ("nata montada", 7), "milk": ("leche", 7), "labneh": ("labneh", 7), "tzatziki": ("tzatziki", 7), "white cheese": ("queso blanco", 7),
         "custard": ("natillas", 3, 7), "eggs": ("huevos", 3), "hollandaise": ("salsa holandesa", 3, 7), "mustard": ("mostaza", 10), "mustard sauce": ("salsa de mostaza", 10),
         "sesame": ("sésamo", 11), "soy sauce": ("salsa de soja", 1, 6), "prawn crackers": ("pan de gambas", 2), "miso soup": ("sopa de miso", 6), "pasta": ("pasta", 1),
         "almond biscuits": ("galletas de almendra", 1, 8), "fried dough sticks": ("youtiao", 1), "walnuts": ("nueces", 8), "rye crisp": ("galleta de centeno", 1), "shortbread": ("sablé", 1, 7),
         "naan": ("naan", 1, 7), "feta": ("feta", 7), "Cheddar": ("cheddar", 7), "cashews": ("anacardos", 8), "almonds": ("almendras", 8), "pistachios": ("pistachos", 8),
         "hazelnut crisps": ("crujientes de avellana", 1, 8), "oyster sauce": ("salsa de ostras", 1, 6, 14), "shichimi": ("shichimi", 11), "croutons": ("picatostes", 1), "lavash": ("lavash", 1), "bulgur": ("bulgur", 1), "focaccia": ("focaccia", 1), "grissini": ("grisines", 1), "paratha": ("paratha", 1), "mash": ("puré de patata", 7), "cream cheese": ("queso crema", 7), "spätzle": ("spätzle", 1, 3), "piccalilli": ("piccalilli", 10), "soy milk": ("leche de soja", 6), "tahini": ("tahini", 11), "pesto": ("pesto", 7, 8), "fried dumplings": ("buñuelos de harina", 1), "gratin": ("gratén", 7), "horseradish cream": ("crema de rábano picante", 7), "honey-mustard dip": ("salsa de miel y mostaza", 3, 10),
         "sesame-soy dressing": ("aliño de sésamo y soja", 1, 6, 11), "celery leaf": ("hoja de apio", 9), "peanut-yoghurt chutney": ("chutney de cacahuete y yogur", 5, 7), "peanuts": ("cacahuetes", 5),
         "kimchi": ("kimchi", 2, 4), "doenjang soup": ("sopa de doenjang", 1, 6), "vermicelli rice": ("arroz con fideos", 1), "hummus": ("hummus", 11), "biscuit": ("galleta", 1), "mostarda": ("mostarda", 10), "couscous": ("cuscús", 1), "blue cheese dip": ("salsa de queso azul", 3, 7), "Worcestershire sauce": ("salsa Worcestershire", 4), "XO sauce": ("salsa XO", 1, 2, 6, 14), "egg noodles": ("fideos al huevo", 1, 3), "bread stuffing": ("relleno de pan", 1), "ayran": ("ayran", 7), "tentsuyu": ("tentsuyu", 1, 4, 6), "coleslaw": ("ensalada de col", 3, 10), "aioli": ("alioli", 3, 10)}
ALG_EN = {1: "Gluten", 2: "Crustaceans", 3: "Eggs", 4: "Fish", 5: "Peanuts", 6: "Soy", 7: "Milk", 8: "Nuts", 9: "Celery", 10: "Mustard", 11: "Sesame", 14: "Molluscs"}
ALG_ES = {1: "Gluten", 2: "Crustáceos", 3: "Huevos", 4: "Pescado", 5: "Cacahuetes", 6: "Soja", 7: "Leche", 8: "Frutos de cáscara", 9: "Apio", 10: "Mostaza", 11: "Sésamo", 14: "Moluscos"}

ES = {f: jsonio.load(f) for f in sorted(glob.glob("tools/site-data/es/*.json")) if os.path.basename(f) not in ("ing.json", "collections.json")}
ES_OF = {}
for f, d in ES.items():
    for k, v in d.items():
        if isinstance(v, dict) and "c" in v: ES_OF[k] = (f, v)
ES_DIRTY = set()
NUM = re.compile(r"\d+(?:[.,]\d+)?")


def spots(card, es=False):
    """Every text of a card as (container, key)."""
    si = 1 if es else 3
    for c in card["c"]:
        for i in range(len(c[si])): yield c[si], i
    for k in ("st", "yl", "al"):
        if card.get(k): yield card, k
    for c in card["c"]:
        yield c, 0
        if not es:
            for i in range(len(c[1])): yield c[1], i


def replace(card, old, new, es=False):
    hits = [(o, k) for o, k in spots(card, es) if isinstance(o[k], str) and old in o[k]]
    if len(hits) != 1 or hits[0][0][hits[0][1]].count(old) != 1:
        return None
    o, k = hits[0]; o[k] = o[k].replace(old, new); return o, k


def step(card, text, es=False):
    si = 1 if es else 3
    h = [(c[si], i) for c in card["c"] for i, s in enumerate(c[si]) if text in s]
    return h[0] if len(h) == 1 else None


def set_pg(rid, new):
    f, c = cf.CARDS[rid]; a = cf.IDX[rid]; old = a[5]
    a[5] = new
    nu = c.get("nu")
    if nu and nu.get("p") and None not in nu["p"]:
        p = nu["p"]; nu["h"] = [round(x * 100 / new, 1) for x in p[:3]] + [round(p[3] * 100 / new)]
    o, n = f"{old:g}", f"{new:g}"
    pat = re.compile(r"(?<![\d.,])" + re.escape(o) + r"(?= g)")
    done = re.compile(r"(?<![\d.,])" + re.escape(n) + r" g")   # the line already names the new weight: leave it
    if not done.search(c.get("yl", "")): c["yl"] = pat.sub(n, c.get("yl", ""), count=1)
    last = c["c"][-1][3][-1] if c["c"] and c["c"][-1][3] else ""
    if pat.search(last) and not done.search(last): print(f"note {rid}: the last step still says {o} g (the portion is now {n} g): {last[:120]}")
    if rid in ES_OF:
        g, e = ES_OF[rid]; ES_DIRTY.add(g)
        if not done.search(e.get("yl", "")): e["yl"] = pat.sub(n, e.get("yl", ""), count=1)


def ing(card, name, q):
    h = [(ci, ri) for ci, c in enumerate(card["c"]) for ri, r in enumerate(c[2]) if r[0] == name and float(r[1]) == q]
    return h[0] if len(h) == 1 else None


def same_steps(card, es):
    """Has the Spanish text as many steps per component as the English one? (about 100 older cards do not)"""
    return len(es["c"]) == len(card["c"]) and all(len(x[1]) == len(y[3]) for x, y in zip(es["c"], card["c"]))


def main():
    dry = "--dry" in sys.argv; show = {}; bad = []; todo = []; cur = None; blocks = []
    for p in [x for x in sys.argv[1:] if not x.startswith("--")]:
        for ln in open(p, encoding="utf-8"):
            ln = ln.rstrip("\n")
            if not ln.strip() or ln.startswith("#"): continue
            if ln.startswith("@@"): cur = (ln[2:].split()[0], []); blocks.append(cur)
            else: cur[1].append(ln)
    merged = {}
    for rid, ops in blocks: merged.setdefault(rid, []).extend(ops)
    for rid, ops in merged.items():
        if rid not in cf.CARDS: bad.append(f"{rid}: no such card"); continue
        f, card = cf.CARDS[rid]; es = ES_OF.get(rid); cf.DIRTY.add(f); need = False; has_e = False
        if es: ES_DIRTY.add(es[0]); even = same_steps(card, es[1])
        for ln in sorted(ops, key=lambda x: x.startswith("pg ")):   # the portion weight last: it leaves a yield line that names it alone
            op, _, arg = ln.partition(" "); old, sep, new = arg.partition(" => ")
            err = lambda m="not found once": bad.append(f"{rid}: {ln[:110]} -> {m}")
            if op == "r-":
                if not (replace(card, old, new) if sep else None): err()
            elif op == "sub":
                m = re.match(r"(.+) ([\d.]+)$", arg); at = m and ing(card, m.group(1), float(m.group(2)))
                if not at: err(); continue
                cf.nu_add(rid, m.group(1), -float(m.group(2)), cf.IDX[rid][4] or 1)
            elif op == "r":
                pos = step(card, old); before = next((o[k] for o, k in spots(card) if isinstance(o[k], str) and old in o[k]), "")
                got = replace(card, old, new) if sep else None
                if not got: err(); continue
                if es:
                    A, B = NUM.findall(old), NUM.findall(new); done = False; t = None
                    if even and pos:
                        ci = next(i for i, c in enumerate(card["c"]) if c[3] is pos[0]); t = es[1]["c"][ci][1]; at = pos[1]
                    elif got[0] is card and got[1] in es[1]: t, at = es[1], got[1]
                    if t is not None and NUM.sub("#", old) == NUM.sub("#", new):
                        s = t[at]; done = True
                        for x, y in zip(A, B):
                            if x == y: continue
                            x, y = x.replace(".", ","), y.replace(".", ",")
                            pat = r"(?<![\d,.])" + re.escape(x) + r"(?![\d]|[,.]\d)"
                            hits = list(re.finditer(pat, s)); rank = 0
                            if len(hits) != 1:      # said more than once: the same one in order, if both languages say it equally often
                                en = [m.start() for m in re.finditer(r"(?<![\d,.])" + re.escape(x.replace(",", ".")) + r"(?![\d]|[,.]\d)", before)]
                                rank = next((i for i, q in enumerate(en) if q >= before.find(old)), 0)
                                if not hits or len(en) != len(hits): done = False; break
                            m = hits[rank]; s = s[:m.start()] + y + s[m.end():]
                        if done: t[at] = s
                    if not done: show.setdefault(rid, []).append(t[at] if t is not None else "? " + old)
                    need |= not done
            elif op == "q":
                m = re.match(r"(.+) ([\d.]+)$", old); at = m and ing(card, m.group(1), float(m.group(2)))
                if not at: err(); continue
                v = float(new); v = int(v) if v == int(v) else v
                if cf.YIELD.match(m.group(1)): card["c"][at[0]][2][at[1]][1] = v
                else: cf.set_qty(rid, *at, v)
            elif op == "a":
                m = re.match(r"(\d+) (.+) ([\d.]+)$", arg)
                if not m: err("bad line"); continue
                if cf.fold(m.group(2)) not in cf.PN and not re.match(r"(?i)(water|ice)", m.group(2)): err("no such product"); continue
                rows = card["c"][int(m.group(1))][2]; at = next((i for i, r in enumerate(rows) if cf.YIELD.match(r[0])), len(rows))
                v = float(m.group(3)); rows.insert(at, [m.group(2), 0]); cf.set_qty(rid, int(m.group(1)), at, int(v) if v == int(v) else v)
            elif op == "x":
                m = re.match(r"(.+) ([\d.]+)$", arg); at = m and ing(card, m.group(1), float(m.group(2)))
                if not at: err(); continue
                cf.set_qty(rid, *at, 0); del card["c"][at[0]][2][at[1]]
                a = cf.IDX[rid]; a[10] = [l for l in a[10] if l[1] > 0.001]
            elif op == "swap":      # another product, same grams
                m = re.match(r"(.+) ([\d.]+)$", old); at = m and ing(card, m.group(1), float(m.group(2)))
                if not at: err(); continue
                if cf.fold(new) not in cf.PN: err("no such product"); continue
                g = float(m.group(2)); cf.set_qty(rid, *at, 0); a = cf.IDX[rid]; a[10] = [l for l in a[10] if l[1] > 0.001]
                card["c"][at[0]][2][at[1]][0] = new; cf.set_qty(rid, *at, int(g) if g == int(g) else g)
            elif op in ("d", "ed"):
                t = es[1] if op == "ed" else card; h = step(t, arg, op == "ed")
                if not h: err(); continue
                del h[0][h[1]]; need |= op == "d"; has_e |= op == "ed"
            elif op in ("+", "e+"):
                m = re.match(r"(\d+)(?:\.(\d+))? (.+)$", arg)
                if not m: err("bad line"); continue
                l = (es[1] if op == "e+" else card)["c"][int(m.group(1))][1 if op == "e+" else 3]
                l.insert(int(m.group(2)) if m.group(2) else len(l), m.group(3)); need |= op == "+"; has_e |= op == "e+"
            elif op == "w":
                names = [x.strip() for x in arg.split(",")]
                fmt = lambda n, t, es_: (SIDES[n][0] if es_ else n) + " (" + ", ".join(f"{a} {t[a]}" for a in SIDES[n][1:]) + ")"
                l = card["c"][-1][3]; assert l[-1].startswith("To "), rid
                l[-1] = l[-1].rstrip() + " Served with it but not in this card's allergens: " + ", ".join(fmt(n, ALG_EN, 0) for n in names) + "."
                if es:
                    l = es[1]["c"][-1][1]
                    l[-1] = l[-1].rstrip() + " Se sirve con, no incluido en los alérgenos de la ficha: " + ", ".join(fmt(n, ALG_ES, 1) for n in names) + "."
                    ES_DIRTY.add(es[0])
            elif op == "name": cf.IDX[rid][1] = arg   # the part before the first " · " makes the page address: do not change that part
            elif op == "ename":
                if es: es[1]["n"] = arg
                else: err("no Spanish text")
            elif op == "pg": set_pg(rid, float(arg) if "." in arg else int(arg))
            elif op in ("n", "n*"):
                a = cf.IDX[rid]; k = (a[4] or 1) / int(arg); a[4] = int(arg)
                for l in a[10]: l[1] = round(l[1] * k, 2)
                if op == "n*":
                    nu = card["nu"]; nu["p"] = [round(x * k, 1) for x in nu["p"]]; a[8] = round(nu["p"][3]); set_pg(rid, a[5])
            elif op == "al+": n, _, src = arg.partition(" "); cf.add_alg(rid, int(n), src); need = any("lérgen" in x for c in es[1]["c"] for x in c[1]) if es else False; need and show.setdefault(rid, []).extend(x for c in es[1]["c"] for x in c[1] if "lérgen" in x)
            elif op == "al-": cf.remove_alg(rid, int(arg)); need = True
            elif op == "e":
                has_e = True
                if not es or not (replace(es[1], old, new, True) or any(new in o[k] for o, k in spots(es[1], True) if isinstance(o[k], str))): err()
            else: err("unknown operation")
        if es:
            if even and not same_steps(card, es[1]): todo.append(rid + " (step count)")
            elif need and not has_e: todo.append(rid)
    for b in blocks:      # q, x and sub change the nutrition by the difference: below zero means the old values never counted it
        nu = (cf.CARDS[b[0]][1].get("nu") or {}).get("p") if b[0] in cf.CARDS else None
        if nu and None not in nu and min(nu) < 0: bad.append(f"{b[0]}: nutrition below zero {nu}, work it out again from the ingredient rows")
    print(len(blocks), "cards;", len(bad), "problems"); print("\n".join(bad))
    if todo: 
        print("Spanish text still to change:")
        for t in todo: print("@@", t, *(["  " + x for x in show.get(t[:8], [])]), sep="\n")
    if bad or todo or dry: sys.exit(1 if bad or todo else 0)
    cf.save()
    for f in ES_DIRTY: jsonio.save(f, ES[f])


if __name__ == "__main__": main()
