#!/usr/bin/env python3
"""Ready sets for a week at home: tools/sets/*.txt -> app/src/core/sets.json (read by the app and by the site generator).

Each set is three library cards rewritten in plain words for 4 portions (A Tue + Thu, B Wed + Fri, C Mon + Tue lunch).
Source format, " | " between English and Spanish:

  %% id | Name | Nombre | what is in it EN | ES
  === slug | card id | drawing in img/dish | Name | Nombre
  grams | amount flags | shop section 0-7 | Ingredient | Ingrediente | name for tools/nutrition.py (if not the English one; "+12" after it adds an allergen)
        amount: "2", "1 large", "2 tbsp", "1 can", "350 ml" or empty (grams only)
        flags: p = most homes have it, e = goes in on the evening, d = drained weight
  > hands-on+waiting [~] [o180] 1,2,13 | step EN | ES     minutes; ~ = can start while the step before it waits; o = oven °C;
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
errs = []


def num(s):
    m = re.fullmatch(r"(\d+(?:\.\d+)?)?([½¼¾])?", s)
    return (float(m[1] or 0) + FR.get(m[2], 0)) if m and s else None


def two(s, at):
    p = [x.strip() for x in s.split(" | ")]
    if len(p) != 2 or not all(p): errs.append(f"{at}: needs English | Spanish")
    return p


def parse():
    sets, recs, cur, st = [], {}, None, None
    for f in sorted(glob.glob(os.path.join(ROOT, "tools/sets/*.txt"))):
        for n, raw in enumerate(open(f, encoding="utf-8"), 1):
            s = raw.strip(); at = f"{os.path.basename(f)}:{n}"
            if not s or s.startswith("#!"): continue
            if s.startswith("%% "):
                a = [x.strip() for x in s[3:].split(" | ")]; st = {"id": a[0], "n": a[1:3], "x": a[3:5], "r": []}; sets.append(st)
            elif s.startswith("=== "):
                a = [x.strip() for x in s[4:].split(" | ")]
                cur = {"id": a[1], "k": a[0], "art": a[2], "n": a[3:5], "i": [], "s": [], "e": None, "d": None, "l": None, "_nu": [], "_at": at}
                recs[a[1]] = cur; st["r"].append(a[1])
                if not os.path.exists(os.path.join(ROOT, "img/dish", a[2] + ".webp")): errs.append(f"{at}: no drawing {a[2]}")
            elif s[0] in "@+!" and s[1] == " ": cur[{"@": "e", "+": "d", "!": "l"}[s[0]]] = two(s[2:], at)
            elif s.startswith("> "):
                h, *t = [x.strip() for x in s[2:].split(" | ")]
                a = h.split(); m = re.fullmatch(r"(\d+)\+(\d+)", a[0])
                if not m or len(t) != 2: errs.append(f"{at}: step"); continue
                ov = next((int(x[1:]) for x in a[1:] if re.fullmatch(r"o\d+", x)), 0)
                ing = next(([int(y) - 1 for y in x.split(",")] for x in a[1:] if re.fullmatch(r"[\d,]+", x)), [])
                cur["s"].append([int(m[1]), int(m[2]), ov, 1 if "~" in a else 0, ing, t[0], t[1]])
            else:
                a = [x.strip() for x in s.split("|")]
                if len(a) not in (5, 6): errs.append(f"{at}: cannot read: {s}"); continue
                w = a[1].split(); fl = "".join(x for x in w if x in ("p", "e", "d")); w = [x for x in w if x not in ("p", "e", "d")]
                q = num(w[0]) if w else 0; u = w[1] if len(w) > 1 else ""
                if q is None or u not in UNITS or len(w) > 2: errs.append(f"{at}: amount {a[1]!r}")
                cur["i"].append([float(a[0]) if "." in a[0] else int(a[0]), q if q is None or q % 1 else int(q), u, fl, int(a[2]), a[3], a[4]])
                cur["_nu"].append(a[5] if len(a) > 5 else a[3])
    return sets, recs


def main():
    D = json.load(open(os.path.join(ROOT, "index.json"), encoding="utf-8")); R = {r[0]: r for r in D["r"]}
    sets, recs = parse()
    for c in recs.values():
        at, r = c["_at"], R.get(c["id"])
        if not r: errs.append(f"{at}: no card {c['id']}"); continue
        used = {i for s in c["s"] for i in s[4]}
        for i in used:
            if i >= len(c["i"]): errs.append(f"{at}: step uses ingredient {i + 1}, there are {len(c['i'])}")
        for i, x in enumerate(c["i"]):
            if "e" not in x[3] and i not in used: errs.append(f"{at}: {x[5]} is in no step")
        if not c["e"]: errs.append(f"{at}: no @ line")
        tot = [0.0, 0.0, 0.0]; al = set(); diet = 2
        for x, n in zip(c["i"], c["_nu"]):
            n, _, extra = n.partition(" +")   # "dried apricots +12": an allergen the product usually has, though the plain food has none
            v = look(n)
            if v is None: errs.append(f"{at}: add to tools/nutrition.py: {n}"); continue
            k = x[0] / 400 * (0.7 if "bone-in" in n else 0.55 if "hock" in n else 1)
            for j in range(3): tot[j] += v[j] * k
            al |= set(v[3]) | ({int(extra)} if extra else set()); diet = min(diet, v[4])
        c["al"] = sorted(al); c["dt"] = diet
        c["nu"] = [round(tot[0]), round(tot[1]), round(tot[2]), round(tot[0] * 4 + tot[1] * 9 + tot[2] * 4)]
        c["fz"] = r[13][2]
        if r[13][0] != 2 or r[13][1] < 48: errs.append(f"{at}: the card does not keep 48 h")
        if set(r[7]) ^ al: print(f"  {c['k']}: allergens card {r[7]} home {sorted(al)}")
        if r[8] and not 0.75 < c["nu"][3] / r[8] < 1.33: print(f"  {c['k']}: kcal card {r[8]} home {c['nu'][3]}")
    for s in sets:
        if len(s["r"]) != 3: errs.append(f"{s['id']}: a set is three dishes")
        for rid in s["r"][:2]:
            if rid in recs and not recs[rid].get("fz"): errs.append(f"{s['id']}: {recs[rid]['k']} must freeze")
    if errs: raise SystemExit("\n".join(errs))
    for c in recs.values(): c.pop("_nu"); c.pop("_at"); c.pop("id")
    out = json.dumps({"sets": sets, "r": recs}, ensure_ascii=False, separators=(",", ":")) + "\n"
    old = open(OUT, encoding="utf-8").read() if os.path.exists(OUT) else ""
    if "--check" in sys.argv:
        if out != old: raise SystemExit("app/src/core/sets.json is out of date: run python3 tools/build_sets.py")
    elif out != old: open(OUT, "w", encoding="utf-8").write(out)
    print(f"{len(sets)} sets, {len(recs)} home recipes, {len(out) // 1024} KB")


main()
