#!/usr/bin/env python3
"""One serving line per card (analysis 04.12.2026, item 11).
In a SERVICE / TO SERVE / PLATING / SERVING component that already ends with a hand-written "To serve:" (or "To use:")
line, a short older line that only states the portion ("150 g warm or at room temperature.", "2 crescents per portion.")
repeats it, sometimes with other numbers. Such lines are removed; process steps (cut, reheat, toast ...) stay.
The Spanish translation of the card loses the same step, so EN and ES stay step-for-step.
Run from the repo root: python3 tools/recipes/dedupe_service.py [--dry]"""
import glob, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SV = {"SERVICE", "TO SERVE", "PLATING", "SERVING"}
PORTION = re.compile(r"^(≈\s*)?(\d[\d.,–-]*\s*(g|kg|ml|l|cl|pieces?|pcs|slices?|portions?|balls?|crescents?|squares?|skewers?)?\b|one\b|two\b|three\b|per portion|per guest|a portion|1 piece)", re.I)
VERB = re.compile(r"\b(boil|fry|toast|cut|slice|warm|reheat|regenerate|pipe|top|peel|rub|grill|bake|open|pack|mix|beat|fold|simmer|sear|press|pour|whisk|blend|roll|dip|brush|glaze|spoon|drizzle|sprinkle|dust|garnish with|assemble|fill|stuff|wrap|chill|cool|freeze|thaw|soak|marinate|season|blanch|poach|steam|roast|confit|cure|torch|flambé|carve|portion into|cook)\b", re.I)


def is_portion_line(s):
    return len(s) <= 120 and bool(PORTION.match(s.strip())) and not VERB.search(s)


def main(dry):
    es = {}
    for p in glob.glob(os.path.join(ROOT, "tools", "site-data", "es", "*.json")):
        d = json.load(open(p, encoding="utf-8"))
        if isinstance(d, dict) and all(isinstance(v, dict) and "c" in v for v in list(d.values())[:3]): es[os.path.basename(p)[:-5]] = d
    n = n_es = 0; touched_es = set()
    for f in sorted(glob.glob(os.path.join(ROOT, "r", "*.json"))):
        fs = os.path.basename(f)[:-5]; raw = open(f, encoding="utf-8").read(); d = json.loads(raw); ch = False
        for rid, v in d.items():
            for ci, c in enumerate(v["c"]):
                if c[0].upper() not in SV or len(c) < 4 or not any(s.startswith(("To serve", "To use")) for s in c[3]): continue
                drop = [j for j, s in enumerate(c[3]) if not s.startswith(("To serve", "To use")) and is_portion_line(s)]
                if not drop: continue
                c[3] = [s for j, s in enumerate(c[3]) if j not in drop]; n += len(drop); ch = True
                e = es.get(fs, {}).get(rid)
                if e and ci < len(e["c"]) and len(e["c"][ci][1]) == len(c[3]) + len(drop):
                    e["c"][ci][1] = [s for j, s in enumerate(e["c"][ci][1]) if j not in drop]; n_es += len(drop); touched_es.add(fs)
        if ch and not dry:
            open(f, "w", encoding="utf-8").write(json.dumps(d, ensure_ascii=False, separators=(",", ":")) if ": " not in raw[:200] else json.dumps(d, ensure_ascii=False))
    if not dry:
        for fs in touched_es:
            open(os.path.join(ROOT, "tools", "site-data", "es", fs + ".json"), "w", encoding="utf-8").write(json.dumps(es[fs], ensure_ascii=False, separators=(",", ":")).replace('},"', '},\n"') + "\n")
    print(f"removed {n} repeated portion lines ({n_es} in Spanish)" + (" (dry run)" if dry else ""))


if __name__ == "__main__":
    main("--dry" in sys.argv)
