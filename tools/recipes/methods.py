"""Replace the method (steps) of existing tech cards with detailed STANDARD.md methods (plan item 2, 04.12.2026).

Input file format (one or more cards):
    @@ <card id>
    ## <COMPONENT NAME>      (in card order; names must match the card's components)
    1. step ...
    2. step ...
    st <storage line>        (optional: replaces the card's storage text)
Ingredients, yields and nutrition are not touched. Spanish copies (tools/site-data/es) keep their own text.
Usage: python3 tools/recipes/methods.py tools/recipes/methods/batch-01.txt [--dry]
"""
import glob, os, re, sys
sys.path.insert(0, os.path.dirname(__file__))
import jsonio

STEP = re.compile(r"^\s*\d+\.\s+(.*\S)\s*$")


def parse(p):
    cards, cur, comp = {}, None, None
    for ln in open(p, encoding="utf-8"):
        ln = ln.rstrip("\n")
        if not ln.strip() or ln.startswith("#!"):
            continue
        if ln.startswith("@@ "):
            cur = cards.setdefault(ln[3:].split("|")[0].strip(), {"c": [], "st": None}); comp = None
        elif ln.startswith("## "):
            comp = [ln[3:].split("::")[0].strip(), []]; cur["c"].append(comp)
        elif ln.startswith("st "):
            cur["st"] = ln[3:].strip()
        else:
            m = STEP.match(ln)
            assert m and comp is not None, (p, ln)
            comp[1].append(m.group(1))
    return cards


def main():
    files = [a for a in sys.argv[1:] if not a.startswith("--")]; dry = "--dry" in sys.argv
    new = {}
    for f in files:
        new.update(parse(f))
    R = {}
    for f in sorted(glob.glob("r/*.json")):
        o = jsonio.load(f)
        for k in o:
            if k in new: R[k] = (f, o)
    bad = 0
    for k, v in new.items():
        if k not in R:
            print("missing card", k); bad += 1; continue
        card = R[k][1][k]
        names = [c[0] for c in card["c"]]
        if [c[0] for c in v["c"]] != names:
            print("components differ", k, names, [c[0] for c in v["c"]]); bad += 1; continue
        if not v["c"][-1][1] or not v["c"][-1][1][-1].startswith("To serve"):
            print("last step must be 'To serve:'", k); bad += 1; continue
        if any(not c[1] for c in v["c"]) and False:
            pass
        old = sum(len(s) for c in card["c"] for s in c[3])
        for c, nc in zip(card["c"], v["c"]):
            c[3] = nc[1]
        if v["st"]:
            card["st"] = v["st"]
        newl = sum(len(s) for c in card["c"] for s in c[3])
        if newl < 450:
            print("still short", k, newl)
    print(len(new), "cards,", bad, "problems")
    if bad or dry:
        sys.exit(1 if bad else 0)
    for f in {R[k][0] for k in new}:
        jsonio.save(f, R[next(k for k in new if R[k][0] == f)][1])


main()
