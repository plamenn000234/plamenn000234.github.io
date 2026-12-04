"""Merge duplicate cards: keep the fuller card, show it in the other card's collection too (also),
drop the duplicate, remember old id -> kept id in index.json "gone" (the app resolves favourites, notes and links)
and in tools/site-data/merged-04-12-2026.json (the site writes 301s)."""
import json, os, sys
sys.path.insert(0, os.path.dirname(__file__))
import cardfix as cf, jsonio

PAIRS = [("e9d18674", "46d2f43a"), ("80166c1d", "7a438126"), ("1d0dfa01", "69ecfd7c"), ("09d20696", "26a41441"),
         ("e1646445", "f0bc47af"), ("1f7dd054", "a419ebd3"), ("fbbfe54f", "7aa28fd7")]

def weight(rid):
    f, c = cf.CARDS[rid]
    return sum(len(s.split()) for comp in c["c"] for s in comp[3]) + (50 if c.get("nu") else 0)

D = cf.D; gone = D.setdefault("gone", {})
mp = os.path.join("tools", "site-data", "merged-04-12-2026.json")
merged = json.load(open(mp)) if os.path.exists(mp) else {}
for a, b in PAIRS:
    if a not in cf.IDX or b not in cf.IDX: continue
    keep, drop = (a, b) if weight(a) >= weight(b) else (b, a)
    K, X = cf.IDX[keep], cf.IDX[drop]
    for fo in [X[2]] + X[9]:
        if fo != K[2] and fo not in K[9]: K[9].append(fo)
    f, _ = cf.CARDS[drop]
    del cf.FILES[f][drop]; cf.DIRTY.add(f)
    D["r"] = [r for r in D["r"] if r[0] != drop]
    gone[drop] = keep; merged[drop] = [keep, X[1]]
    for es in __import__("glob").glob("tools/site-data/es/*.json"):
        d = jsonio.load(es)
        if isinstance(d, dict) and drop in d:
            del d[drop]; jsonio.save(es, d)
    print(drop, X[1][:50], "->", keep, K[1][:50])
for k, v in list(gone.items()):
    while v in gone: v = gone[v]
    gone[k] = v
cf.save()
json.dump(merged, open(mp, "w"), ensure_ascii=False, indent=0)
