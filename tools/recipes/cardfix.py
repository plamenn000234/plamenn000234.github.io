"""Small helpers for data fixes on tech cards: load every card with its index row, change an ingredient
amount and keep the order lines (index r[10]), nutrition (nu) and kcal (index r[8]) in step, then save."""
import glob, os, re, sys, unicodedata
sys.path.insert(0, os.path.dirname(__file__))
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
import jsonio
from nutrition import look

D = jsonio.load("index.json")
IDX = {a[0]: a for a in D["r"]}
FILES = {}
CARDS = {}
for f in sorted(glob.glob("r/*.json")):
    R = jsonio.load(f); FILES[f] = R
    for k, v in R.items():
        if isinstance(v, dict) and "c" in v:
            CARDS[k] = (f, v)
DIRTY = set()
YIELD = re.compile(r"^(cooked |total )?yield", re.I)


def fold(s):
    s = unicodedata.normalize("NFD", s.lower())
    return re.sub(r"\s+", " ", re.sub(r"[̀-ͯ]", "", s)).strip()


PN = {}
for i, p in enumerate(D["products"]):
    PN.setdefault(fold(p[0]), i)


def ings(c):
    for ci, comp in enumerate(c["c"]):
        for ri, x in enumerate(comp[2]):
            if isinstance(x[0], str) and not YIELD.match(x[0]) and isinstance(x[1], (int, float)):
                yield ci, ri, x


def product_for(name, a):
    f = fold(name)
    for v in (f, re.sub(r"\s*\([^)]*\)", "", f).strip(), f.split(",")[0].strip()):
        if v in PN and any(l[0] == PN[v] for l in a[10]):
            return PN[v]
    # a line whose product name starts with the same word
    w = f.split(",")[0].split()[0] if f else ""
    cands = [l[0] for l in a[10] if fold(D["products"][l[0]][0]).startswith(w)]
    return cands[0] if len(cands) == 1 else None


def kcal(p, f, c):
    return 4 * p + 4 * c + 9 * f


def nu_add(rid, name, grams, N):
    """Add `grams` (may be negative) of an ingredient to the card's nutrition."""
    f, c = CARDS[rid]; a = IDX[rid]
    nu = c.get("nu")
    v = look(name)
    if not nu or not nu.get("p") or v is None or None in nu["p"]:
        return
    pr, fa, ca = v[0] * grams / 100 / N, v[1] * grams / 100 / N, v[2] * grams / 100 / N
    p = nu["p"]
    old = p[:]
    p[0] = round(p[0] + pr, 1); p[1] = round(p[1] + fa, 1); p[2] = round(p[2] + ca, 1)
    p[3] = round(p[3] + kcal(pr, fa, ca))
    if nu.get("h") and old[3]:
        # per 100 g follows the portion (same portion weight)
        k = (p[3] / old[3]) if old[3] else 1
        h = nu["h"]
        if a[5] and a[6] == "g":
            nu["h"] = [round(p[0] / a[5] * 100, 1), round(p[1] / a[5] * 100, 1), round(p[2] / a[5] * 100, 1), round(p[3] / a[5] * 100)]
        else:
            nu["h"] = [round(x * k, 1) for x in h[:3]] + [round(h[3] * k)]
    a[8] = int(round(p[3]))


def set_qty(rid, ci, ri, q):
    f, c = CARDS[rid]; a = IDX[rid]
    row = c["c"][ci][2][ri]
    old = row[1]; row[1] = q
    N = a[4] or 1
    pi = product_for(row[0], a)
    if pi is not None:
        for l in a[10]:
            if l[0] == pi:
                l[1] = round(l[1] + (q - old) / N, 2)
    elif a[10]:
        fn = fold(row[0])
        pj = next((PN[v] for v in (fn, re.sub(r"\s*\([^)]*\)", "", fn).strip(), fn.split(",")[0].strip()) if v in PN), None)
        if pj is not None:
            a[10].append([pj, round((q - old) / N, 2)])
    nu_add(rid, row[0], q - old, N)
    DIRTY.add(f)


def save():
    for f in DIRTY:
        jsonio.save(f, FILES[f])
    jsonio.save("index.json", D)


ALG = {1: "Gluten", 2: "Crustaceans", 3: "Eggs", 4: "Fish", 5: "Peanuts", 6: "Soybeans", 7: "Milk", 8: "Nuts", 9: "Celery",
       10: "Mustard", 11: "Sesame", 12: "Sulphites", 13: "Lupin", 14: "Molluscs"}


def _split_al(s):
    """Leading list of "N Name (sources)" segments, and the rest of the text."""
    segs, rest, pos = [], "", 0
    while True:
        m = re.compile(r"(\d{1,2}) ([A-Z][A-Za-z]+)((?: \([^)]*\))?)").match(s, pos)
        if not m:
            rest = s[pos:]; break
        segs.append([int(m.group(1)), m.group(2), m.group(3)])
        pos = m.end()
        if s.startswith(" · ", pos) and re.match(r"\d{1,2} [A-Z]", s[pos + 3:]):
            pos += 3
        else:
            rest = s[pos:]; break
    return segs, rest


def _join_al(segs, rest):
    if not segs:
        r = rest.lstrip(" ·.")
        return ("None of the 14 EU allergens." + (" " + r if r else "")).strip()
    return " · ".join(f"{n} {nm}{src}" for n, nm, src in sorted(segs)) + rest


def _contains(rest, segs):
    return re.sub(r"\. Contains [^.]*\.", "." + (" Contains " + ", ".join(nm.lower() for _, nm, _ in sorted(segs)) + "." if segs else ""), rest, count=1).replace("..", ".")


def remove_alg(rid, n):
    f, c = CARDS[rid]; a = IDX[rid]
    if n in a[7]: a[7].remove(n)
    segs, rest = _split_al(c.get("al") or "")
    segs = [s for s in segs if s[0] != n]
    c["al"] = _join_al(segs, _contains(rest, segs)); DIRTY.add(f)


def add_alg(rid, n, source):
    f, c = CARDS[rid]; a = IDX[rid]
    if n not in a[7]: a[7].append(n); a[7].sort()
    al = c.get("al") or ""
    if re.match(r"None of the 14", al): al = ""
    segs, rest = _split_al(al)
    if not any(s[0] == n for s in segs):
        segs.append([n, ALG[n], f" ({source})"])
    c["al"] = _join_al(segs, _contains(rest, segs)); DIRTY.add(f)
