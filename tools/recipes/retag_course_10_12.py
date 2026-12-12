#!/usr/bin/env python3
"""10.12.2026 library-wide course audit. Cards whose course tag contradicted both the dish and the subsection it sits in
(cakes and sweets tagged Mains, buffet mains tagged Sauces, flatbreads tagged Mains, gelato tagged Drinks, tortellini in brodo
tagged Desserts ...). 195 cards checked by hand from the list of course-vs-subsection mismatches; borderline cases (salads in
antipasti, dips in mezze, börek as mains) were left alone. Writes the course into tools/recipes/tags.json and re-runs
tag_recipes.py.
Usage: python3 tools/recipes/retag_course_10_12.py   (idempotent)
"""
import json, os, subprocess, sys
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
os.chdir(ROOT)
BRK, STA, SOU, MAI, SID, SAU, BAS, DES, BRE, DRI = 0, 1, 3, 4, 5, 6, 7, 8, 9, 10
COURSE = {
    "00d1c96f": DES, "1f3633df": DES, "d9e6d58d": DES, "1e76123c": DES, "ccd1653a": DES, "7a5eb3ea": DES, "ddf3a570": DES, "7d7be997": DES,
    "5824f4a9": DES, "ba32f1e0": DES, "6fd20b64": DES, "46566dbb": DES, "35781778": DES, "82845948": DES, "5f592a24": DES, "8528e068": DES,
    "45285b21": DES, "07dc8fc9": DES, "3b0b6e7e": DES, "707e6e17": DES, "7c451a2c": DES, "437bfb22": DES, "e5c297f2": DES, "656f0ff4": DES,
    "d7120be3": DES, "6935c5c4": DES, "6af3a07e": DES, "eef1f98e": DES, "2ade8e91": DES, "04330e6e": DES, "4ad05f21": DES, "9aa4faed": DES,
    "12bdd8d5": DES, "bc558d72": DES, "481c7fca": DES, "191ac1cf": DES, "5952bf55": DES, "689be17b": DES,
    "bd3feecf": DRI, "4bf87475": DRI, "3a0d8393": DRI, "d569fbd7": DRI, "7fdcc41e": DRI, "f3683e27": DRI, "d2089b4e": DRI, "c265656a": DRI,
    "8db6a383": BRE, "a014cf44": BRE, "f80cadd0": BRE, "5d9c8380": BRE, "f0dbda51": BRE, "6f58c509": BRE, "f4f3a827": BRE, "2464607e": BRE,
    "d02931d6": BRE, "a6d76521": BRE, "b2a42d21": BRE, "6cd43caa": BRE,
    "1ac9f5b1": SID, "e3f0a53b": SID, "88ab0280": SID, "dab7b817": SID, "e3136ce5": SID, "be9599e0": SID, "785a075e": SID, "74fbac13": SID,
    "4ece7676": SID, "3520c987": SID, "8360001e": SID, "2355e225": SID, "7152d182": SID, "328f811a": SID, "b20901e7": SID,
    "40ea5c5b": SAU, "3697b621": SAU, "5e4e31d9": SAU, "be467e82": SAU, "db578e1f": SAU, "466311ba": SAU, "a1058d66": SAU, "c25b5cbe": SAU,
    "b0b73036": SAU, "5ae62f4a": SAU, "7143e748": SAU, "3b1d13f9": SAU, "2a63c752": SAU,
    "c9f1447a": BAS, "d53de0cf": BAS, "dea2f517": BAS,
    "a35b8fb2": BRK, "319fd615": BRK, "54f5c52a": BRK, "a3820d09": BRK,
    "c72f5dec": STA, "2df73ef6": STA, "e547f8ec": STA, "42fe66ac": STA, "c2e48d16": STA, "46167829": STA, "491f2cad": STA, "d6a84ba6": STA,
    "197e29f2": STA, "3981f611": STA, "96b77efd": STA, "a09f1ff4": STA, "b2e8c682": STA, "2736f78b": STA, "e9ad5856": STA, "6d9b360e": STA,
    "a116b6c5": STA, "c9ed2fcb": STA, "c9e8e933": STA, "2a748033": STA, "f7421ef7": STA, "0e064596": STA, "802e7481": STA, "ae45cc7c": STA,
    "ce99ce4b": STA, "b39178c5": STA, "8364ec7d": STA, "400f60b9": STA,
    "075967b5": SOU,
    "01624052": MAI, "c9aec0fa": MAI, "3bdb30d0": MAI, "df0debec": MAI, "b79cafa9": MAI, "12a5ae90": MAI, "29270c58": MAI, "165c1774": MAI,
    "4db13a80": MAI, "6ce21240": MAI, "12fa4592": MAI, "c96652f4": MAI, "7e9fa909": MAI, "f15a290b": MAI, "4df164b1": MAI, "0ffa8a04": MAI,
    "a58b5264": MAI, "7040b18d": MAI, "a34704c1": MAI, "f0a5f9e2": MAI, "fde1bdc9": MAI, "4610ab20": MAI, "5ef576ff": MAI, "14c9472f": MAI,
    "addb7358": MAI, "65d82afe": MAI, "ad692b1c": MAI, "fd4984be": MAI, "83c51551": MAI, "6a708bf2": MAI, "231baf6c": MAI, "1073c7ab": MAI,
    "f9a484bd": MAI, "59417f9f": MAI, "7f308a8f": MAI, "be102719": MAI, "07edf745": MAI, "df9fe518": MAI, "414cdbe1": MAI, "dc30ee17": MAI,
    "bc39b0a1": MAI, "c3b487c7": MAI, "0b0e1f87": MAI, "18e3606f": MAI, "5b0f1bab": MAI, "271f4a4a": MAI, "54a1bf6d": MAI, "cf087f6d": MAI,
    "8de6faad": MAI, "313232c4": MAI, "19c26ebd": MAI, "13648c76": MAI, "ad6b3821": MAI, "6ea50a25": MAI, "1d4abdd0": MAI, "5c83ddce": MAI,
    "c4bf7b53": MAI, "14b6ff06": MAI, "ae39aa90": MAI, "452f26c2": MAI, "c38615ec": MAI, "90071b1b": MAI, "470bada6": MAI, "971931c3": MAI,
    "9a408e29": MAI, "cdca29b0": MAI, "afce46de": MAI, "24978291": MAI, "dc7d58c7": MAI, "23f26f84": MAI, "a3c21531": MAI, "8c9c6cab": MAI,
    "a9ddbda0": MAI,
}
D = json.load(open("index.json", encoding="utf-8"))
R = {r[0]: r for r in D["r"]}
T = json.load(open("tools/recipes/tags.json"))
miss = [k for k in COURSE if k not in R]
if miss: sys.exit("unknown ids: " + ", ".join(miss))
for k, c in COURSE.items():
    cur = list(T.get(k) or R[k][12] or [None, None, None]) + [None] * 3
    cur = cur[:3]
    cur[0] = c
    if cur[1] is None and R[k][12]: cur[1] = R[k][12][1]
    if cur[2] is None and R[k][12]: cur[2] = R[k][12][2]
    T[k] = cur
json.dump(T, open("tools/recipes/tags.json", "w"), separators=(",", ":"), sort_keys=True)
subprocess.run([sys.executable, "tools/tag_recipes.py"], check=True, stdout=subprocess.DEVNULL)
D = json.load(open("index.json", encoding="utf-8"))
ok = sum(1 for r in D["r"] if r[0] in COURSE and r[12][0] == COURSE[r[0]])
print(f"retagged {ok}/{len(COURSE)}")
