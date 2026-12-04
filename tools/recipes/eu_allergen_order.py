"""One-off (04.12.2026): allergen numbers to the EU order of Reg. 1169/2011 Annex II.
Before: 12 Molluscs, 14 Sulphites. After: 12 Sulphites, 13 Lupin, 14 Molluscs.
Swaps the numbers in index.json (algs), in every card's `al` text (EN) and in the Spanish site cards, and keeps
the list in number order. Safe to run twice: it only touches "12 Molluscs"/"14 Sulphites" spelled the old way."""
import glob, json, os, re, sys
sys.path.insert(0, os.path.dirname(__file__))
import jsonio

SEG = re.compile(r"(\d{1,2}) ([^·(.]+?)( \([^)]*\))?(?= · |\.|$)")
OLD = {("12", "Molluscs"): "14", ("14", "Sulphites"): "12", ("12", "Moluscos"): "14", ("14", "Sulfitos"): "12"}


def fix_al(s):
    if not s:
        return s, False
    m = re.match(r"((?:\d{1,2} [^·]+?)(?: · \d{1,2} [^·]+?)*)(\.(?: .*)?|)$", s, re.S)
    if not m:
        return s, False
    head, tail = m.group(1), m.group(2)
    parts = head.split(" · ")
    out, changed = [], False
    for p in parts:
        mm = re.match(r"(\d{1,2}) (\S+)(.*)$", p, re.S)
        if not mm:
            return s, False
        n, name, rest = mm.groups()
        new = OLD.get((n, name.rstrip(",")))
        if new:
            n, changed = new, True
        out.append((int(n), f"{n} {name}{rest}"))
    if not changed:
        return s, False
    out.sort(key=lambda x: x[0])
    return " · ".join(p for _, p in out) + tail, True


def main():
    n_idx = n_al = n_es = 0
    D = jsonio.load("index.json")
    for a in ([] if D.get("algv") == 2 else D["r"]):
        if 12 in a[7] or 14 in a[7]:
            a[7] = sorted({12: 14, 14: 12}.get(x, x) for x in a[7]); n_idx += 1
    D["algv"] = 2
    jsonio.save("index.json", D)
    for f in sorted(glob.glob("r/*.json")):
        R = jsonio.load(f); ch = False
        for k, c in R.items():
            if isinstance(c, dict) and c.get("al"):
                s, ok = fix_al(c["al"])
                if ok: c["al"] = s; ch = True; n_al += 1
        if ch: jsonio.save(f, R)
    for f in sorted(glob.glob("tools/site-data/es/*.json")):
        R = jsonio.load(f); ch = False
        if not isinstance(R, dict): continue
        for k, c in R.items():
            if isinstance(c, dict) and c.get("al"):
                s, ok = fix_al(c["al"])
                if ok: c["al"] = s; ch = True; n_es += 1
        if ch: jsonio.save(f, R)
    print(f"index algs {n_idx}, EN al {n_al}, ES al {n_es}")


if __name__ == "__main__" and "--leftovers" not in sys.argv:
    if "--test" in sys.argv:
        for t in ["7 Milk (sour cream 20%) · 12 Molluscs (oysters) · 14 Sulphites (sherry vinegar). Menu lists 3/6/12 pcs.",
                  "12 Molluscs (octopus) · 14 Sulphites (white wine vinegar)", "4 Pescado (salmón) · 10 Mostaza · 14 Sulfitos (vinagre)"]:
            print(fix_al(t))
    else:
        main()


def leftovers():
    """Free-text allergen notes ("check label (10 Mustard, 14 Sulphites)") that the list parser leaves alone."""
    n = 0
    sw = lambda s: re.sub(r"\b(12|14) (Molluscs|Sulphites|Moluscos|Sulfitos)\b",
                          lambda m: ({"Molluscs": "14", "Moluscos": "14", "Sulphites": "12", "Sulfitos": "12"}[m.group(2)] + " " + m.group(2)), s)
    for f in sorted(glob.glob("r/*.json")) + sorted(glob.glob("tools/site-data/es/*.json")):
        R = jsonio.load(f); ch = False
        if not isinstance(R, dict): continue
        for k, c in R.items():
            if isinstance(c, dict) and isinstance(c.get("al"), str):
                s = sw(c["al"])
                if s != c["al"]: c["al"] = s; ch = True; n += 1
        if ch: jsonio.save(f, R)
    print("free-text notes", n)


if __name__ == "__main__" and "--leftovers" in sys.argv:
    leftovers()
