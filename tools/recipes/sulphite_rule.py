"""One-off (04.12.2026), Plamen's rule: allergen 12 Sulphites = wine (and wine vinegar), fortified wine, Shaoxing
and dried apricots. Not sake, mirin, spirits (brandy, rum, whisky...), raisins or prunes.
Adds 12 where a card has a "yes" ingredient and no 12; removes 12 where its listed sources are all "no" items
and the card has no "yes" ingredient."""
import os, re, sys
sys.path.insert(0, os.path.dirname(__file__))
from cardfix import CARDS, IDX, ings, add_alg, remove_alg, _split_al, save

YES = re.compile(r"\b(wine|sherry|port wine|\bport\b|madeira|marsala|vermouth|champagne|prosecco|cava|crémant|shaoxing|"
                 r"mulled wine|dried apricots?|apricots?, dried|verjuice|balsamic|lambrusco|noilly|lillet|sangria|prošek|vin jaune|vin santo)\b", re.I)
NOTYES = re.compile(r"non-?alcoholic|alcohol-free|de-?alcoholi[sz]ed|0\.0|rice wine vinegar|wine leaves|vine leaves|plum wine", re.I)
NO = re.compile(r"\b(sake|mirin|brandy|cognac|calvados|armagnac|rum|whisk(?:e)?y|bourbon|vodka|gin|tequila|kirsch|grappa|rakia|rakija|"
                r"schnapps|liqueur|amaretto|grand marnier|cointreau|raisins?|sultanas?|currants?|prunes?|dried fruit|candied|"
                r"pflümli|ouzo|pastis|cider|beer|ale|stout|lager|marc|eau de vie|spirit)\b", re.I)
add = rem = 0
for rid, (f, c) in CARDS.items():
    a = IDX[rid]
    yes = [x[0] for _, _, x in ings(c) if YES.search(x[0]) and not NOTYES.search(x[0])]
    if yes and 12 not in a[7]:
        add_alg(rid, 12, yes[0].lower().split(",")[0]); add += 1
    elif not yes and 12 in a[7]:
        segs, _ = _split_al(c.get("al") or "")
        src = next((s[2] for s in segs if s[0] == 12), "")
        items = [i.strip() for i in src.strip(" ()").split(",") if i.strip()]
        if items and all(NO.search(i) for i in items):
            remove_alg(rid, 12); rem += 1
        elif not items and re.search(r"(?:^|· )12 Sulphites(?! \()", c.get("al") or "") and any(NO.search(x[0]) for _, _, x in ings(c)):
            remove_alg(rid, 12); rem += 1  # listed without a source; the only candidates are sake, mirin or spirits
save()
print("added", add, "removed", rem)

# Notes like "Check sake label for 12 Sulphites." on cards whose only candidates are sake, mirin or spirits.
from cardfix import DIRTY
k = 0
for rid, (f, c) in CARDS.items():
    a = IDX[rid]; al = c.get("al") or ""
    if 12 not in a[7] or any(YES.search(x[0]) and not NOTYES.search(x[0]) for _, _, x in ings(c)):
        continue
    m = re.search(r"\s*Check ([a-z ,/&]+?) labels? for 12 Sulphites\.?", al)
    if m and NO.search(m.group(1)) and not re.search(r"(?:^|· )12 Sulphites \(", al):
        c["al"] = (al[:m.start()] + al[m.end():]).strip() or "None of the 14 EU allergens."
        a[7].remove(12); DIRTY.add(f); k += 1
save()
print("label notes removed", k)
