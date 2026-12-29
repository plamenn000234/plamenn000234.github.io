"""Nutrition of 50 cards whose protein was wrong, 25.12.2026. In the dashi cards an earlier recount took the whole dashi
for dry bonito flakes (75 g protein per 100 g) and subtracted it, so protein was 0 with eggs, meat or fish in the card.
Three guinea fowl cards and a gammon counted the bones; the others had lost the main ingredient. Two salt cod fritters
were recounted with the new cod weight (all the absorbed frying oil counted). Five whole-fish cards
counted head and bones.
Values per portion [protein, fat, carbs] worked out from the ingredient rows with tools/nutrition.py; kcal = 4/9/4.
Usage from the repo root: python3 tools/recipes/nutrition_fix_25_12.py (sets fixed values, safe to run again)."""
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
import cardfix as cf

V = {
    "a89e1ee2": [14.9, 4.9, 32.4], "1371ea55": [24.9, 7.0, 77.2], "c8f9b3c6": [8.8, 3.2, 5.1], "3343127d": [16.4, 6.2, 62.7],
    "bb05eef7": [5.2, 4.3, 9.3], "d4381ad5": [12.4, 8.5, 20.0], "efa09944": [5.3, 0.2, 2.4], "ceacb4ed": [10.0, 1.4, 11.5],
    "f2c7ad84": [8.4, 0.5, 5.4], "af696b4d": [10.4, 3.5, 51.7], "ddb754ef": [3.3, 1.2, 4.4], "bfd87ec5": [1.9, 8.2, 7.9],
    "b8dfebf4": [24.7, 10.3, 19.3], "ba989e42": [14.2, 5.3, 40.6], "01d4aa8a": [8.1, 11.6, 16.1], "1df31a16": [11.6, 10.6, 5.1],
    "ebe761c1": [41.4, 30.5, 90.2], "126bdc9c": [15.9, 7.0, 59.8], "91912b1c": [5.0, 1.9, 7.6], "7725d5bf": [21.0, 42.0, 61.0],
    "1e6dbd4b": [42.9, 20.9, 77.3], "0ad6edb2": [6.3, 21.0, 43.0], "a8005de8": [14.0, 1.8, 71.3], "6028fa79": [10.6, 8.9, 1.3],
    "21f5d248": [28.7, 16.4, 11.6], "f835d1b1": [12.1, 2.0, 4.0], "819d018b": [22.4, 19.9, 33.4], "6fcc262f": [48.6, 43.0, 36.2],
    "e41bc38b": [20.3, 17.0, 5.5], "0e30df1b": [60.0, 77.0, 2.7], "d6a0d316": [9.9, 10.1, 61.0], "eb8602e0": [60.8, 40.8, 2.9],
    "3fd0fddc": [55.3, 44.0, 13.5], "01624052": [71.9, 51.8, 13.7], "161295cf": [33.5, 22.0, 8.9], "5a2f8ad9": [33.0, 32.0, 55.2],
    "b487bc29": [56.0, 28.0, 86.8], "1363b3a1": [26.7, 16.1, 13.9], "521d4aed": [25.5, 17.6, 23.1],
    "9113669f": [33.3, 28.9, 27.5], "c01a57e1": [36.5, 38.5, 17.8], "20239ec4": [20.2, 11.2, 17.8], "8358d410": [29.6, 30.2, 4.9],
    "f5cd8cd4": [46.4, 28.3, 3.6],
    # chocolate for the shells and orange coating, frying oil: only the part that stays in the piece
    "4462e5d7": [0.9, 3.6, 5.9], "538c3521": [0.6, 3.7, 4.3], "ff96c2b4": [0.5, 3.3, 6.0], "b0fc333e": [0.3, 1.4, 6.1],
    "3e8497c4": [0.3, 1.7, 1.7], "71c6728f": [0.0, 3.0, 0.0],
    # naked cake: the sponge from the sub-recipe was not counted
    "80a5c4a9": [5.7, 30.0, 44.2],
}
for i, p in V.items():
    f, c = cf.CARDS[i]; a = cf.IDX[i]
    k = round(4 * p[0] + 9 * p[1] + 4 * p[2]); print(i, a[1][:50], c["nu"]["p"], "->", k)
    c["nu"] = {"p": p + [k], "h": [round(x * 100 / a[5], 1) for x in p] + [round(k * 100 / a[5])]}
    a[8] = k; cf.DIRTY.add(f)
cf.save()
