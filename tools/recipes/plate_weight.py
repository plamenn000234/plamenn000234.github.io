"""Portion weight = the whole plate when the card holds the whole plate.
Cards whose serve line starts with the main item at the portion weight ("To serve: 160 g beef ... 110 g vegetables,
165 g rice") while the card also makes the sides: the portion weight becomes the plate, nutrition per 100 g follows."""
import re, sys, os
sys.path.insert(0, os.path.dirname(__file__))
import cardfix as cf

HEAD = re.compile(r"^To serve: (\d+(?:\.\d+)?) g (?!per\b|plate\b|portion\b|per portion|\()([^,;:]*)")
G = re.compile(r"(?<![\d.×x])(\d+(?:\.\d+)?) g\b(?! per)")
# checked by hand: the card itself makes every side named in the serve line
OK = set("""f1c8a4ee acb562f8 15027a58 983d9d9d 554966bb 7d3d38ac 6345818b 27aa392c 83fe90ff f0074644 c9a0ecf6 0e2ca0cf
5b0eb88b d47f23cb 9054d9a8 15a41ef1 e7cf2907 c1deede4 cc527952 ed9d5991 54e851fd 6bb60c16 c1dd050d 4b103dea b56a3e52""".split())
n = 0; out = []
for rid, (f, c) in cf.CARDS.items():
    a = cf.IDX.get(rid)
    if not a or a[6] != "g" or not a[5] or rid not in OK:
        continue
    pg = a[5]; N = a[4] or 1
    comps = c["c"]
    loc = [(ci, si) for ci, cm in enumerate(comps) for si, s in enumerate(cm[3]) if s.startswith("To serve:")]
    if not loc:
        continue
    ci, si = loc[-1]; s = comps[ci][3][si]
    m = HEAD.match(s)
    if not m or abs(float(m.group(1)) - pg) > 0.5:
        continue
    gs = [float(x) for x in G.findall(s[m.end():])]
    if not gs or " or " in s[m.end():m.end() + 40]:
        continue
    plate = pg + sum(gs)
    ys = sum(r[1] for cm in comps for r in cm[2] if isinstance(r[0], str) and cf.YIELD.match(r[0]) and isinstance(r[1], (int, float))) / N
    if not ys or not (0.8 * plate <= ys <= 1.35 * plate) or plate < 1.25 * pg:
        continue
    new = int(round(plate))
    comps[ci][3][si] = f"To serve: {new} g per portion: " + s[len("To serve: "):]
    c["yl"] = re.sub(r"(Portion: )\d+(?:\.\d+)? g", lambda k: f"{k.group(1)}{new} g", c.get("yl", ""))
    a[5] = new
    nu = c.get("nu")
    if nu and nu.get("p") and None not in nu["p"]:
        p = nu["p"]; nu["h"] = [round(x * 100 / new, 1) for x in p[:3]] + [round(p[3] * 100 / new)]
    cf.DIRTY.add(f); n += 1; out.append((rid, pg, new))
print(n, "cards")
for o in out[:15]: print(o)
if "--dry" not in sys.argv:
    cf.save()
