"""Puts ready drawings of the recipe cards, collections, holidays, lessons and sides into the app: python3 tools/dish_art/install_cards.py FILE... (640 px, from cut.py cell.png out.webp 640 620).
The name of a file is the name of the drawing ("p-" in front is dropped). Master for the site: tools/site-data/card-art, 192 px copy: img/dish, large one for the page of the card: img/dish-l."""
import os, sys
from multiprocessing import Pool
from PIL import Image
from install import large
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../..")
NAME = {"meatballs": "meatballpan"}  # img/dish already has a home dish with this name


def put(src):
    art = os.path.basename(src)[:-5].removeprefix("p-"); art = NAME.get(art, art)
    im = Image.open(src).convert("RGBA"); im.save(os.path.join(ROOT, "tools/site-data/card-art", art + ".webp"), quality=70, method=4)
    large(im, art, .58); im = im.crop(im.getbbox()); k = min(170 / im.width, .87 * 170 / im.height); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    c = Image.new("RGBA", (192, 192), (0, 0, 0, 0)); c.paste(im, ((192 - im.width) // 2, (192 - im.height) // 2)); c.save(os.path.join(ROOT, "img/dish", art + ".webp"), quality=80, method=6)
    return art


if __name__ == "__main__":
    os.makedirs(os.path.join(ROOT, "tools/site-data/card-art"), exist_ok=True)
    with Pool() as pool: print(len(pool.map(put, sys.argv[1:])), "drawings")
