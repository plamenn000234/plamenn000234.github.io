#!/usr/bin/env python3
"""HACCP core temperature on every card that cooks meat, poultry, fish, seafood or an egg dish (analysis 04.12.2026, item 10).
A card that already names a core / probe temperature is left alone. The point is added to the last cooking step of the
component that holds the raw protein, by the kitchen rule for that protein and method:
  poultry, mince, offal, braised/stewed/boiled meat ............ core ≥ 75 °C
  duck/goose breast seared or roasted pink ..................... core 57–60 °C, rest 5 min
  pork roasted, grilled, fried ................................. core ≥ 68 °C, rest 5 min
  beef, veal, lamb, game roasted, grilled, seared .............. core 55–57 °C medium-rare, 63 °C medium; rest 5 min
  fish, prawns, squid, octopus, crab, lobster .................. core ≥ 63 °C
  mussels, clams ............................................... until every shell opens; discard closed ones
  custard, crème anglaise, curd, sabayon ....................... 82–84 °C, until it coats the spoon (never boil)
  baked custard, quiche, flan, frittata, omelette, scrambled eggs core ≥ 72 °C, set in the centre
Cakes, breads, doughs and batters (eggs as a baking ingredient) get no core point.
Run from the repo root: python3 tools/recipes/add_core_temps.py [--dry] [--show N]"""
import glob, json, os, random, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
HAS = re.compile(r"\bcore\b|\bprobe\b|internal temp|pasteuri|≥ ?(6[3-9]|7\d|8\d) ?°C|\b8[2-5] ?°C\b|until (all |every )?(the )?shells? open", re.I)
NOT_RAW = re.compile(r"\b(beans?|cheese|milk|yogh|yogurt|cream|butter|garlic|onion|ginger|shallot|cooked|smoked|canned|tinned|sauce|paste|stock|broth|dried|powder|cured|salami|chorizo|prosciutto|jamón|ham\b|bacon|pancetta|lardons?|guanciale|anchov|bonito flakes|katsuobushi|dashi|fat|lard|dripping|gelatin|bones?|carcass|roe|caviar|egg wash|yolks? for glaze|for brushing)", re.I)
P = [  # (kind, ingredient pattern)
    ("duck_breast", r"\b(duck|goose) breast|magret"),
    ("poultry", r"\b(chicken|turkey|duck|goose|quail|guinea fowl|poussin|capon)\b"),
    ("mince", r"\b(mince|minced (beef|pork|lamb|meat|veal|chicken|turkey)|ground (beef|pork|lamb|meat|veal|chicken|turkey)|sausages?|kofta|patt(y|ies)|meatballs?|liver|kidneys?|hearts?|tripe|offal|giblets|sweetbreads?)\b"),
    ("pork", r"\bpork\b|\bsuckling pig\b"),
    ("red", r"\b(beef|veal|steak|sirloin|ribeye|rib-eye|fillet of beef|tenderloin|brisket|oxtail|ox cheek|lamb|mutton|goat|kid|rabbit|venison|boar|hare)\b"),
    ("shellopen", r"\b(mussels?|clams?|cockles?|vongole)\b"),
    ("fish", r"\b(fish|salmon|cod|hake|trout|tuna|sea ?bass|bream|mackerel|sardines?|halibut|turbot|sole|carp|pike|perch|catfish|tilapia|snapper|monkfish|herring|haddock|pollock|plaice|zander|swordfish|prawns?|shrimps?|scallops?|squid|calamari|octopus|cuttlefish|crab|lobster|langoustines?|crayfish)\b"),
]
SLOW = re.compile(r"\b(braise|braised|stew|stewed|simmer|simmered|boil|boiled|poach|poached|confit|pressure|slow[- ]cook|sous[- ]vide|casserole|cholent|ragù|ragu)\b", re.I)
COOKV = re.compile(r"\b(bake|baked|roast|roasted|fry|fried|deep-fry|pan-fry|grill|grilled|griddle|sear|seared|brown|braise|braised|stew|simmer|boil|poach|poached|confit|steam|steamed|sauté|saute|stir-fry|cook|cooked|char|barbecue|bbq|smoke)\b", re.I)
CUSTARD = re.compile(r"\b(crème anglaise|creme anglaise|anglaise|custard sauce|pastry cream|crème pât|creme pat|lemon curd|ice[- ]cream base|egg nog)\b", re.I)
EGGDISH = re.compile(r"\b(quiche|flan|crème brûlée|creme brulee|crème caramel|creme caramel|baked custard|frittata|omelette|omelet|tortilla española|spanish omelette|scrambled|shakshuka|clafoutis|bread and butter pudding|strata|kuku|tamagoyaki|chawanmushi|egg custard|custard tart|pastéis|pasteis|savoury custard|royale)\b", re.I)

WHOLE = re.compile(r"\b(steaks?|fillet|tenderloin|rack|loin|rump|sirloin|ribeye|rib-eye|entrecôte|chops?|cutlets?|leg|joint|saddle|côte|picanha|tri-tip|flank|skirt|onglet|hanger|tomahawk|carpaccio|roast beef|rosbif|tagliata)\b", re.I)

RULE = {
    "red_small": "Core ≥ 63 °C.",
    "duck_breast": "Core 57–60 °C (pink), rest 5 min.",
    "poultry": "Core ≥ 75 °C.",
    "mince": "Core ≥ 75 °C.",
    "pork_slow": "Core ≥ 75 °C.", "pork": "Core ≥ 68 °C, rest 5 min.",
    "red_slow": "Core ≥ 75 °C.", "red": "Core 55–57 °C for medium-rare, 63 °C for medium; rest 5 min.",
    "fish": "Core ≥ 63 °C.",
    "shellopen": "Cook until every shell opens; discard any that stay closed.",
    "custard": "Cook to 82–84 °C, until it coats the spoon; never boil.",
    "pastrycream": "Boil 1–2 min, whisking, so the starch cooks: core ≥ 85 °C.",
    "eggdish": "Core ≥ 72 °C, set in the centre.",
}


GENERIC = {"fresh", "boneless", "skinless", "fillet", "fillets", "whole", "peeled", "frozen", "large", "small", "diced", "cleaned",
           "trimmed", "portions", "pieces", "breast", "breasts", "thigh", "thighs", "legs", "wings", "shoulder", "belly", "neck", "with", "skin",
           "bone", "medium", "sliced", "cubes", "headless", "tails", "tubes", "meat", "white", "dark", "free", "range", "organic", "deveined", "shell"}


def raw_protein(name):
    """(kind, words to look for in the steps) for a raw protein ingredient, else None."""
    if NOT_RAW.search(name): return None
    for kind, pat in P:
        m = re.search(pat, name, re.I)
        if m:
            words = {w.lower().rstrip("s")[:5] for w in re.findall(r"[A-Za-zÀ-ÿ]{4,}", name) if w.lower() not in GENERIC}
            words.add(m.group(0).lower().rstrip("s").split()[-1][:5])
            return (kind, words)
    return None


def plan(v):
    """(component index, step index, sentence) for one card, or None."""
    if HAS.search(json.dumps(v, ensure_ascii=False)): return None
    comps = v.get("c", [])
    allsteps = " ".join(s for c in comps for s in (c[3] if len(c) > 3 else []))
    name = (comps[0][0] if comps else "")
    # egg dishes first: a custard or an egg dish names itself in the steps or a component name
    hay = allsteps + " " + " ".join(c[0] for c in comps)
    eggs = any(re.search(r"\b(eggs?|yolks?)\b", i[0], re.I) and not NOT_RAW.search(i[0]) for c in comps for i in c[2])
    rank = ["duck_breast", "poultry", "mince", "pork", "red", "fish", "shellopen"]
    found = []  # (rank, kind, word, component)
    for ci, c in enumerate(comps):
        for i in c[2]:
            r = raw_protein(i[0])
            if r: found.append((rank.index(r[0]), r[0], r[1], ci))
    found.sort(key=lambda x: (x[0], x[3]))
    if not found and eggs:
        if CUSTARD.search(hay): kind = "custard"
        elif EGGDISH.search(hay): kind = "eggdish"
        else: return None
        for ci, c in enumerate(comps):
            steps = c[3] if len(c) > 3 else []
            for si in range(len(steps) - 1, -1, -1):
                s = steps[si]
                if s.startswith(("To serve", "To use")): continue
                own_eggs = re.search(r"\b(eggs?|yolks?)\b", " ".join(i[0] for i in c[2]), re.I)
                if own_eggs and COOKV.search(s) and ((kind == "custard" and re.search(r"\b(thicken|coats? the spoon|nappe|custard|anglaise|curd|crème pât|pastry cream)\b", s, re.I)) or (kind == "eggdish" and re.search(r"\b(bake|set|cook|scramble|fry)\b", s, re.I))):
                    return (ci, si, RULE[kind], kind)
        return None
    for _, kind, words, ci in found:
        pat = re.compile(r"\b(" + "|".join(re.escape(w) for w in words) + r")", re.I)
        for cj in [ci] + [x for x in range(len(comps)) if x != ci]:
            steps = comps[cj][3] if len(comps[cj]) > 3 else []
            first = next((i for i, st in enumerate(steps) if pat.search(st)), None)
            if first is None and cj == ci and steps: first = 0  # its own component cooks it without naming it
            if first is None: continue
            # the last cooking step from where the protein first appears (sear ... then braise 2 h: the braise)
            cook = [i for i in range(first, len(steps)) if COOKV.search(steps[i]) and not steps[i].startswith(("To serve", "To use"))]
            if not cook: continue
            si = cook[-1]; tail = " ".join(steps[first:si + 1])
            k = kind
            if kind in ("pork", "red"):
                if SLOW.search(tail): k = kind + "_slow"
                elif kind == "red" and not WHOLE.search(tail + " " + " ".join(i[0] for i in comps[ci][2])): k = "red_small"
            return (cj, si, RULE[k], k)
    return None


def apply(s, add):
    s = s.rstrip()
    if not s.endswith((".", "!", "?")): s += "."
    return s + " " + add


SKIP = {"butchery-yield-tests"}  # yield tests, no cooking
# Claude's card-by-card review (04.12.2026): "skip" = the rule does not fit this card (raw by design, sous-vide, cured,
# a stock or sauce, the step found is not the cooking step); a kind = use that rule instead.
DECISIONS = json.load(open(os.path.join(ROOT, "tools", "recipes", "core_decisions.json"), encoding="utf-8"))


def main(dry, show):
    n = {}; samples = []
    for f in sorted(glob.glob(os.path.join(ROOT, "r", "*.json"))):
        if os.path.basename(f)[:-5] in SKIP: continue
        raw = open(f, encoding="utf-8").read(); d = json.loads(raw); ch = False
        for rid, v in d.items():
            p = plan(v)
            if not p or DECISIONS.get(rid) == "skip": continue
            ci, si, add, kind = p
            if rid in DECISIONS: kind = DECISIONS[rid]; add = RULE[kind]
            n[kind] = n.get(kind, 0) + 1
            old = v["c"][ci][3][si]; v["c"][ci][3][si] = apply(old, add); ch = True
            samples.append((os.path.basename(f)[:-5], rid, v["c"][0][0], kind, v["c"][ci][3][si]))
        if ch and not dry:
            open(f, "w", encoding="utf-8").write(json.dumps(d, ensure_ascii=False, separators=(",", ":")) if ": " not in raw[:200] else json.dumps(d, ensure_ascii=False))
    print("added:", n, "total", sum(n.values()), "(dry run)" if dry else "")
    random.seed(7)
    for x in random.sample(samples, min(show, len(samples))): print(" ", x[0], x[1], x[2], x[3], "|", x[4][-170:])


if __name__ == "__main__":
    a = sys.argv; main("--dry" in a, int(a[a.index("--show") + 1]) if "--show" in a else 0)
