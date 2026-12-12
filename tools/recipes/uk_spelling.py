"""One spelling: British English, as in the rest of the book (yoghurt, chilli, aubergine, courgette, spring onion, coriander, colour).
The dish "chili" (chili con carne, Cincinnati chili) keeps its name."""
import re, sys, os, glob, json
sys.path.insert(0, os.path.dirname(__file__))
import jsonio

RULES = [
    (r"\b([Yy])ogurt", r"\1oghurt"),
    (r"\b(green|red|bird's eye|dried|fresh|hot|long|Thai|Green|Red|Dried|Fresh|Hot|Long) chili(es)?\b", lambda m: f"{m.group(1)} chilli{'es' if m.group(2) else ''}"),
    (r"\b([Cc])hili (flakes|paste|powder|oil|sauce|pepper|peppers|seeds|threads|crisp|jam|salt|butter|vinegar|garlic)\b", r"\1hilli \2"),
    (r"\b([Cc])hili \(seeds out\)", r"\1hilli (seeds out)"),
    (r"\band chili\b(?! con)", "and chilli"), (r"\bchili and\b", "chilli and"), (r"\bchili, (?=[a-z])", "chilli, "),
    (r"\bEggplants?\b", "Aubergine"), (r"\beggplants\b", "aubergines"), (r"\beggplant\b", "aubergine"),
    (r"\bZucchini\b", "Courgette"), (r"\bzucchini\b", "courgette"),
    (r"\bScallions\b", "Spring onions"), (r"\bscallions\b", "spring onions"), (r"\bScallion\b", "Spring onion"), (r"\bscallion\b", "spring onion"),
    (r"\bCilantro\b", "Coriander"), (r"\bcilantro\b", "coriander"),
    (r"\bcolor\b", "colour"), (r"\bColor\b", "Colour"),
]
RX = [(re.compile(a), b) for a, b in RULES]
KEEP = re.compile(r"Cōng Yóu|Zucchine|zucchine")

def fix(s):
    if not isinstance(s, str) or KEEP.search(s): return s
    for rx, b in RX: s = rx.sub(b, s)
    return s

def walk(o):
    if isinstance(o, str): return fix(o)
    if isinstance(o, list): return [walk(x) for x in o]
    if isinstance(o, dict): return {(fix(k) if isinstance(k, str) and len(k) > 8 and not re.fullmatch(r"[0-9a-f]{8}", k) else k): walk(v) for k, v in o.items()}
    return o

n = 0
for f in sorted(glob.glob("r/*.json")) + ["index.json", "learn.json"] + sorted(glob.glob("lessons/*.json")) + ["tools/site-data/es/ing.json"]:
    d = jsonio.load(f); new = walk(d)
    if json.dumps(new, ensure_ascii=False) != json.dumps(d, ensure_ascii=False):
        jsonio.save(f, new); n += 1
print(n, "files")
