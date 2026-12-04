#!/usr/bin/env python3
"""One chilled-storage rule for every tech card (Plamen, 04.12.2026):
   chilled = 0–4 °C; raw fish and seafood (and raw mince, already 0–2 °C) = 0–2 °C.
Rewrites "0–3 °C", "0–5 °C", "0–6 °C" and "0–8 °C" in storage lines and steps of r/*.json and of the Spanish
translations in tools/site-data/es/. A sentence about raw fish or seafood gets 0–2 °C. Existing 0–2 °C stays.
Cooling targets ("≤ 5 °C within 90 min", "→ 3 °C") are a different pattern and are not touched.
Run from the repo root: python3 tools/recipes/normalize_chill.py [--dry]"""
import glob, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CHILL = re.compile(r"\b0\s*[–-]\s*[3568]\s*°C")
SEA = r"(fish|salmon|trout|tuna|cod|hake|sea ?bass|bream|mackerel|sardine|anchov|herring|halibut|turbot|sole|seafood|prawn|shrimp|scallop|oyster|mussel|clam|squid|octopus|cuttlefish|crab|lobster|langoustine|crayfish|roe|caviar|sashimi|sushi|nigiri|ceviche|crudo|tiradito|poke|tartare|carpaccio|gravlax" \
      r"|pescado|salmón|atún|bacalao|merluza|lubina|dorada|marisco|gamba|langostino|vieira|ostra|mejillón|almeja|calamar|pulpo|cangrejo|bogavante|boquer|sardina)"
SAUCES = re.compile(r"\b(fish|oyster|anchovy) sauce|\bshrimp paste|\bsalsa de pescado|\bsalsa de ostras", re.I)
SEAW = re.compile(r"\b" + SEA, re.I)
RAWMEAT = re.compile(r"\btartare\b", re.I)  # steak tartare too: raw, 0–2 °C
COOKED = re.compile(r"\b(cooked|baked|fried|roasted|grilled|smoked|poached|steamed|confit|stock|broth|base|without|in oil|chicken|pork|"
                    r"cocid|horneado|frito|asado|ahumado|fondo|caldo|sin)\b", re.I)


def raw_sea(sent):
    """A sentence about raw fish or seafood: fish words left after sauces are removed, nothing cooked or preserved."""
    t = SAUCES.sub("", sent)
    return bool(SEAW.search(t) or RAWMEAT.search(t)) and not COOKED.search(t)


def fix_text(t, n):
    if not t or not CHILL.search(t): return t
    parts = re.split(r"((?<=[.;])\s+)", t)  # sentences and the spaces between them
    for k in range(0, len(parts), 2):
        sent = parts[k]
        if not CHILL.search(sent): continue
        raw = raw_sea(sent)
        parts[k] = CHILL.sub("0–2 °C" if raw else "0–4 °C", sent)
        n[1 if raw else 0] += 1
    return "".join(parts)

def main(dry):
    n = [0, 0]
    for f in sorted(glob.glob(os.path.join(ROOT, "r", "*.json"))):
        d = json.load(open(f, encoding="utf-8")); before = json.dumps(d, ensure_ascii=False)
        for v in d.values():
            v["st"] = fix_text(v.get("st", ""), n)
            for c in v.get("c", []):
                if len(c) > 3: c[3] = [fix_text(s, n) for s in c[3]]
        if not dry and json.dumps(d, ensure_ascii=False) != before:
            raw = open(f, encoding="utf-8").read()  # keep the file's own layout (two styles exist)
            open(f, "w", encoding="utf-8").write(json.dumps(d, ensure_ascii=False, separators=(",", ":")) if ": " not in raw[:200] else json.dumps(d, ensure_ascii=False))
    for f in sorted(glob.glob(os.path.join(ROOT, "tools", "site-data", "es", "*.json"))):
        d = json.load(open(f, encoding="utf-8")); before = json.dumps(d, ensure_ascii=False)
        if not isinstance(d, dict): continue
        for v in d.values():
            if not isinstance(v, dict): continue
            if "st" in v: v["st"] = fix_text(v["st"], n)
            for c in v.get("c", []):
                if len(c) > 1 and isinstance(c[1], list): c[1] = [fix_text(s, n) if isinstance(s, str) else s for s in c[1]]
        if not dry and json.dumps(d, ensure_ascii=False) != before:
            open(f, "w", encoding="utf-8").write(json.dumps(d, ensure_ascii=False, separators=(",", ":")).replace('},"', '},\n"') + "\n")
    print(f"0–4 °C: {n[0]} sentences, raw fish/seafood 0–2 °C: {n[1]} sentences" + (" (dry run)" if dry else ""))

if __name__ == "__main__":
    main("--dry" in sys.argv)
