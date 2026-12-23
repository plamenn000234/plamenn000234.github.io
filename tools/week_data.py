"""Week-planning facts for every recipe in index.json, stored as r[i][13] = [mode, hours, freeze_days, kit, name]:

  mode   2 = cook the whole dish ahead, 1 = make parts ahead and finish on the evening, 0 = cook on the day
  hours  how long the dish (mode 2) or its shortest-lived part (mode 1) keeps chilled, 0 for mode 0
  freeze days a cooked dish keeps at -18 C (mode 2 only), 0 = do not plan it from the freezer
  kit    bits, special equipment the method asks for (KIT below)
  name   1 = the part after the first " · " is the plain English name, show it first to home cooks

Read from the card's own storage text ("st") and method. The text is free-form and sometimes gives the life of the raw
product, so every unclear case falls to the safe side: a shorter time, or "cook on the day".
Home limits on top of the card: cooked dishes 72 h (foodsafety.gov: 3 to 4 days), cooked fish and seafood 48 h,
dishes with cooked rice 24 h (Food Standards Scotland). The app shortens this to 48 h in the UK region.

Run from the repo root after cards change (tools/add_recipes.py does it):
  python3 tools/week_data.py            write index.json
  python3 tools/week_data.py --check    fail when index.json is out of date (CI)
  python3 tools/week_data.py --show 40  print a random sample to read
"""
import collections, json, os, random, re, sys

os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))

HOUR = {"h": 1, "d": 24, "w": 168, "m": 720}
TEMP = re.compile(r"(?:[≤<]\s*)?[−-]?\d+(?:\s*[–-]\s*[−-]?\d+)?\s*°\s*C")
DUR = re.compile(r"(\d+(?:[.,]\d+)?)(?:\s*[–-]\s*\d+(?:[.,]\d+)?)?\s*(h|hrs?|hours?|days?|d|weeks?|wks?|months?)\b", re.I)
DPLUS = re.compile(r"\bD\s*\+\s*(\d)\b")
RAW = re.compile(r"\braw\b|uncooked|unbaked|unfried|marinat|bread(?:ed|ing)\b|crumbed|batter|dough|unfilled|unglazed|undressed|uncut|before (?:baking|frying|cooking|glazing)|"
                 r"skewer(?:ed|s)|patties|shaped|trimmed|portioned|cured|brined|salted|soaked|washed|cut (?:veg|fruit)|shell|live\b|thawed|vacuum.?packed (?:meat|fish)|opened", re.I)
# the dish cannot be finished ahead: something is cooked, dressed or added at the last moment
LAST = re.compile(r"\bto order|\bat once|immediately|same day|day of|on the day|at service|before (?:serving|service)|not (?:be )?(?:stored|held|reheat\w*|keep)|(?:do|does) not (?:store|hold|reheat|keep|refrigerate)|"
                  r"serve (?:fresh|within|straight)|best (?:fresh|eaten|within|served)|freshly|à la minute|consume within|within \d+ ?(?:min|h) of|add [^.;]{2,40} (?:at|after|when|to serve|on reheating)|\bfinish(?!ed)|\bdress(?:ed)?\b", re.I)
# a part of the dish, not the dish, unless the dish itself is one ("Tomato Sauce")
PART = re.compile(r"\b(?:sauce|base|filling|dressing|vinaigrette|pur[eé]e|topping|crumbs?|crumble|croutons?|croûtons?|jus|gravy|glaze|broth|stock|syrup|cream|butter|mayo\w*|aioli|toum|salsa|pickles?|relish|jam|jelly|compote|garnish|vegetables|veg|leaves|herbs?|nuts?|ganache|custard|mash|potatoes|rice|pasta|noodles|beans|cases?|shells?|discs?|sponges?|components?|elements?|mise|marinade|paste|oil|foam|gel|mix)\b", re.I)
SKIP = re.compile(r"\b(?:reheat|regenerat|refresh|re-?crisp|hot[- ]?hold|hold (?:hot|for service|at ≥|≥)|thaw|defrost|cool(?:ed|ing)? (?:from|below|to|within|quickly)|blast[- ]?chill\w*(?: (?:below|to|from|within))?|discard|probe)\b", re.I)
NOFREEZE = re.compile(r"(?:do not|don't|never|not suitable for|not (?:be )?|no|cannot be|avoid) ?freez\w*|not freez\w*|freezing (?:is )?not", re.I)
AMBIENT = re.compile(r"ambient|room temp|airtight|dry store|cool,? dry|cupboard|jar|tin\b|wrapped|bag", re.I)
WHOLE = re.compile(r"^(?:the )?(?:whole|cooked|braised|roast(?:ed)?|baked|finished|assembled|complete|filled|glazed|dish|soup|stew|curry|cake|tart|pie|bread|loaf|loaves|gratin|casserole|ragù|ragu|terrine|chilled|cut portions?|portions?|stored?|keeps?|keep|hold|refrigerate\w*|fridge|covered|sealed|cook-chill\w*|freezes?|or|and|chill(?:ed)?|label\w*|use within|cooled)\b", re.I)

RAWDISH = re.compile(r"tartare?\b|carpaccio|crudo|sashimi|sushi|nigiri|\bpoke\b|ceviche|tiradito|aguachile|oysters?\b|raw bar|raw (?:sea|fish|beef|tuna|salmon)", re.I)
# keeps safely but is not worth eating reheated: fried, seared, toasted, dressed, egg and sandwich dishes
FRESH = re.compile(r"\bfried\b(?! rice)|\bfritt|fritter|tempura|\bcrisp|schnitzel|katsu|croquette|pakora|bhaji|falafel|\bchips\b|\bfries\b|steak|ribeye|rib-eye|sirloin|entrec[oô]te|tagliata|\bseared|\bgrilled\b|chargrilled|plancha|"
                   r"burger|sandwich|\bbun\b|toast\b|tostada|\btacos?\b|\bwraps?\b|omelette|scrambled|poached egg|fried egg|benedict|soufflé|\bsalads?\b|salade|insalata|\bpizza|flatbread|pancakes?|waffles?|cr[eê]pes?|popcorn|nachos|stir[- ]fr|"
                   r"carbonara|cacio e pepe|aglio|alle vongole|en papillote|spritz", re.I)
RICE = re.compile(r"\brice\b(?! (?:vinegar|flour|noodle|wine|paper|vermicelli|syrup|bran|starch|cake|crisp|cracker|krisp))|\b(?:arborio|carnaroli|basmati|bomba)\b", re.I)

KIT = [("water bath", r"sous[- ]vide|water bath at|immersion circulator|vacuum[^.]{0,60}\b[5-8]\d(?:\.\d)? ?°C"), ("combi steam", r"\bcombi\b[^.]*\bsteam|steam oven|\d+ ?% (?:steam|humidity|moisture)"),
       ("ice-cream machine", r"\bchurn|ice[- ]cream machine|pacojet"), ("siphon", r"siphon|\bn2o\b"), ("smoker", r"\bsmoker\b|cold[- ]smoke\b|smoking gun|smoke (?:at|for|over)"),
       ("deep fryer", r"deep[- ]?fr(?:y|ied)|\bfryer\b"), ("dehydrator", r"dehydrat"), ("pasta machine", r"pasta (?:machine|sheeter)|laminat(?:e|or) (?:the )?(?:pasta|dough)"),
       ("mincer", r"\bmincer\b|meat grinder|mince through|\d ?mm plate"), ("tandoor", r"tandoor\b(?!i)"), ("gels scale", r"alginate|gellan|methylcellulose|transglutaminase|xanthan|\bagar\b|lecithin|curing salt|nitrite")]
KIT = [(n, re.compile(p, re.I)) for n, p in KIT]


def temp_kind(t):
    v = [int(x) for x in re.findall(r"-?\d+", re.sub(r"(?<=\d)\s*[–-]\s*(?=[−-]?\d)", " ", t).replace("−", "-"))]
    if min(v) <= -12: return "freeze"
    if max(v) <= 8: return "chill"
    if min(v) >= 45: return "hot"
    return "room"


def facts(st):
    """[(label, kind, hours)] for every storage time in the text, plus whether something waits for the last moment."""
    out, last = [], False
    text = re.sub(r"\([^)]*\)", lambda m: " " if not DUR.search(m[0]) or SKIP.search(m[0]) else ", " + m[0][1:-1], st)
    text = DPLUS.sub(lambda m: m[1] + " days", text)
    text = re.sub(r"(?<=[a-zC\d]) (?=[A-Z][a-zé]+(?: [a-z&]+){0,3}: )", ". ", text)  # "... at -18 °C Croutons: 72 h": a missing full stop
    label = ""
    for sent in re.split(r"\.\s+|\.$|\n", text):
        label = ""
        for cl in re.split(r"\s*;\s*", sent):
            if not cl.strip(): continue
            ts, ds = list(TEMP.finditer(cl)), list(DUR.finditer(cl))
            head = cl[: min([m.start() for m in ts + ds] or [len(cl)])].strip(" :,–-≤<")
            head = re.sub(r"\b(?:at|for|max\.?|up to|keeps?|store[sd]?|chilled|frozen|freeze|or|ambient|(?:at )?room temp(?:erature)?|in the fridge|covered|airtight|wrapped|in (?:a )?(?:bag|jar|tin|box|sealed \w+))\b[ :,]*", "", head, flags=re.I).strip(" :,–-")
            if head and not SKIP.match(head): label = head
            if LAST.search(NOFREEZE.sub("", cl)): last = True
            for d in ds:
                pre = cl[: d.start()]
                if re.search(r"(?:within|in|after|every|ahead|≤|>|min\.?)\s*$", pre, re.I) and (SKIP.search(pre) or re.search(r"serv|garnish|finish|bake|fry|plate|cook|use(?!d)|eat|consume", pre, re.I) and not re.search(r"use within\s*$", pre, re.I)): continue
                if SKIP.search(cl[max(0, d.start() - 40): d.end()].split(",")[-1]) and not any(t.end() <= d.start() and temp_kind(t[0]) in ("chill", "freeze") for t in ts): continue
                t = ([t for t in ts if t.end() <= d.start()] or [None])[-1] or next((t for t in ts if t.start() >= d.end()), None)
                k = temp_kind(t[0]) if t else "freeze" if re.search(r"freez|frozen", cl, re.I) else "room" if AMBIENT.search(cl) else "chill" if re.search(r"fridge|chill|refrigerat|use within", cl, re.I) else "?"
                if k == "hot": continue
                out.append((label, k, float(d[1].replace(",", ".")) * HOUR[d[2][0].lower()]))
    return out, last


def is_whole(label, name):  # name: the dish's own name, without the garnishes after it
    """Does this storage line talk about the cooked dish itself (True) or about one of its parts?"""
    if not label: return True
    if RAW.search(label): return False
    part = PART.search(label)
    if part and part[0].lower().rstrip("s") not in name.lower(): return False
    if WHOLE.search(label): return True
    n = name.lower()
    w = re.findall(r"[a-zà-ÿœæ]{4,}", label.lower())
    return bool(w) and any(x.rstrip("s") in n for x in w)


def week(row, det, swap):
    name, sub, course, main = row[1], row[3], (row[12] or [-1])[0], (row[12] or [-1, -1])[1]
    st = det.get("st") or ""
    steps = " ".join(s for c in det["c"] for s in c[3])
    kit = sum(1 << i for i, (_, p) in enumerate(KIT) if p.search(steps))
    comps = [c for c in det["c"] if c[2] and not all(re.match(r"^(cooked |total )?yield", x[0], re.I) for x in c[2])]
    meal = course in (0, 1, 2, 3, 4, 5, -1)
    fs, last = facts(st)
    if not meal: fs = [(l, "chill" if k in ("room", "?") else k, h) for l, k, h in fs]
    own = " ".join(name.split(" · ")[: 2 if swap else 1])
    whole = [f for f in fs if is_whole(f[0], own)]
    parts = [f for f in fs if not is_whole(f[0], own)]
    cold = lambda a: [h for _, k, h in a if k == "chill"]
    # every component is ready and only waits: the shortest one decides
    W, P = cold(whole), cold(parts)
    # "Raw patties 24 h." says nothing about the cooked dish; "Raw 24 h; cooked 72 h" does
    if any(l for l, k, _ in whole if k == "chill"): P = [h for l, k, h in parts if k == "chill" and not RAW.search(l)]
    raw = any(RAW.search(l) for l, k, _ in parts if k in ("chill", "freeze")) and not any(l for l, k, _ in whole)
    frz = [h for _, k, h in whole if k == "freeze"]
    fz = 0 if NOFREEZE.search(st) or not frz else min(int(min(frz) / 24), 90)
    mode, hrs = 0, 0
    if W and not last and not raw: mode, hrs = 2, min(W + P)
    elif fz and not W and not P and not last and not raw: mode, hrs = 2, 0
    elif W or P: mode, hrs, fz = 1, min(W + P), 0
    if mode == 2 and meal and FRESH.search(name): mode, fz = 1, 0
    if re.search(r"yield test|\bprotocol\b|reference sheet", name, re.I): mode = 0
    if RAWDISH.search(name + " " + sub) and course not in (6, 7, 8, 9, 10): mode = 0
    if meal:
        cap = 72
        ing = [x[0] for c in det["c"] for x in c[2]]
        if main in (5, 6) or any(re.search(r"\b(?:prawns?|shrimps?|mussels?|clams?|squid|octopus|cod|salmon|tuna|hake|crab|lobster|scallops?)\b", x, re.I) for x in ing): cap = 48
        if any(RICE.search(x) for x in ing): cap = 24
        hrs = min(hrs, cap)
    hrs = min(int(hrs), 144)
    if mode == 1 and (hrs < 24 or len(comps) < 2): mode = 0  # nothing to make ahead
    if mode == 2 and hrs < 24: mode, hrs = (2, 0) if fz else (0, 0)
    if mode == 0: hrs = fz = 0
    if mode == 1: fz = 0
    return [mode, hrs, fz, kit]


def main():
    D = json.load(open("index.json", encoding="utf-8"))
    docs = {}
    for f in D["folders"]:
        p = "r/" + f[1] + ".json"
        if os.path.exists(p): docs.update(json.load(open(p, encoding="utf-8")))
    from week_names import plain_second
    second = plain_second(D["r"])
    stale, rows = 0, []
    for r in D["r"]:
        w = week(r, docs[r[0]], r[0] in second) + [1 if r[0] in second else 0]
        if len(r) < 13: r.append([-1, -1, -1])
        if len(r) > 13:
            stale += r[13] != w; r[13] = w
        else: stale += 1; r.append(w)
        rows.append((r, w))
    if "--check" in sys.argv:
        if stale: raise SystemExit(f"{stale} cards have no or old week data: run python3 tools/week_data.py")
        return print("week data is up to date")
    if "--show" in sys.argv:
        random.seed(int(os.environ.get("SEED", 1)))
        for r, w in random.sample(rows, int(sys.argv[sys.argv.index("--show") + 1])): print(w, r[1][:60], "|", docs[r[0]].get("st", "")[:200])
    else:
        json.dump(D, open("index.json", "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    meals = [w for r, w in rows if (r[12] or [-1])[0] <= 5]
    print("changed", stale, "| all", collections.Counter(w[0] for _, w in rows), "| dishes", collections.Counter(w[0] for w in meals),
          "| freezer", sum(w[2] > 0 for w in meals), "| hours", sorted(collections.Counter(w[1] for w in meals).items()), "| plain name second", sum(w[4] for _, w in rows))
    print({n: sum(w[3] >> i & 1 for _, w in rows) for i, (n, _) in enumerate(KIT)})


if __name__ == "__main__": main()
