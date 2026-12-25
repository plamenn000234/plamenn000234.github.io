#!/usr/bin/env python3
"""25.12.2026 course tags of cards that sat in the wrong section (sweet pies, intermezzi and buns under Mains, mole and meat
pies under Desserts, a pheasant and prawn cocktails under Drinks, chutneys under Starters). The first list was found on
20.12.2026 for PR #291, the second by reading the whole library. Also: Tagliatelle alla Bolognese counted as vegetarian,
because the ragu line has no product; its order lines now hold the ragu. Writes tools/recipes/tags.json and index.json.
Usage from the repo root: python3 tools/recipes/retag_25_12.py   (safe to run again)
"""
import json
# id: [course, main ingredient, cuisine], codes of tools/tag_recipes.py
FROM_291 = {
    "82048a0b": [1, 0, 1], "b0e7d2ed": [1, 5, 6], "97b2b9e0": [4, 9, 1], "c9f0479c": [4, 0, 3], "d26385b5": [8, -1, -1],
    "401718e8": [8, -1, -1], "2968db2b": [8, -1, 1], "6be21008": [8, -1, 9], "f16f06a4": [8, -1, -1],
    "8c492edb": [8, -1, -1], "269fb789": [8, -1, 9], "ed050519": [8, -1, -1], "a6e01087": [4, 3, 8], "56909534": [9, -1, -1],
    "62049733": [4, 4, -1], "2dd37979": [9, -1, 1], "a202ea2d": [5, 9, -1], "59f017ee": [7, -1, 1], "feec17da": [4, 0, 1],
    "cf578a02": [4, 1, 1], "f359b744": [4, 10, 1], "038f3786": [7, -1, 1], "a641bb0e": [7, -1, 1], "21be9b0d": [1, 5, 7],
    "7725d5bf": [4, 1, 7], "9956920c": [1, 6, 7], "489c1778": [4, 11, 7], "873b1b1c": [4, 1, 7], "ff921bdf": [4, 5, 7],
    "dfdfbba3": [6, -1, 7], "8d8eb792": [4, 1, 7], "bb7abfc3": [1, 3, -1], "022a827e": [1, 7, 5], "5d845ee4": [1, 1, 3],
    "ee52943c": [4, 3, 3], "3e426c4a": [4, 0, 3], "d9476939": [4, 5, 3], "95e407fb": [4, 2, 3], "25534cb1": [4, 0, 3],
    "c9badc04": [4, 0, 3], "24443547": [5, 11, 3], "759aaaaa": [4, 0, 9], "1c7f164e": [1, 5, 3], "53d29690": [4, 1, 4],
    "3599fa8c": [4, 1, 4], "9e47c403": [5, 11, 4], "8f491249": [5, 11, 4], "69349d49": [4, 0, 4], "1abfe7dc": [4, 11, 4],
    "034ece4b": [4, 1, 4], "3b180513": [1, 12, 5], "25956fa2": [4, 3, 5], "68473393": [1, 5, 3], "edc99a7e": [1, 5, 3],
    "c07db501": [8, -1, -1], "8f4c6d02": [8, -1, -1], "a0e13745": [8, -1, 1], "9eb355de": [8, -1, 9],
    "8920c6ad": [8, -1, -1], "40f587cb": [8, -1, -1], "4c84f86d": [6, -1, -1], "5623b1ea": [6, -1, -1],
    "ef858cfe": [6, -1, -1], "194b43a3": [6, -1, -1], "2a4dd840": [8, -1, -1], "b7284efa": [8, -1, -1],
    "54e5d380": [1, 8, 2], "6ca8aab7": [7, -1, 7], "81dfdb3d": [7, -1, 7],
}
# id: [course, main ingredient]; the cuisine stays
READ = {
    # sweets that were mains
    "be845991": [8, -1], "34bf8862": [8, -1], "db31247b": [8, -1], "80565eae": [8, -1], "bc9b1a10": [8, -1], "00e1880e": [8, -1],
    "a7bb4a2c": [8, -1], "4806682f": [8, -1], "14d56fa8": [8, -1], "5ee8770d": [8, -1], "b7d65fa9": [8, -1], "bdb88331": [8, -1],
    "9125b5e5": [9, -1],
    # dishes that were drinks, desserts or bread
    "ef4cbb7e": [4, 4], "44105bd6": [1, 6], "edb0b7bf": [1, 6], "ea4a0def": [0, -1], "051478d6": [1, 5], "4cf3c768": [1, 9],
    "5440dc76": [1, 11], "95dca7aa": [1, 9], "9ee3118a": [4, 9], "b0b2d5bd": [4, 11], "a93f420c": [1, 8], "fc8af81e": [1, 8],
    "8d344237": [1, 8], "51ab343e": [1, 8], "f4fbfd94": [4, 3], "ee22ea98": [5, 11], "f565e391": [4, 5], "c307c34e": [4, 3],
    "598256fc": [4, 6],
    # breakfast and drinks that were desserts
    "3030eae7": [0, -1], "36495a9d": [0, -1], "c49dc73d": [0, -1], "f55616da": [0, -1], "ebfaee79": [0, -1],
    "f120dc57": [10, -1], "d587f777": [10, -1],
    # sauces, pickles and components that were mains, starters or desserts
    "843cafda": [6, -1], "be3cb03d": [6, -1], "705baab8": [6, -1], "40ec74af": [6, -1], "e234e830": [6, -1], "206d199f": [6, -1],
    "2b5b5775": [6, -1], "235fec96": [7, -1], "5a844960": [7, -1], "58f05715": [7, -1], "0a74b07a": [7, -1], "4bde932e": [5, 9],
    # starters that were mains
    "379b3158": [1, 12], "8ce1781d": [1, 9], "7ddf4965": [1, 3], "23073822": [1, 5],
}
# second round, 25.12 evening: components, sauces, breads, sides and small bites that sat under Mains or Drinks
READ_2 = {
    # bases
    "4c08b2b5": [7, -1], "76024037": [7, -1], "1084c744": [7, -1], "779e81ae": [7, -1], "d5e89cdf": [7, -1],
    "38776e0c": [7, -1], "3e0a874f": [7, -1], "17f2db21": [7, -1], "89c0b1e2": [7, -1], "76fc4cc1": [7, -1],
    "71c6728f": [7, -1], "19656c71": [7, -1], "987a0459": [7, -1], "97ae6ed6": [7, -1], "27176e2f": [7, -1],
    "27f5b885": [7, -1], "cbc9c8c0": [7, -1], "ef9f504f": [7, -1], "a278e45e": [7, -1], "9d57131e": [7, -1],
    "e5b86120": [7, -1], "95698bdf": [7, -1], "7556bda2": [7, -1], "b28116d7": [7, -1], "fe013fa9": [7, -1],
    "427b1243": [7, -1], "983bbb52": [7, -1], "190c87d9": [7, -1], "a0279dc8": [7, -1], "76952147": [7, -1],
    "7df9bc88": [7, -1], "d858a492": [7, -1], "8fdcf490": [7, -1], "d328877a": [7, -1],
    # sauces
    "aab39bbf": [6, -1], "841b3e69": [6, -1], "595062c7": [6, -1], "a641a312": [6, -1], "ff24c274": [6, -1],
    "9eab3212": [6, -1], "b43aaf7d": [6, -1], "7301436d": [6, -1], "cff515c7": [6, -1], "79ad1903": [6, -1],
    "9bb481f6": [6, -1],
    # bread
    "c46599bb": [9, -1], "f1d69b45": [9, -1], "ccd636d4": [9, -1], "244c7ea6": [9, -1], "9cd6512f": [9, -1],
    "95853f2d": [9, -1],
    # desserts
    "9a5aeb8a": [8, -1], "66e6dc0c": [8, -1],
    # drinks
    "6f257359": [10, -1],
    # sides
    "a4e5aec2": [5, 9], "04f25464": [5, 9], "5e2553e3": [5, 9], "060a8133": [5, 9], "f650ca6d": [5, 9], "fd236e6e": [5, 12],
    "3f415821": [5, 12], "8e61f37d": [5, 9], "025c3546": [5, 9], "f5fd05dd": [5, 11], "3e1c7eca": [5, 1], "b5bdec88": [5, 1],
    "b1f31e68": [5, 9], "e4317eed": [5, 9],
    # mains
    "60bd8dde": [4, 11], "5a1bc5b3": [4, 11],
    # mains
    "1a6bbacd": [4, 8],
    # starters
    "b4c2eab5": [1, 10],
    # starters
    "c64bc027": [1, 11],
    # starters
    "eb7d40cf": [1, 8], "64a49360": [1, 8], "51dc6d5b": [1, 11], "7e1bd029": [1, 9], "589026b9": [1, 9], "af94e0a5": [1, 5],
    "8ca2e137": [1, 6], "8fab7756": [1, 6], "b52a65d0": [1, 1], "ea50427b": [1, 0], "44d1146e": [1, 5], "4eac6387": [1, 3],
    "d96872f3": [1, 12], "4515fe4e": [1, 9], "6ed17470": [1, 9], "1ceb359e": [1, 8], "9f88114a": [1, 3], "0c2e8965": [1, 12],
    "0d3ae572": [1, 12], "e50a5a7f": [1, 10], "178e7d69": [1, 4], "d5ebd0b4": [1, 10], "b4e35b47": [1, 6],
    "5742e530": [1, 5], "29ac4006": [1, 6], "5a399798": [1, 8], "49647318": [1, 11], "1c93a501": [1, 11], "2cc1f626": [1, 9],
    "949e5686": [1, 9], "77457473": [1, 5], "c7ddc206": [1, 10], "a4d89cf4": [1, 0], "bb05eef7": [1, 10], "f835d1b1": [1, 5],
    "d4381ad5": [1, 6], "5029cc7e": [1, 6], "d112ace0": [1, 7], "a87e5645": [1, 9],
}
D = json.load(open("index.json", encoding="utf-8")); R = {r[0]: r for r in D["r"]}
T = json.load(open("tools/recipes/tags.json"))
n = 0
for k, v in {**FROM_291, **READ, **READ_2}.items():
    v = v if len(v) == 3 else v + [R[k][12][2]]
    n += R[k][12] != v
    T[k] = R[k][12] = v
b = R["feec17da"]
b[10], b[11] = [[1672, 120.0], [1166, 20.0], [276, 10.0], [1468, 14.5], [136, 104.2], [1296, 41.7], [320, 16.7], [334, 16.7], [1123, 25.0], [1119, 6.2], [1404, 31.3], [1039, 32.3], [1178, 83.3], [193, 0.4]], 0
json.dump(T, open("tools/recipes/tags.json", "w"), separators=(",", ":"), sort_keys=True)
json.dump(D, open("index.json", "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print(n, "cards retagged")
