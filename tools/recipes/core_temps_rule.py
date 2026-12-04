"""Core temperatures follow one rule: minced meat and sausages >= 75 °C, poultry (chicken, turkey) >= 75 °C.
Rewrites lower core targets (70-74 °C) in steps that are about mince/sausage or chicken/turkey,
skipping sous-vide steps (time-temperature pasteurisation)."""
import re, sys, os, json
sys.path.insert(0, os.path.dirname(__file__))
import cardfix as cf

MINCE = re.compile(r"\bmince|minced|ground (beef|pork|lamb|meat|veal|turkey|chicken)|burger|patt(y|ies)|kofta|k[öo]fte|meatball|kebab|[cć]evap|keftedes|sausage|polpett|frikadel|bratwurst|chipolata|merguez|sucuk|kubideh|lula", re.I)
BIRD = re.compile(r"\bchicken|turkey|poussin|capon|hen\b", re.I)
SKIP = re.compile(r"sous[- ]vide|water bath|bath at|vacuum[- ]cook|confit|pink|duck|goose|pigeon|squab|quail|game", re.I)
CORE = re.compile(r"(core(?: temperature)?(?: of| to| min\.?| at least)?\s*(?:≥|>=|min\.?)?\s*)(7[0-4])( °C)")
CORE2 = re.compile(r"(to |reaches |reach )(7[0-4])( °C (?:core|in the core|at the core|in the thickest))")

n = 0; cards = set()
for rid, (f, c) in cf.CARDS.items():
    name = cf.IDX[rid][1] if rid in cf.IDX else ""
    for comp in c["c"]:
        st = comp[3]
        for i, s in enumerate(st):
            if SKIP.search(s):
                continue
            if not (MINCE.search(s) or BIRD.search(s) or ((MINCE.search(name) or BIRD.search(name)) and not SKIP.search(name) and s.startswith("To serve"))):
                continue
            t = CORE.sub(lambda m: m.group(1) + "75" + m.group(3), s)
            t = CORE2.sub(lambda m: m.group(1) + "75" + m.group(3), t)
            t = t.replace("75 °C for 2 min", "75 °C")
            if t != s:
                st[i] = t; n += 1; cards.add(rid); cf.DIRTY.add(f)
print(n, "steps,", len(cards), "cards")
if "--dry" not in sys.argv:
    cf.save()
