#!/usr/bin/env python3
"""Ready sets for a week at home: tools/sets/*.txt -> app/src/core/sets.json (read by the app and by the site generator).

Each set is three library cards rewritten in plain words for 4 portions (A Tue + Thu, B Wed + Fri, C Mon + Tue lunch).
Source format, " | " between English and Spanish:

  %% id | Name | Nombre | what is in it EN | ES
  %% @breakfast, %% @sweet, %% @side: the recipes after it belong to no set; a side has "-" for the card id (cooked that evening, tools/sets/sides.map says with what)
  === slug | card id | drawing in img/dish | Name | Nombre | fz60   (fz60: freezer days when the card gives none; say why in NOTES.md;
      kp72: hours it keeps, for a dry thing whose card gives a time that is not a fridge time; the card's own text must say it;
      st48: the card's text keeps the dish so long, but its list time is short because of rice or mash cooked with it, and the home recipe leaves that out)
  grams | amount flags | shop section 0-7 | Ingredient | Ingrediente | name for tools/nutrition.py (if not the English one; "+12" after it adds an allergen)
        amount: "2", "1 large", "2 tbsp", "1 can", "350 ml" or empty (grams only)
        flags: p = most homes have it, e = goes in on the evening, d = drained weight
  > hands-on+waiting [~] [o180] 1,2,13 | step EN | ES     minutes; ~ = can start while the step before it waits, ~~ = when that step is ready, whatever else
        of the dish still cooks; o = oven °C;
        the numbers are the ingredients of the step; {2 tbsp} or {16} in the text is scaled with the portions
  @ on the evening EN | ES     + what to serve with it EN | ES     ! label note EN | ES

The script stops on a missing card, an unknown ingredient, an ingredient no step uses, or a dish that does not keep long
enough for its evenings. It prints where the home version is far from the card, so tools/sets/NOTES.md can say why.
Usage: python3 tools/build_sets.py [--check]   (--check: fail when sets.json is out of date)
"""
import glob, json, os, re, sys

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from nutrition import look

OUT = os.path.join(ROOT, "app/src/core/sets.json")
UNITS = {"", "large", "small", "tbsp", "tsp", "clove", "stick", "can", "sprig", "bunch", "pinch", "leaf", "square", "slice", "bottle", "cm", "ml", "g", "pc"}
FR = {"½": 0.5, "¼": 0.25, "¾": 0.75}
# what people do not eat, read from the ingredient names (English): p pork, b beef, l lamb, c chicken and turkey, a alcohol; f fish and seafood comes from the allergens
KINDS = [("p", r"\b(pork|bacon|ham|chorizo|pancetta|prosciutto|sausages?)\b"), ("b", r"\b(beef|veal)\b"), ("l", r"\blamb\b"), ("c", r"\b(chicken|turkey|duck)\b"), ("a", r"\b(red|white|dry) wine\b(?! vinegar)|\b(beer|ale|stout|brandy|sherry|port|rum|marsala)\b")]
FISH = {2, 4, 14}
errs = []


def year(ids):
    """Which set belongs to which ISO week (tools/sets/year.json: north, south = 52 ids, why = {week: [EN, ES]}). Until the file is there, the sets go round."""
    p = os.path.join(ROOT, "tools/sets/year.json")
    if not os.path.exists(p):
        row = [ids[i * 7 % len(ids)] for i in range(52)] if len(ids) % 7 else [ids[i % len(ids)] for i in range(52)]
        return {"yr": 2027, "n": row, "s": row[26:] + row[:26], "w": {}}
    y = json.load(open(p, encoding="utf-8"))
    for k in ("north", "south"):
        if len(y[k]) != 52: errs.append(f"year.json {k}: {len(y[k])} weeks instead of 52")
        errs.extend(f"year.json {k}, week {i + 1}: no set {x}" for i, x in enumerate(y[k]) if x not in ids)
        if len(ids) >= 52: errs.extend(f"year.json {k}: {x} stands there twice" for x in sorted({x for x in y[k] if y[k].count(x) > 1}))
        errs.extend(f"year.json {k}: {x} two weeks in a row" for x, z in zip(y[k], y[k][1:]) if x == z)
    errs.extend(f"year.json why: {w}" for w, t in y.get("why", {}).items() if not (w.isdigit() and 1 <= int(w) <= 52 and len(t) == 2 and all(t)))
    return {"yr": y.get("year", 2027), "n": y["north"], "s": y["south"], "w": y.get("why", {})}


def num(s):
    m = re.fullmatch(r"(\d+(?:\.\d+)?)?([½¼¾])?", s)
    return (float(m[1] or 0) + FR.get(m[2], 0)) if m and s else None


def two(s, at):
    p = [x.strip() for x in s.split(" | ")]
    if len(p) != 2 or not all(p): errs.append(f"{at}: needs English | Spanish")
    return p


def parse():
    sets, recs, sides, cur, st, grp = [], {}, {}, None, None, ""
    for f in sorted(glob.glob(os.path.join(ROOT, "tools/sets/*.txt"))):
        for n, raw in enumerate(open(f, encoding="utf-8"), 1):
            s = raw.strip(); at = f"{os.path.basename(f)}:{n}"
            if not s or s.startswith("#!"): continue
            if s.startswith("%% "):
                a = [x.strip() for x in s[3:].split(" | ")]; grp = a[0][1:] if a[0][0] == "@" else ""
                if not grp: st = {"id": a[0], "n": a[1:3], "x": a[3:5], "r": []}; sets.append(st)
            elif s.startswith("=== "):
                a = [x.strip() for x in s[4:].split(" | ")]
                cur = {"id": a[1], "k": a[0], "art": a[2], "n": a[3:5], "i": [], "s": [], "e": None, "d": None, "l": None, "_nu": [], "_at": at, "_fz": next((int(x[2:]) for x in a[5:] if x.startswith("fz")), 0), "_st": next((int(x[2:]) for x in a[5:] if x.startswith("st")), 0), "_kp": next((int(x[2:]) for x in a[5:] if x.startswith("kp")), 0)}
                if grp == "side": sides[a[0]] = cur
                else:
                    recs[a[1]] = cur
                    if grp: cur["c"] = {"breakfast": "b", "sweet": "s"}[grp]
                    else: st["r"].append(a[1])
                if not os.path.exists(os.path.join(ROOT, "img/dish", a[2] + ".webp")): errs.append(f"{at}: no drawing {a[2]}")
            elif s[0] in "@+!" and s[1] == " ": cur[{"@": "e", "+": "d", "!": "l"}[s[0]]] = two(s[2:], at)
            elif s.startswith("> "):
                h, *t = [x.strip() for x in s[2:].split(" | ")]
                a = h.split(); m = re.fullmatch(r"(\d+)\+(\d+)", a[0])
                if not m or len(t) != 2: errs.append(f"{at}: step"); continue
                ov = next((int(x[1:]) for x in a[1:] if re.fullmatch(r"o\d+", x)), 0)
                ing = next(([int(y) - 1 for y in x.split(",")] for x in a[1:] if re.fullmatch(r"[\d,]+", x)), [])
                cur["s"].append([int(m[1]), int(m[2]), ov, 2 if "~~" in a else 1 if "~" in a else 0, ing, t[0], t[1]])
                # the timer button takes the waiting time: it must not ring before the time the step itself says
                said = [int(x) for x in re.findall(r"(?<!to )\b(\d+)(?: more)? minutes?\b", t[0]) if int(x) >= 3]
                if int(m[2]) >= 3 and len(said) == 1 and "hour" not in t[0] and int(m[2]) < said[0]: errs.append(f"{at}: the timer is {m[2]} min, the text says {said[0]}")
            else:
                a = [x.strip() for x in s.split("|")]
                if len(a) not in (5, 6): errs.append(f"{at}: cannot read: {s}"); continue
                w = a[1].split(); fl = "".join(x for x in w if x in ("p", "e", "d")); w = [x for x in w if x not in ("p", "e", "d")]
                q = num(w[0]) if w else 0; u = w[1] if len(w) > 1 else ""
                if q is None or u not in UNITS or len(w) > 2: errs.append(f"{at}: amount {a[1]!r}")
                cur["i"].append([float(a[0]) if "." in a[0] else int(a[0]), q if q is None or q % 1 else int(q), u, fl, int(a[2]), a[3], a[4]])
                cur["_nu"].append(a[5] if len(a) > 5 else a[3])
    return sets, recs, sides


def main():
    D = json.load(open(os.path.join(ROOT, "index.json"), encoding="utf-8")); R = {r[0]: r for r in D["r"]}
    sets, recs, sides = parse()
    STORE = {}   # what the card itself says about keeping, only for the recipes with kp
    want = {c["id"] for c in recs.values() if c["_kp"] or c["_st"]}
    for f in glob.glob(os.path.join(ROOT, "r/*.json")) if want else []:
        j = json.load(open(f, encoding="utf-8")); STORE.update({k: j[k].get("st", "") for k in want & set(j)})
    usual = {}   # dish slug -> its sides, the usual one first (tools/sets/sides.map)
    for ln in open(os.path.join(ROOT, "tools/sets/sides.map"), encoding="utf-8"):
        if ":" in ln and ln[0] != "#": k, v = ln.split(":"); usual[k.strip()] = v.split()
    for k, v in usual.items():
        if k not in {c["k"] for c in recs.values()} or any(x not in sides for x in v): errs.append(f"sides.map: {k}: {v}")
    for c in [*recs.values(), *sides.values()]:
        at, r = c["_at"], R.get(c["id"]); side = c["id"] == "-"
        if not r and not side: errs.append(f"{at}: no card {c['id']}"); continue
        used = {i for s in c["s"] for i in s[4]}
        for i in used:
            if i >= len(c["i"]): errs.append(f"{at}: step uses ingredient {i + 1}, there are {len(c['i'])}")
        for i, x in enumerate(c["i"]):
            if "e" not in x[3] and i not in used: errs.append(f"{at}: {x[5]} is in no step")
        if not c["e"] and not side: errs.append(f"{at}: no @ line")
        tot = [0.0, 0.0, 0.0]; al = set(); diet = 2
        for x, n in zip(c["i"], c["_nu"]):
            n, _, extra = n.partition(" +")   # "dried apricots +12": an allergen the product usually has, though the plain food has none
            v = look(n)
            if v is None: errs.append(f"{at}: add to tools/nutrition.py: {n}"); continue
            if set(v[3]) & FISH and x[4] not in (1, 5, 7) and "sauce" not in x[5].lower(): errs.append(f"{at}: {x[5]} belongs to the fish counter, section 1")
            k = x[0] / 400 * (0.7 if "bone-in" in n else 0.55 if "hock" in n else 1)
            for j in range(3): tot[j] += v[j] * k
            al |= set(v[3]) | ({int(extra)} if extra else set()); diet = min(diet, v[4])
        c["al"] = sorted(al); c["dt"] = diet
        names = " / ".join(x[5] for x in c["i"]).lower()
        c["m"] = "".join(k for k, rx in KINDS if re.search(rx, names)) + ("f" if al & FISH else "")
        if (diet == 0) != bool(set(c["m"]) - {"a"}): errs.append(f"{at}: diet {diet}, but kinds {c['m']!r}: a meat or fish is missing in KINDS or in tools/nutrition.py")
        c["nu"] = [round(tot[0]), round(tot[1]), round(tot[2]), round(tot[0] * 4 + tot[1] * 9 + tot[2] * 4)]
        if side: c["fz"] = 0; continue
        c["fz"] = r[13][2] or c["_fz"]
        if r[13][2] and c["_fz"]: errs.append(f"{at}: the card has its own freezer time")
        if c["_kp"]:
            m = re.search(r"(\d+) (h|days?|weeks?)\b", STORE.get(c["id"], "")); says = int(m[1]) * {"h": 1, "d": 24, "w": 168}[m[2][0]] if m else 0
            if says != c["_kp"] or not c.get("c") or not c["l"]: errs.append(f"{at}: kp{c['_kp']}, but the card says {STORE.get(c['id'])!r}, or there is no ! line")
            c["kp"] = c["_kp"]
        elif c.get("c"): c["kp"] = 48 if set(c["m"]) - {"a"} else min(r[13][1], 120)   # with meat in it: two days, like the dinners
        elif c["k"] in usual: c["sd"] = usual[c["k"]]
        if c["_st"]:
            says = [int(x) for x in re.findall(r"(\d+) h\b", STORE.get(c["id"], ""))]
            if r[13][0] == 2 and r[13][1] >= 48 or c["_st"] < 48 or c["_st"] not in says: errs.append(f"{at}: st{c['_st']}, but the card says {STORE.get(c['id'])!r}, or it needs no st")
        elif not c["_kp"] and (r[13][0] != 2 or r[13][1] < 48): errs.append(f"{at}: the card does not keep 48 h")
        if r and set(r[7]) ^ al: print(f"  {c['k']}: allergens card {r[7]} home {sorted(al)}")
        if r and r[8] and not 0.75 < c["nu"][3] / r[8] < 1.33: print(f"  {c['k']}: kcal card {r[8]} home {c['nu'][3]}")
    one = {}   # the same product stands in one section of the shopping list and has one Spanish name
    for c in [*recs.values(), *sides.values()]:
        for x in c["i"]:
            a = one.setdefault(x[5], (x[4], x[6], c["_at"]))
            if a[:2] != (x[4], x[6]): errs.append(f"{c['_at']}: {x[5]}: section {x[4]}, {x[6]!r}, but at {a[2]} section {a[0]}, {a[1]!r}")
    for s in sets:
        if len(s["r"]) != 3: errs.append(f"{s['id']}: a set is three dishes")
        for rid in s["r"][:2]:
            if rid in recs and not recs[rid].get("fz"): errs.append(f"{s['id']}: {recs[rid]['k']} must freeze")
    if errs: raise SystemExit("\n".join(errs))
    for c in [*recs.values(), *sides.values()]: c.pop("_nu"); c.pop("_at"); c.pop("_fz"); c.pop("_kp"); c.pop("_st"); c.pop("id")
    out = json.dumps({"sets": sets, "r": recs, "sd": sides, "y": year([s["id"] for s in sets])}, ensure_ascii=False, separators=(",", ":")) + "\n"
    old = open(OUT, encoding="utf-8").read() if os.path.exists(OUT) else ""
    if "--check" in sys.argv:
        if out != old: raise SystemExit("app/src/core/sets.json is out of date: run python3 tools/build_sets.py")
    elif out != old: open(OUT, "w", encoding="utf-8").write(out)
    print(f"{len(sets)} sets, {len(recs)} home recipes, {len(sides)} sides, {len(out) // 1024} KB")


main()
