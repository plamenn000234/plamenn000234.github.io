#!/usr/bin/env python3
"""Merges a chunk of Spanish translations (JSON on stdin) into tools/site-data/es/<collection>.json and checks it against the English card."""
import json, os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
fs = sys.argv[1]; p = os.path.join(ROOT, "tools/site-data/es", fs + ".json")
cur = json.load(open(p, encoding="utf-8")) if os.path.exists(p) else {}
new = json.load(sys.stdin); src = json.load(open(os.path.join(ROOT, "r", fs + ".json"), encoding="utf-8"))
for k, v in new.items():
    s = src[k]; assert len(v["c"]) == len(s["c"]), (k, "components")
    for a, b in zip(v["c"], s["c"]): assert len(a[1]) == len(b[3]), (k, a[0], "steps", len(a[1]), len(b[3]))
cur.update(new)
open(p, "w", encoding="utf-8").write(json.dumps(cur, ensure_ascii=False, separators=(",", ":")).replace('},"', '},\n"') + "\n")
print(fs, len(cur), "/", len(src))
