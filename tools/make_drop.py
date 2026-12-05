"""Monthly content drop: lists the cards that are new since an older index.json (global plan item 17).
Usage: python3 tools/make_drop.py OLD_INDEX.json 2027-01 "January 2027"  -> adds or replaces that month at the top of drops.json.
Get the old index from git, e.g.: git show <commit-from-the-1st>:index.json > /tmp/old.json
Then write the intro and highlights ("intro", "hi") by hand in drops.json. The app shows the newest drop under Recipes; the site builds /new/ and /new/feed.xml."""
import json, os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
old, m, t = sys.argv[1], sys.argv[2], sys.argv[3]
oi = {r[0] for r in json.load(open(old, encoding="utf-8"))["r"]}
ids = [r[0] for r in json.load(open(os.path.join(ROOT, "index.json"), encoding="utf-8"))["r"] if r[0] not in oi]
p = os.path.join(ROOT, "drops.json")
drops = json.load(open(p, encoding="utf-8")) if os.path.exists(p) else []
cur = next((d for d in drops if d["m"] == m), None) or {"m": m, "t": t, "intro": "", "hi": []}
cur["ids"] = ids; drops = [cur] + [d for d in drops if d["m"] != m]
json.dump(drops, open(p, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print(f"{m}: {len(ids)} new cards")
