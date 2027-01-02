"""Puts ready drawings into the app: python3 tools/dish_art/install.py DIR (DIR holds <dish key>.webp, 640 px, from cut.py cell.png out.webp 640 620).
Keeps the master for the site in tools/site-data/home-art, puts a 192 px copy in img/dish and a large one in img/dish-l (cut to the edge of the drawing: it stands on the rail of the dish page), and names it in tools/sets/*.txt; run tools/build_sets.py after it."""
import glob, os, re, sys
from multiprocessing import Pool
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../..")
NAME = {"chickpea": "chickpeacurry", "tagine": "chickentagine"}  # img/dish already has a drawing with the name of the dish
ready = {os.path.basename(f)[:-5]: f for f in glob.glob(os.path.join(sys.argv[1], "*.webp"))}
done = set()


def large(im, art, k2=1):
    """The picture of the dish page: no empty margin, 520 px at most (the drawings of cards, lessons and holidays stand smaller: 300 px), AVIF: 40 % lighter than WebP, and all of them ride in the Android app; a phone too old for it gets the small one (BigDish.svelte). `--large` makes all of them again from the masters."""
    im = im.crop(im.getchannel("A").point(lambda a: 255 * (a > 24)).getbbox()); k = min(520 / im.width, 440 / im.height, 1) * k2
    im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS).save(os.path.join(ROOT, "img/dish-l", art + ".avif"), quality=45, speed=3)


def again(f): large(Image.open(f).convert("RGBA"), os.path.basename(f)[:-5], .58 if "card-art" in f else 1)


def put(src, art):
    im = Image.open(src).convert("RGBA"); im.save(os.path.join(ROOT, "tools/site-data/home-art", art + ".webp"), quality=70, method=4); large(im, art)
    im = im.crop(im.getbbox()); k = min(170 / im.width, .87 * 170 / im.height); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    c = Image.new("RGBA", (192, 192), (0, 0, 0, 0)); c.paste(im, ((192 - im.width) // 2, (192 - im.height) // 2)); c.save(os.path.join(ROOT, "img/dish", art + ".webp"), quality=82, method=6)


if __name__ == "__main__":
    if sys.argv[1] == "--large":
        os.makedirs(os.path.join(ROOT, "img/dish-l"), exist_ok=True)
        with Pool() as pool: print(len(pool.map(again, sorted(glob.glob(os.path.join(ROOT, "tools/site-data/home-art/*.webp")) + glob.glob(os.path.join(ROOT, "tools/site-data/card-art/*.webp"))))), "large drawings")
        sys.exit()
    jobs = []
    for p in sorted(glob.glob(os.path.join(ROOT, "tools/sets/*.txt"))):
        out, side = [], False
        for s in open(p, encoding="utf-8"):
            if s.startswith("%% "): side = s.startswith("%% @side")
            m = re.match(r"=== (\S+) \| (\S+) \| (\S+) \| ", s)
            if m and not side and m[1] in ready:
                art = NAME.get(m[1], m[1]); jobs.append((ready[m[1]], art))
                s = f"=== {m[1]} | {m[2]} | {art} | " + s[m.end():]; done.add(m[1])
            out.append(s)
        open(p, "w", encoding="utf-8").write("".join(out))
    with Pool() as pool: pool.starmap(put, jobs)
    print(len(done), "drawings;", "no such dish:", sorted(set(ready) - done))
