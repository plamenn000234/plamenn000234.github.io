"""Re-apply changed nutrition rows to existing cards.
Compares tools/nutrition.py with an older copy (default: git origin/main) ingredient by ingredient; where the matched
row changed, adds the macro difference (grams used / N), adds or removes allergens and fixes the diet mark when the
card's diet was the computed one. Cards whose portion weight is too small for the new macros are skipped (manual check).
Only use it for rows whose old match was in place when the cards were made; --skip REGEX leaves names out
(06.12.2026: tamarind was skipped: the "^tamari" row that shadowed it only existed from 04.12 and no later card used it).
Usage: python3 tools/recipes/nutrition_delta.py [--ref REF] [--skip REGEX] [--dry]"""
import importlib.util, os, re, subprocess, sys, tempfile
sys.path.insert(0, os.path.dirname(__file__))
import cardfix as cf
from nutrition import look as new_look

ref = sys.argv[sys.argv.index("--ref") + 1] if "--ref" in sys.argv else "origin/main"
src = subprocess.run(["git", "show", f"{ref}:tools/nutrition.py"], capture_output=True, text=True, check=True).stdout
tmp = os.path.join(tempfile.mkdtemp(), "nutrition_old.py"); open(tmp, "w").write(src)
spec = importlib.util.spec_from_file_location("nutrition_old", tmp); old = importlib.util.module_from_spec(spec); spec.loader.exec_module(old)
Z = (0, 0, 0, [], 2)
SKIP = re.compile(sys.argv[sys.argv.index("--skip") + 1], re.I) if "--skip" in sys.argv else None
n = 0
for rid, (f, c) in cf.CARDS.items():
    a = cf.IDX.get(rid)
    if not a: continue
    items = [x for _, _, x in cf.ings(c) if not (SKIP and SKIP.search(x[0]))]
    d = [0.0, 0.0, 0.0]; changed = []
    for x in items:
        o, w = old.look(x[0]) or Z, new_look(x[0]) or Z
        if tuple(o[:3]) != tuple(w[:3]) or sorted(o[3]) != sorted(w[3]) or o[4] != w[4]:
            changed.append(x[0])
            for i in range(3): d[i] += x[1] * (w[i] - o[i]) / 100
    if not changed: continue
    N = a[4] or 1
    nu = c.get("nu") or {}
    if nu.get("p") and None not in nu["p"] and any(abs(v) > 0.05 for v in d):
        p = nu["p"]; q = [round(max(0, p[i] + d[i] / N), 1) for i in range(3)]; q.append(round(q[0] * 4 + q[1] * 9 + q[2] * 4))
        pg = a[5] if a[6] == "g" and a[5] else None
        if (pg and sum(q[:3]) > pg) or (not pg and sum(q[:3]) > 100):
            print("skip (pg)", rid, a[1][:45]); continue
        c["nu"] = {"p": q, "h": ([round(v * 100 / pg, 1) for v in q[:3]] + [round(q[3] * 100 / pg)]) if pg else q}
        a[8] = q[3]; cf.DIRTY.add(f)
    olds = set(al for x in items for al in (old.look(x[0]) or Z)[3])
    news = set(al for x in items for al in (new_look(x[0]) or Z)[3])
    for al in sorted(news - olds):
        if al not in a[7]: cf.add_alg(rid, al, changed[0].lower())
    for al in sorted(olds - news):
        if al in a[7]: cf.remove_alg(rid, al)
    od = min([(old.look(x[0]) or Z)[4] for x in items] or [2]); nd = min([(new_look(x[0]) or Z)[4] for x in items] or [2])
    if od != nd and a[11] == od:
        a[11] = nd; cf.DIRTY.add(f)
    n += 1
    print(rid, a[1][:45], changed[:3])
print(n, "cards")
if "--dry" not in sys.argv: cf.save()
