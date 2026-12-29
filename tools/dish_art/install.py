"""Puts ready drawings into the app: python3 tools/dish_art/install.py DIR (DIR holds <dish key>.webp).
Copies them to img/dish and names them in tools/sets/*.txt; run tools/build_sets.py after it."""
import glob, os, re, sys
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../..")
NAME = {"chickpea": "chickpeacurry", "tagine": "chickentagine"}  # img/dish already has a drawing with the name of the dish
ready = {os.path.basename(f)[:-5]: f for f in glob.glob(os.path.join(sys.argv[1], "*.webp"))}
done = set()
for p in sorted(glob.glob(os.path.join(ROOT, "tools/sets/*.txt"))):
    out, side = [], False
    for s in open(p, encoding="utf-8"):
        if s.startswith("%% "): side = s.startswith("%% @side")
        m = re.match(r"=== (\S+) \| (\S+) \| (\S+) \| ", s)
        if m and not side and m[1] in ready:
            art = NAME.get(m[1], m[1]); Image.open(ready[m[1]]).save(os.path.join(ROOT, "img/dish", art + ".webp"), quality=82, method=6)  # looks the same as 90, a fifth smaller
            s = f"=== {m[1]} | {m[2]} | {art} | " + s[m.end():]; done.add(m[1])
        out.append(s)
    open(p, "w", encoding="utf-8").write("".join(out))
print(len(done), "drawings;", "no such dish:", sorted(set(ready) - done))
