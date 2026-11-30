#!/usr/bin/env python3
"""Prints the English text of one collection for translation into Spanish: python3 tools/es_dump.py <collection-slug> [from] [to]
Translations go to tools/site-data/es/<collection-slug>.json; ingredient names to tools/site-data/es/ing.json."""
import json, os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
args = [x for x in sys.argv[1:] if not x.startswith("--")]
fs = args[0]; a = int(args[1]) if len(args) > 1 else 0; b = int(args[2]) if len(args) > 2 else 9999
idx = json.load(open(os.path.join(ROOT, "index.json"), encoding="utf-8"))
names = {r[0]: r[1] for r in idx["r"]}
d = json.load(open(os.path.join(ROOT, "r", fs + ".json"), encoding="utf-8"))
esf = os.path.join(ROOT, "tools/site-data/es/ing.json")
ing = json.load(open(esf, encoding="utf-8")) if os.path.exists(esf) else {}
if "--ing" in sys.argv:
    print(json.dumps(sorted({x[0] for r in d.values() for c in r["c"] for x in c[2] if x[0] not in ing and x[0].lower() != "yield"} | {x[1] for r in d.values() for c in r["c"] for x in c[2] if isinstance(x[1], str) and x[1] not in ing}), ensure_ascii=False)); sys.exit()
out = {}
for k in list(d)[a:b]:
    r = d[k]
    out[k] = {"n": names.get(k, ""), "yl": r.get("yl", ""), "c": [[c[0], c[3]] for c in r["c"]], "st": r.get("st", ""), "al": r.get("al", "")}
print(json.dumps(out, ensure_ascii=False, indent=0))
