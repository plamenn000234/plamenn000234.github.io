"""The drawings of single home dishes on the site. Master: tools/site-data/home-art/<art>.webp (640 px, transparent),
small one: img/dish/<art>.webp. The build makes the big picture (/img/big/, 520 px) and the three pictures for Google's
recipe results (/img/rich/, see rich_images.py) from the master, so the repository keeps one file per dish."""
import json, os, re, shutil, sys
from concurrent.futures import ThreadPoolExecutor

DIR = "tools/site-data/home-art"
name = lambda f: f[:-5]


def check(root):
    """Stops the build when a home dish has no big drawing. Needs no Pillow: the check of a pull request has none."""
    have = {name(f) for f in os.listdir(os.path.join(root, DIR))} | {f[:-8] for f in os.listdir(os.path.join(root, "tools/site-data/rich")) if f.endswith("-1x1.jpg")}
    r = json.load(open(os.path.join(root, "app/src/core/sets.json"), encoding="utf-8"))
    miss = sorted({d["art"] for part in (r["r"], r["sd"]) for d in part.values()} - have)
    if miss: sys.exit("no big drawing (tools/site-data/home-art) for: " + ", ".join(miss))


CARDS = "tools/site-data/card-art"  # the masters of everything else: kinds of dish, k- collections, h- holidays, l- lessons, side- side dishes


def build(root, out):
    """Small, big and recipe-result pictures. Lessons and sides are shown small, unless a card or a collection takes one for its own (card-art.json)."""
    check(root); src = {name(f): os.path.join(root, d, f) for d in (CARDS, DIR) if os.path.isdir(os.path.join(root, d)) for f in sorted(os.listdir(os.path.join(root, d)))}
    names = sorted(src); own = set(re.findall(r'"((?:l|side)-[\w-]+)"', open(os.path.join(root, "tools/site-data/card-art.json"), encoding="utf-8").read()))
    for n in names: shutil.copy(os.path.join(root, "img/dish", n + ".webp"), os.path.join(out, "img/dish", n + ".webp"))
    try: from PIL import Image
    except ImportError: return names
    from rich_images import SIZES, place
    def make(n):
        im = Image.open(src[n]).convert("RGBA"); k = 520 / im.width
        im.resize((520, round(im.height * k)), Image.LANCZOS).save(os.path.join(out, "img/big", n + ".webp"), "WEBP", quality=72, method=4)
        if n[:2] in ("k-", "h-") or os.environ.get("NO_OG") and CARDS in src[n]: return
        for s, (w, h) in SIZES.items(): place(im, w, h).save(os.path.join(out, "img/rich", f"{n}-{s}.jpg"), quality=78)
    with ThreadPoolExecutor(os.cpu_count()) as pool: list(pool.map(make, [n for n in names if n in own or n[:2] != "l-" and n[:5] != "side-"]))
    return names
