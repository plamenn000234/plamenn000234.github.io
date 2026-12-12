"""10.12.2026 safety pass on tech cards (recipe & tools analysis, items 3-5).

3  Raw or rare finfish: one HACCP step on parasite control (EU Reg. 853/2004 Annex III VIII, 1276/2011).
   Live bivalves / raw scallops served raw: one HACCP step on source, tags, storage and service.
4  Raw or lightly cooked egg (mayonnaise, aioli, rouille, royal icing, unbaked mousse whites):
   the egg ingredient of that component becomes the pasteurised product, plus one HACCP step.
5  Curing salt: every card names its nitrite salt exactly ("Curing salt No. 1 (6.25 % sodium nitrite)"),
   dosed for an ingoing sodium nitrite level (EU Reg. 2023/2108, from 9.10.2025: 80 mg/kg for most meat
   products, 100 mg/kg for traditional dry-cured products). Where the old card used a European nitrite
   curing salt as the whole salt (2.5-2.8 %), the salt part moves to plain salt so the salting stays the same.
   A HACCP step states grams, meat weight and mg/kg.

Order lines in index.json (r[10], grams per portion) are moved with the ingredients.
Usage from the repo root: python3 tools/recipes/safety_10_12.py [--dry]
"""
import glob, json, os, re, sys
sys.path.insert(0, os.path.dirname(__file__))
import jsonio

DRY = "--dry" in sys.argv
NO1 = "Curing salt No. 1 (6.25 % sodium nitrite)"
NITRITE = 0.0625  # sodium nitrite share of curing salt No. 1

FISH = ("Parasite control (raw or rare fish, HACCP): use fish frozen to a core of −20 °C for at least 24 h "
        "or −35 °C for at least 15 h, or with the supplier's written statement that it is exempt (e.g. farmed salmon); "
        "thaw at 0–4 °C; record the lot and freezing dates.")
SHELL = ("Raw shellfish (HACCP): live bivalves only from an approved supplier with health mark; keep the shellfish tag 90 days; "
         "store alive at 2–6 °C, cup side down under a damp cloth (never in water or airtight); discard any open shell that does not close when tapped; "
         "shuck to order and serve within 30 min; not for vulnerable guests (pregnant, elderly, immunocompromised).")
SCALLOP = ("Raw scallops (HACCP): sashimi-grade scallop meat from an approved supplier with health mark; keep at 0–2 °C, "
           "use within 24 h of opening the pack, slice to order; not for vulnerable guests.")
EGG = ("Raw egg (HACCP, Salmonella): use pasteurised egg for this uncooked component; keep at 0–4 °C, "
       "use within 24 h, never top up an old batch with a new one.")

FISH_IDS = """c810a5ed 4646f8e0 04b108ae da02e015 eb024828 fbebcf31 0e0de81a 5308c539 178cc7f1 6ca8aab7 448ad89f
81f1c59a a63cd9ca ecc62cf3 9187fe13 9546fcd4 ae26208f f15a290b c248b80f 5522729a""".split()
FISH_RX = r"tuna|salmon|trout|sea bass|bream|mackerel|hamachi|yellowtail|kingfish|fish"
SHELL_IDS = "5335d496 c2df6cd4 968ec744 d8a1bb3a ecc62cf3".split()
SCALLOP_IDS = ["5b4c33b9"]

# card id -> component index (or None = every component whose egg is raw: listed by component name regex)
EGG_COMP = {
    "6d69ee4a": r"ALIOLI", "deae11f6": r"MAYONNAISE", "d758f9a3": r"ALIOLI", "eaa5ef60": r"ALIOLI", "538b4296": r"ALIOLI",
    "8fab7756": r"AIOLI", "77046872": r"ROUILLE", "260117f3": r"TOUM", "10407393": r"ROUILLE", "72ef6c25": r"ROUILLE",
    "5ada2c90": r"ROUILLE", "e58c2917": r"ALIOLI", "a821cf85": r"MAYONNAISE", "e9a1beb3": r"MAYONNAISE", "0cac3995": r"ROUILLE",
    "52660fe5": r"MAYONNAISE", "fa52ac68": r"YUCA|SALSA", "1e94b282": r"YOLK",
    "51192df1": r"ICING", "d0e8c469": r"ICING", "73ed3fb0": r"ICING", "a0d83450": r"MOUSSE",
    "dfa0c59e": r"KREM", "a8831c74": r"CUSTARD",
}
WHITES_ONLY = {"dfa0c59e", "a8831c74"}  # yolks there are cooked in the custard; only the folded whites are raw
EGG_NEW = [(r"^(fresh |free-range )?egg yolks?\b.*", "Egg yolks, pasteurised", "Egg yolks, pasteurised"),
           (r"^(fresh |free-range )?egg whites?\b.*", "Egg whites, pasteurised", "Egg whites, pasteurised"),
           (r"^(fresh |free-range |whole |large |medium )?eggs?\b(?!.*(boiled|wash))", "Eggs, pasteurised", "Eggs, pasteurised")]

# id: (component, basis g meat (or meat + brine water), ingoing mg/kg, what the basis is, salt row to keep the salting or None)
# salt row: None = old curing salt was already a No. 1 strength (0.1-0.3 %); "Salt" etc. = old cure was a European
# nitrite curing salt used as the whole salt: the difference goes to that plain-salt row (added when missing).
CURE = {
    "4f8baaff": (0, 4000, 100, "meat and fat", "Salt"), "f3cf37cb": (0, 2500, 100, "meat", "Salt"),
    "e9851c77": (0, 3000, 100, "meat", "Salt"), "60977920": (0, 10000, 100, "meat (mix for 10 kg)", "Salt"),
    "f5fd1a39": (0, 1500, 100, "meat", "Salt"), "47be794e": (0, 4000, 100, "meat and fat", "Salt"),
    "fb127ff2": (0, 2000, 100, "meat", "Salt"), "a0f87c40": (0, 3000, 100, "meat and fat", "Salt"),
    "e03f3d88": (0, 2000, 100, "meat", "Salt"), "20d26d72": (0, 2000, 100, "meat", "Salt"),
    "3aebb072": (0, 2500, 100, "meat", "Salt"), "7bb4effd": (0, 4000, 100, "meat and fat", "Salt"),
    "f30482ec": (0, 3000, 80, "meat", "Salt"), "5a8e4e48": (0, 4000, 100, "meat and fat", "Salt"),
    "a8dc545e": (0, 3000, 100, "meat", "Salt"), "3c891ad6": (0, 1500, 100, "meat", "Salt"),
    "dc5cd9d9": (0, 10000, 100, "meat and fat", "Salt"), "bac39f85": (0, 1500, 80, "sausage mix", "Salt"),
    "3b64697d": (1, 1850, 80, "meat, liver and fat", "Salt"),
    "ae466e6c": (0, 1500, 80, "boned terrine mix", None), "7a256c08": (0, 1600, 80, "boned terrine mix", None),
    "4d339609": (0, 5000, 80, "foie gras", None), "fcc80987": (0, 2500, 80, "meat", None),
    "9722c0ae": (0, 2000, 100, "meat", None), "5dda3a47": (0, 1700, 80, "terrine mix", None),
    "5ff32c24": (0, 1150, 80, "parfait mix", None), "0fc3b269": (0, 2000, 100, "meat", None),
    "00a6711e": (0, 3000, 100, "meat", None), "02920de4": (0, 3000, 100, "meat and fat", None),
    "ff4b1517": (0, 3000, 100, "meat", None), "23af8835": (0, 3000, 100, "meat", None),
    "97922851": (0, 2000, 100, "meat", None), "e033319f": (0, 5000, 80, "meat", None),
    "9865c395": (0, 1500, 100, "duck breasts", None), "fd08a6b4": (0, 5000, 100, "meat", "Salt"),
    "7a563bbd": (0, 2000, 80, "meat and fat", None), "983324b8": (0, 2500, 80, "belly", None),
    "15d226d4": (1, 2000, 100, "back fat", None),
    # brines: equilibrium level over meat + water
    "b06cb6d4": (0, 13000, 80, "(brisket 8 kg + brine water 5 L, equilibrium)", None),
    "7d3cdf97": (0, 3800, 80, "(venison 1.8 kg + brine water 2 L, equilibrium)", None),
    "ea57b889": (0, 4500, 80, "(tongue 1.5 kg + brine water 3 L, equilibrium)", None),
    "4cd8476a": (0, 8000, 80, "(brisket 4 kg + brine water 4 L, equilibrium)", None),
    "f1c1fa24": (0, 10000, 80, "(drumsticks 5 kg + brine water 5 L, equilibrium)", None),
}
CURE_RX = r"curing salt|nitrite|prague|pink salt"


def r1(x): return round(x + 1e-9, 1)


def fmt(x): return ("%.1f" % x).rstrip("0").rstrip(".")


def main():
    D = jsonio.load("index.json")
    P = D["products"]; pidx = {p[0]: i for i, p in enumerate(P)}
    row = {r[0]: r for r in D["r"]}
    det, where = {}, {}
    for f in sorted(glob.glob("r/*.json")):
        o = jsonio.load(f); det[f] = o
        for k in o: where[k] = f
    touched, bad = set(), []

    def card(k): touched.add(where[k]); return det[where[k]][k]

    def first_steps(c, ci):
        for j in range(ci, len(c["c"])):
            if c["c"][j][3]: return j
        return next(j for j in range(len(c["c"])) if c["c"][j][3])

    def has(c, txt): return any(txt[:40] in s for comp in c["c"] for s in comp[3])

    def move(k, name_rx, grams, new_name):
        """Move grams (batch) of an order line whose product matches name_rx to product new_name."""
        r = row[k]; N = r[4] or 1; g = grams / N
        cands = [l for l in r[10] if re.search(name_rx, P[l[0]][0], re.I)]
        if not cands: bad.append(f"{k}: no order line for {name_rx}"); return
        l = min(cands, key=lambda l: abs(l[1] - g))
        l[1] = round(l[1] - g, 2)
        if l[1] <= 0.005: r[10].remove(l)
        if new_name is None: return
        if new_name not in pidx: P.append([new_name, 6, "kg", 1.0, 1000.0, ""]); pidx[new_name] = len(P) - 1
        ni = pidx[new_name]
        hit = next((x for x in r[10] if x[0] == ni), None)
        if hit: hit[1] = round(hit[1] + g, 2)
        else: r[10].append([ni, round(g, 2)])

    def add_line(k, name, grams):
        r = row[k]; N = r[4] or 1; ni = pidx[name]
        hit = next((x for x in r[10] if x[0] == ni), None)
        if hit: hit[1] = round(hit[1] + grams / N, 2)
        else: r[10].append([ni, round(grams / N, 2)])

    # 3 fish and shellfish
    for ids, text, rx in ((FISH_IDS, FISH, FISH_RX), (SHELL_IDS, SHELL, r"oyster"), (SCALLOP_IDS, SCALLOP, r"scallop")):
        for k in ids:
            c = card(k)
            if has(c, text): continue
            ci = next((i for i, comp in enumerate(c["c"]) if any(re.search(rx, str(x), re.I) for x, q in comp[2])), 0)
            c["c"][first_steps(c, ci)][3].insert(0, text)

    # 4 eggs
    for k, crx in EGG_COMP.items():
        c = card(k); done = 0
        for ci, comp in enumerate(c["c"]):
            if not re.search(crx, comp[0], re.I): continue
            for ing in comp[2]:
                if not isinstance(ing[1], (int, float)): continue
                for rx, new, prod in (EGG_NEW[1:2] if k in WHITES_ONLY else EGG_NEW):
                    if re.search(rx, ing[0].strip(), re.I) and "pasteuri" not in ing[0].lower():
                        move(k, r"egg", ing[1], prod); ing[0] = new; done += 1; break
            if done and not has(c, EGG): c["c"][first_steps(c, ci)][3].insert(0, EGG)
            if done: break
        if not done: bad.append(f"{k}: no raw egg in {crx}")

    # 5 curing salt
    for k, (ci, basis, mg, what, salt) in CURE.items():
        c = card(k); comp = c["c"][ci]
        ing = next((x for x in comp[2] if re.search(CURE_RX, str(x[0]), re.I)), None)
        if not ing: bad.append(f"{k}: no curing salt in component {ci}"); continue
        old = float(ing[1]); new = r1(basis * mg / 1e6 / NITRITE)
        if salt is None and old * NITRITE * 1e6 / basis <= mg * 1.05: new = old  # already at or under the limit
        ing[0], ing[1] = NO1, (int(new) if new == int(new) else new)
        move(k, CURE_RX, old, "Curing salt No. 1")
        add_line(k, "Curing salt No. 1", 0)  # keeps the line even if no move happened
        move(k, r"Curing salt No\. 1", 0, None)
        r = row[k]; ln = next(x for x in r[10] if x[0] == pidx["Curing salt No. 1"]); ln[1] = round(new / (r[4] or 1), 2)
        if salt:
            extra = round(old - new)
            srow = next((x for x in comp[2] if re.search(r"^(fine |sea |coarse |coarse sea )?salt\b", str(x[0]), re.I) and "curing" not in str(x[0]).lower()), None)
            if srow: srow[1] = round(float(srow[1]) + extra) if isinstance(srow[1], (int, float)) else srow[1]
            else: comp[2].insert(comp[2].index(ing) + 1, ["Salt", extra])
            add_line(k, "Salt", extra)
        ppm = round(new * NITRITE * 1e6 / basis)
        step = (f"Nitrite (HACCP): {fmt(new)} g curing salt No. 1 (6.25 % sodium nitrite) for {fmt(basis / 1000)} kg {what} "
                f"= {ppm} mg/kg sodium nitrite (EU limit 80 mg/kg, traditional dry-cured 100 mg/kg); weigh to 0.1 g on a calibrated scale, "
                f"mix into the salt first, keep the curing salt locked and labelled; record batch, weights and dose.")
        st = comp[3] if comp[3] else c["c"][first_steps(c, ci)][3]
        old_steps = [s for s in st if s.startswith("Nitrite (HACCP)")]
        for s in old_steps: st.remove(s)
        st.insert(0, step)
    D["products"] = P
    print(len(touched), "files;", len(bad), "problems"); [print(" ", b) for b in bad]
    if DRY or bad: sys.exit(1 if bad else 0)
    for f in touched: jsonio.save(f, det[f])
    jsonio.save("index.json", D)


if __name__ == "__main__":
    main()
