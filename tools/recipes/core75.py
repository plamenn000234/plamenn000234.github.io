"""25.12.2026: minced meat, sausages, poultry and livers that still said a core of 66-74 °C now say 75 °C (STANDARD.md,
method rule 3). Listed by hand after reading each step; roasts that rise to 75 °C at rest and held sous-vide are not here."""
import os, re, sys
sys.path.insert(0, os.path.dirname(__file__))
import cardfix as cf, cardreview as cr
IDS = """76f6007d aebcf4df 284217f6 3858cdde 85fdb7a5 5a179486 7a563bbd e5534749 3820e92e e61e14ad e8c5c8bc 1a521092 2e906801
c688ba9c 03b3cbfa 468bc693 24688cd4 67e7d24c c4b9b8c5 aae8f3e9 6fe53ff9 12c14907 b83eba67 4e8b033c 51114133 7a59fb7d a3a60183
0f64e50a bda221e8 fd3da76b a7bd3a96 bd148e4a 0bb6d82d fbcdcbf0 1c4ea894 6cb6e8e6 e6a4aabd 9511752f c7de74d0 fb179915 beca2fa8
51d5a2a3 9313db72 a360f747 775145b6 a64d4065 910366ee 1aa7affc 01ae1531 dc5c58d6 34b9278b a37c82b6 f9bec450 dde3a25e 59a76157
8295f324 e963be07 eca4bb48 6eeffeaa 39874c7e 003139eb 679fb316 2ecf629b ff98880b e033319f""".split()
EN = re.compile(r"(\bcores?(?: temperature)?(?: above| of| to| at)?) (?:≥ ?)?(6[6-9]|7[0-4]) °C(?! (?:water|for|\+|held))")
E_S = re.compile(r"(?:≥ ?)?\b(6[6-9]|7[0-4]) °C")
n = 0
for k in IDS:
    f, c = cf.CARDS[k]; hit = 0
    for ci, comp in enumerate(c["c"]):
        for i, s in enumerate(comp[3]):
            t = EN.sub(lambda m: (m.group(1).replace(" above", "") + " ≥ 75 °C"), s)
            if t == s: continue
            comp[3][i] = t; hit += 1
            if k in cr.ES_OF:
                g, e = cr.ES_OF[k]; es = e["c"][ci][1]; u, m = E_S.subn("≥ 75 °C", es[i])
                es[i] = u; cr.ES_DIRTY.add(g)
                print(k, m, es[i] if m != 1 else "")
    if not hit: print("nothing in", k)
    cf.DIRTY.add(f); n += hit
print(n, "steps")
if "--dry" not in sys.argv:
    cf.save()
    for f in cr.ES_DIRTY: cr.jsonio.save(f, cr.ES[f])
