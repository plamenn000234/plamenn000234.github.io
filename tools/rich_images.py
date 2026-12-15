"""Text-free dish pictures for Google's recipe results (Recipe JSON-LD "image").

Google shows a recipe's picture in the results and in the recipe carousel, cropped to 1:1, 4:3 or 16:9.
The link poster (/og/<id>.jpg) carries the card number, name and numbers as text, so in a square crop
Google showed half a word. Here every collection's dish drawing gets three clean pictures, 1200 px wide:

    /img/rich/<pic>-1x1.jpg   1200 x 1200
    /img/rich/<pic>-4x3.jpg   1200 x 900
    /img/rich/<pic>-16x9.jpg  1200 x 675

The drawings are the collection pictures of the site (tools/site-data/eng/dish/<pic>.webp is the 192 px copy).
Masters with an alpha channel, at least 384 px (the engraved set is drawn as SVG and rendered at
1000 px), go in one folder as <pic>.png:

    python3 tools/rich_images.py /path/to/masters

107 pictures x 3 = 321 files. Run again only when a collection picture changes.
"""
import os
import sys

from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "tools/site-data/rich")  # the site build copies it to /img/rich/
PAPER = (241, 237, 229)  # the site's paper tone
WARM = (255, 196, 150)    # a faint heat-lamp glow from the top right, as on the link posters
SIZES = {"1x1": (1200, 1200), "4x3": (1200, 900), "16x9": (1200, 675)}


def ground(w, h):
    g = Image.new("L", (w, h), 0)
    ImageDraw.Draw(g).ellipse((int(w * .45), int(-h * .55), int(w * 1.25), int(h * .55)), fill=90)
    g = g.filter(ImageFilter.GaussianBlur(min(w, h) // 5))
    return Image.composite(Image.new("RGB", (w, h), WARM), Image.new("RGB", (w, h), PAPER), g)


def place(art, w, h):
    """The drawing, trimmed to its pixels, as large as fits in 78% of the height and 70% of the width."""
    art = art.crop(art.getbbox())
    box_w, box_h = int(w * .70), int(h * .78)
    k = min(box_w / art.width, box_h / art.height)
    # a 384 px master is not blown up past 1.9x (it goes soft); the SVG renders are 1000 px and never need it
    k = min(k, 1.9 * 384 / max(art.size)) if max(art.size) <= 400 else k
    art = art.resize((max(1, round(art.width * k)), max(1, round(art.height * k))), Image.LANCZOS)
    im = ground(w, h).convert("RGBA")
    im.alpha_composite(art, ((w - art.width) // 2, (h - art.height) // 2))
    return im.convert("RGB")


def main(src):
    os.makedirs(OUT, exist_ok=True)
    names = sorted(f[:-4] for f in os.listdir(src) if f.endswith(".png"))
    want = sorted(f[:-5] for f in os.listdir(os.path.join(ROOT, "tools/site-data/eng/dish")) if f.endswith(".webp"))
    missing = [n for n in want if n not in names]
    if missing: sys.exit("no master for: " + ", ".join(missing))
    for n in want:
        art = Image.open(os.path.join(src, n + ".png")).convert("RGBA")
        for k, (w, h) in SIZES.items():
            place(art, w, h).save(os.path.join(OUT, f"{n}-{k}.jpg"), quality=84, progressive=True)
    print(f"{len(want) * 3} pictures in tools/site-data/rich/")


if __name__ == "__main__":
    if len(sys.argv) != 2: sys.exit(__doc__)
    main(sys.argv[1])
