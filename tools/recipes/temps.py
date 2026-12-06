"""Add cooking temperatures / HACCP points to existing tech-card methods by exact text replacement (06.12.2026).

Input file format:
    @@ <card id> | optional name
    - <old text> => <new text>     (old text must occur exactly once in the card's method steps)
Without arguments after the file: dump mode is `python3 tools/recipes/temps.py --dump N out.txt`
(next N cards whose method has no "°C" at all). Usage: python3 tools/recipes/temps.py FILE [--dry]
"""
import glob, json, os, sys
sys.path.insert(0, os.path.dirname(__file__))
import jsonio


def load():
    R = {}
    for f in sorted(glob.glob("r/*.json")):
        o = jsonio.load(f)
        for k in o: R[k] = (f, o)
    return R


def notemp(R, rows):
    return [k for k, (f, o) in R.items() if k in rows and not any("°C" in s for c in o[k]["c"] for s in c[3])]


def dump(n, out):
    I = json.load(open("index.json")); rows = {r[0]: r for r in I["r"]}; F = I["folders"]
    R = load(); ks = notemp(R, rows)
    ks.sort(key=lambda k: (rows[k][12][0] if rows[k][12] else 99, F[rows[k][2]][0], rows[k][1]))
    lines = []
    for k in ks[:n]:
        r = rows[k]; c = R[k][1][k]
        lines.append(f"@@ {k} | {r[1]} | N {r[4]} pg {r[5]} | {F[r[2]][0]} / {r[3]}")
        for x in c["c"]:
            lines.append(f"## {x[0]} :: " + "; ".join(f"{a} {b}" for a, b in x[2]))
            lines += [f"  {i+1}. {s}" for i, s in enumerate(x[3])]
        lines.append("st " + str(c.get("st", "")))
    open(out, "w").write("\n".join(lines) + "\n")
    print(len(ks), "cards without °C;", min(n, len(ks)), "dumped")


def main():
    if sys.argv[1] == "--dump":
        return dump(int(sys.argv[2]), sys.argv[3])
    dry = "--dry" in sys.argv
    edits, cur = {}, None
    for ln in open(sys.argv[1], encoding="utf-8"):
        ln = ln.rstrip("\n")
        if not ln.strip() or ln.startswith("#"): continue
        if ln.startswith("@@ "):
            cur = edits.setdefault(ln[3:].split("|")[0].strip(), [])
        else:
            assert ln.startswith("- ") and " => " in ln and cur is not None, ln
            a, b = ln[2:].split(" => ", 1); cur.append((a, b))
    R = load(); bad = 0; touched = set()
    for k, ed in edits.items():
        if k not in R: print("missing card", k); bad += 1; continue
        card = R[k][1][k]
        for a, b in ed:
            hits = [(c, i) for c in card["c"] for i, s in enumerate(c[3]) if a in s]
            n = sum(s.count(a) for c in card["c"] for s in c[3])
            if n != 1:
                print(f"{k}: '{a[:50]}' found {n} times"); bad += 1; continue
            c, i = hits[0]; c[3][i] = c[3][i].replace(a, b)
        if not any("°C" in s for c in card["c"] for s in c[3]):
            print(k, "still no °C"); bad += 1
        touched.add(R[k][0])
    print(len(edits), "cards,", bad, "problems")
    if bad or dry: sys.exit(1 if bad else 0)
    for f in touched: jsonio.save(f, R[next(k for k in edits if R[k][0] == f)][1])


main()
