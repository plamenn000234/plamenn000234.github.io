#!/usr/bin/env python3
"""Link library cards to the house preparation cards they use (analysis 10.12.2026, item 1).

An ingredient whose name is a preparation the library has its own card for (chicken stock,
mayonnaise, garam masala, puff pastry, ginger-garlic paste ...) adds that card's id to the
card's "ln" list, which the app and the site show as "Tech cards used here", and the ingredient
name to "li" ({ingredient name: card id}) so the app can open the prep card from the ingredient line.
Existing links are kept; the run is idempotent. Bought products (Kewpie, stock cubes, panko,
filo) are not linked.

Usage: python3 tools/recipes/prep_links.py [--dry] [--show TARGET_ID]
"""
import glob, os, re, sys, unicodedata
from collections import Counter, defaultdict

sys.path.insert(0, os.path.dirname(__file__))
import jsonio

ROOT = os.path.join(os.path.dirname(__file__), "..", "..")
MAXL = 8

# (pattern on the folded ingredient name without brackets, target card id); first match wins
MAP = [
    # stocks, jus and glazes
    (r"^white veal stock|^fond blanc", "9880cfed"),
    (r"^(brown |roasted |dark )?veal stock|^fond brun|^brown stock$", "790a4805"),
    (r"^(white |light |homemade |house |hot |warm |cold |fresh |unsalted )?chicken stock(?! cube| powder| paste| concentrate)", "6766526e"),
    (r"^(light |homemade |house |hot |warm |fresh |unsalted )?vegetable stock(?! cube| powder| paste| concentrate)", "fe00bf0d"),
    (r"^(brown |rich |homemade |house |hot |dark )?beef stock(?! cube| powder| paste| concentrate)", "57521376"),
    (r"^(white )?fish stock(?! cube| powder)|^fish fumet|^fumet", "5c7a5aee"),
    (r"^(brown |roasted )?lamb stock", "2e9f0b34"),
    (r"^(roasted |dark )?mushroom stock", "78ceff53"),
    (r"^(brown )?game stock", "0596d8a8"),
    (r"^court.bouillon", "66c36865"),
    (r"^kombu dashi", "0ae446ca"),
    (r"^niban dashi", "394e214a"),
    (r"^(ichiban |katsuo |bonito )?dashi(?! powder| granules| stock powder)", "c3857304"),
    (r"^tonkotsu broth", "d8d610f9"),
    (r"^(veal |reduced veal )?jus$|^veal jus|^jus de veau|^beef jus$|^brown jus$", "0d257440"),
    (r"^lamb jus", "8a147342"),
    (r"^(game|venison) jus|^game or veal jus", "f9cd8419"),
    (r"^(brown |roast )?chicken jus", "db9e19da"),
    (r"^(veal )?demi.glace", "17b5ae59"),
    (r"^glace de viande|^meat glaze", "a8117bb9"),
    (r"^glace de volaille|^chicken glaze", "abd6847e"),
    # emulsions and hot sauces
    (r"^(house |classic |homemade )?mayonnaise$|^mayonnaise, (house|homemade|classic)", "50c251e7"),
    (r"^(vegan|aquafaba) mayonnaise", "60d0478b"),
    (r"^aioli", "8803f2c8"),
    (r"^garlic mayonnaise", "a9279200"),
    (r"^beurre blanc", "74bbbb2e"),
    (r"^hollandaise", "284b3ba5"),
    (r"^(sauce )?bearnaise", "0c385889"),
    (r"^(sauce )?bechamel", "d563db35"),
    (r"^(chicken )?veloute$", "3b1d13f9"),
    (r"^(basic |classic |house )?tomato sauce$", "df5354d9"),
    (r"^pizza (tomato )?sauce", "5ae62f4a"),
    (r"^(basil )?pesto( genovese)?$|^pesto alla genovese", "09db1434"),
    (r"^(classic )?chimichurri$", "ebfe1a88"),
    (r"^salsa verde$", "4101cdc0"),
    (r"^(salsa )?romesco", "9c5474b6"),
    (r"^chermoula", "315f2c50"),
    (r"^gremolata", "9c6a0e34"),
    (r"^persillade", "5076b304"),
    (r"^harissa( paste)?$", "5467b1ad"),
    (r"^ponzu( sauce)?$", "467fd9e9"),
    (r"^teriyaki sauce", "17747b8f"),
    (r"^tonkatsu sauce", "bc88d0ef"),
    (r"^(bbq|barbecue) sauce", "d57a0df6"),
    (r"^chilli oil$|^chili oil$", "568f32cb"),
    (r"^(sichuan )?chilli crisp", "af4bfa37"),
    (r"^xo sauce", "f674ad25"),
    (r"^nam prik pao|^thai chilli jam", "15421e0a"),
    (r"^nuoc cham", "NUOCCHAM"),
    (r"^sambal oelek", "b395c4d7"),
    (r"^(thai )?sweet chilli sauce", "09d20696"),
    (r"^(tomato )?ketchup$", "f0f5d7c1"),
    (r"^tartare sauce", "613d5754"),
    (r"^(cocktail|marie rose) sauce", "92e857e6"),
    (r"^remoulade", "2c64a5be"),
    (r"^caesar dressing", "a7954faa"),
    (r"^ranch dressing", "3a65d95d"),
    (r"^(classic |french )?vinaigrette$", "39dd9e14"),
    (r"^french dressing", "2b7ee992"),
    (r"^tzatziki", "53f2fab0"),
    (r"^(cucumber )?raita$", "41bc3aed"),
    (r"^cranberry sauce", "a7dac97a"),
    (r"^mint sauce", "f9759c99"),
    (r"^bread sauce", "d4b5b170"),
    (r"^(bramley )?apple sauce", "ab699013"),
    (r"^red wine (reduction|jus)", "4d717fcb"),
    (r"^balsamic (reduction|glaze)", "3cefa5b8"),
    (r"^(ruby )?port reduction", "aa78165a"),
    (r"^(tamarind|imli) chutney", "770e57a0"),
    (r"^(green|mint|hari|coriander|mint.coriander) chutney", "c9527cd2"),
    (r"^coconut chutney", "8429cd18"),
    # pastes, spice blends, pickles
    (r"^tahini( paste)?$", "5e968a7d"),
    (r"^(ginger.garlic|garlic.ginger) paste", "93ec4841"),
    (r"^(mild |medium |hot |madras |indian )?curry powder", "840cc308"),
    (r"^garam masala", "b5ab0091"),
    (r"^chaat masala", "450c046e"),
    (r"^tandoori masala", "a2cc5368"),
    (r"^(thai )?red curry paste", "d5e89cdf"),
    (r"^(thai )?green curry paste", "b20f5c7c"),
    (r"^(achiote|annatto) paste|^recado rojo", "217256a2"),
    (r"^aji amarillo paste", "ca3fd7df"),
    (r"^aji panca paste", "5f62d7ad"),
    (r"^(chinese )?five.spice", "9e292047"),
    (r"^shichimi|^togarashi|^ichimi togarashi", "8561c3b3"),
    (r"^ras el hanout", "e27d5a73"),
    (r"^baharat|^lebanese (seven|7).spice|^seven.spice blend", "85b73f29"),
    (r"^za.atar( blend| mix)?$", "59cc168d"),
    (r"^dukkah", "58461aa0"),
    (r"^hawaij", "9695f83c"),
    (r"^berbere", "24efcdc8"),
    (r"^furikake", "e2bc5332"),
    (r"^tamarind (paste|pulp|puree|water|concentrate)", "3474fc2e"),
    (r"^(house |baechu |aged |cabbage )?kimchi$", "07da51b4"),
    (r"^sauerkraut", "f518fbce"),
    (r"^(pickled (sushi )?ginger|gari|sushi ginger)$", "ac74fc5c"),
    (r"^pickled red onions?$", "f66baa18"),
    (r"^(dill pickles?|pickled cucumbers?|pickles|fermented cucumbers?)$", "2aa38a03"),
    (r"^preserved lemons?( rind| peel)?$", "abfd4644"),
    (r"^(garlic confit|confit garlic)", "b36ca3a2"),
    (r"^shallot confit", "8c52636b"),
    (r"^(crispy|fried) shallots?$", "56553adc"),
    (r"^croutons", "34fc5df2"),
    (r"^(fresh |dried |dry |fine |coarse |toasted )?(white )?breadcrumbs$", "dbd5cd97"),
    (r"^pangrattato", "76024037"),
    (r"^(mushroom )?duxelles", "987a0459"),
    (r"^mirepoix", "092d27e2"),
    (r"^sofrito$", "d0dab0b2"),
    (r"^(white |blond |brown )?roux$", "f1630ead"),
    (r"^(pork )?sausage ?meat", "5b14b358"),
    (r"^house seitan", "956ece96"),
    (r"^(greek.style )?strained yoghurt|^hung curd", "199e2e80"),
    (r"^labneh", "1d0dfa01"),
    (r"^(house )?paneer$", "f497ffc7"),
    # pastry, sweet bases, syrups
    (r"^(sugar|simple|stock) syrup|^syrup 1:1", "766e4592"),
    (r"^(salted )?caramel sauce", "68096579"),
    (r"^dulce de leche", "047c0d72"),
    (r"^creme anglaise", "dd6ccb8a"),
    (r"^(creme patissiere|pastry cream)", "b7acfb20"),
    (r"^(creme )?chantilly$|^whipped cream$", "a2880a65"),
    (r"^(frangipane|almond cream)", "23b4bdb9"),
    (r"^(hazelnut )?praline( paste)?( 50 ?%)?$|^hazelnut praline paste", "9ac32f42"),
    (r"^hazelnut paste", "3bf3e7cd"),
    (r"^pistachio paste", "5870ef82"),
    (r"^(marzipan|almond paste)", "5c82196b"),
    (r"^lemon curd", "0b94cd14"),
    (r"^italian meringue", "6fb65aae"),
    (r"^swiss meringue$", "67537052"),
    (r"^(neutral glaze|nappage|neutral nappage)", "1a238e51"),
    (r"^apricot (jam|glaze)", "c2a8fd5f"),
    (r"^raspberry jam", "44a5a8ed"),
    (r"^redcurrant jelly", "cf933d5c"),
    (r"^lingonberry (jam|preserve)", "60537c69"),
    (r"^raspberry coulis", "dad2f1bc"),
    (r"^candied (orange |lemon |citrus )?peel|^mixed peel", "2ce9fb8a"),
    (r"^elderflower cordial", "21cf59a2"),
    (r"^lime cordial", "654c9b2b"),
    (r"^vanilla ice cream", "be2c0579"),
    (r"^inverted puff pastry", "de50ddf8"),
    (r"^(all.butter |rough )?puff pastry", "b91bbdcd"),
    (r"^(shortcrust pastry|savoury shortcrust|pate brisee)", "02b9260d"),
    (r"^(sweet shortcrust( pastry)?|pate sucree|sweet pastry)$", "f3c7cf9b"),
    (r"^pasta frolla", "038f3786"),
    (r"^(pate a choux|choux pastry|choux paste)", "197c7a7d"),
    (r"^(croissant|danish|croissant / danish) dough", "37b102d5"),
    (r"^pizza dough", "80716383"),
    (r"^(fresh )?egg pasta( dough)?$|^fresh pasta dough", "9bf21f98"),
    (r"^potato gnocchi$", "320bfed7"),
    (r"^(sourdough starter|levain|stiff levain|liquid levain)", "a2c4c122"),
    (r"^brioche (burger )?buns?", "5ff49e86"),
    (r"^brioche( loaf)?$", "4d0146d4"),
    (r"^(corn tortillas?|tortillas de maiz)", "73b6cdab"),
    (r"^(flour|wheat) tortillas?", "d02931d6"),
    (r"^(pita|pitta)( bread)?s?$", "8db6a383"),
    (r"^naan", "c1f51bb1"),
    (r"^chapatis?$", "a149aa55"),
    (r"^tempura batter", "18cf49c6"),
    (r"^beer batter", "74b10060"),
    (r"^(sushi rice|shari)", "4ed9e270"),
]


# never link these: bought/ready products, free-from versions the house card does not cover, regional variants
NO = re.compile(r"low.fodmap|vegan|gluten.free|\bgf\b|bought|ready|vol.au.vent|creole|rakkyo|\bor\b|cube|powdered|instant")


def fold(s):
    return "".join(c for c in unicodedata.normalize("NFD", s) if unicodedata.category(c) != "Mn").lower()


def base(name):
    s = fold(name)
    s = re.sub(r"\(.*?\)", "", s)
    return re.sub(r"\s+", " ", s).strip(" ,")


def main():
    args = sys.argv[1:]
    dry = "--dry" in args
    show = args[args.index("--show") + 1] if "--show" in args else None
    idx = jsonio.load(os.path.join(ROOT, "index.json"))
    rows = {r[0]: r for r in idx["r"]}
    head = {k: fold(r[1].split(" · ")[0]) for k, r in rows.items()}
    nuoc = [k for k, r in rows.items() if fold(r[1]).startswith("nuoc cham")]
    pats = [(re.compile(p), nuoc[0] if t == "NUOCCHAM" else t) for p, t in MAP]
    for _, t in pats:
        if t not in rows:
            raise SystemExit("unknown target " + t)
    hits, names, changed, files = Counter(), defaultdict(Counter), 0, 0
    for f in sorted(glob.glob(os.path.join(ROOT, "r", "*.json"))):
        data = jsonio.load(f)
        dirty = False
        for cid, d in data.items():
            add, li = [], {}
            for comp in d.get("c") or []:
                for ing in comp[2]:
                    b = base(ing[0])
                    if NO.search(fold(ing[0])):
                        continue
                    for rx, t in pats:
                        if rx.search(b):
                            if t != cid and head.get(t) != head.get(cid):
                                li[ing[0]] = t
                            if t != cid and head.get(t) != head.get(cid) and t not in add:
                                add.append(t)
                                names[t][ing[0]] += 1
                            break
            old = d.get("ln") or []
            new = old + [t for t in add if t not in old]
            new = new[:max(MAXL, len(old))]
            if li and d.get("li") != li:
                d["li"] = li
                dirty = True
            if new != old:
                for t in new[len(old):]:
                    hits[t] += 1
                d["ln"] = new
                dirty = True
                changed += 1
        if dirty:
            files += 1
            if not dry:
                jsonio.save(f, data)
    print(f"{changed} cards get new links in {files} files; {sum(hits.values())} links; {len(hits)} prep cards")
    for t, n in hits.most_common():
        print(f"{n:5} {t} {rows[t][1][:50]}")
    if show:
        print(names[show].most_common())


if __name__ == "__main__":
    main()
