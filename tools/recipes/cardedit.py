"""Hand edits of tech-card methods (09.12.2026: core temps, exact grams instead of vague words, final "To serve" step).

Edit file format (one block per card):
    @@ <card id> | optional note
    - <old text> => <new text>   replace; old text must occur exactly once in the card's method steps
    x <old text>                 delete the one step that contains old text
    + <text>                     append a step to the end of the LAST component's method
    st <old text> => <new text>  replace in the storage line
Lines starting with # are comments. Usage from the repo root: python3 tools/recipes/cardedit.py FILE... [--dry]
"""
import glob, os, sys
sys.path.insert(0, os.path.dirname(__file__))
import jsonio


def load():
    R = {}
    for f in sorted(glob.glob("r/*.json")):
        o = jsonio.load(f)
        for k in o: R[k] = (f, o)
    return R


def parse(path, edits):
    cur = None
    for ln in open(path, encoding="utf-8"):
        ln = ln.rstrip("\n")
        if not ln.strip() or ln.startswith("#"): continue
        if ln.startswith("@@ "):
            cur = edits.setdefault(ln[3:].split("|")[0].strip(), []); continue
        assert cur is not None, ln
        if ln.startswith("- ") and " => " in ln: a, b = ln[2:].split(" => ", 1); cur.append(("r", a, b))
        elif ln.startswith("st ") and " => " in ln: a, b = ln[3:].split(" => ", 1); cur.append(("s", a, b))
        elif ln.startswith("x "): cur.append(("x", ln[2:], None))
        elif ln.startswith("+ "): cur.append(("+", ln[2:], None))
        else: raise SystemExit("bad line: " + ln)


def main():
    dry = "--dry" in sys.argv
    edits = {}
    for p in [a for a in sys.argv[1:] if a != "--dry"]: parse(p, edits)
    R = load(); bad = 0; touched = {}
    for k, ed in edits.items():
        if k not in R: print("missing card", k); bad += 1; continue
        card = R[k][1][k]
        for op, a, b in ed:
            if op == "s":
                if card.get("st", "").count(a) != 1: print(f"{k}: st '{a[:50]}' not found once"); bad += 1; continue
                card["st"] = card["st"].replace(a, b); continue
            if op == "+": card["c"][-1][3].append(a); continue
            n = sum(s.count(a) for c in card["c"] for s in c[3])
            if n != 1: print(f"{k}: '{a[:60]}' found {n} times"); bad += 1; continue
            c, i = next((c, i) for c in card["c"] for i, s in enumerate(c[3]) if a in s)
            if op == "r": c[3][i] = c[3][i].replace(a, b)
            else: del c[3][i]
        touched[R[k][0]] = R[k][1]
    print(len(edits), "cards,", bad, "problems")
    if bad or dry: sys.exit(1 if bad else 0)
    for f, o in touched.items(): jsonio.save(f, o)


main()
