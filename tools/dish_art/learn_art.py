"""Puts the redrawn pictures of the lesson diagrams into app/public/learn: python3 tools/dish_art/learn_art.py SHEETS.jpg
SHEETS = the sheets f e d c b a under one another (Google Flow, made from ref-*.jpg with the prompts t.json, tools/dish_art/night).
Numbers and cut lines are drawn over these pictures (app/src/core/learnArt.ts), so each one keeps the place and the shape it had: it is cut by the box of the old picture and saved at 1.45 times the size of its viewBox."""
import os, sys, numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as nd
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, "../../app/public/learn")
CELLS = {"a": (2, ["beef", "pig", "lamb", "chicken"]), "b": (2, ["roundfish", "flatfish", "bread", "spheres"]), "c": (2, ["combi", "chiller", "fryer", "vacuum"]), "d": (2, ["gn", "knife-stone", "siphon"]),
         "e": (3, ["cut-brunoise", "cut-small-dice", "cut-medium-dice", "cut-large-dice", "cut-julienne", "cut-batonnet", "cut-paysanne", "cut-chiffonade"]), "f": (1, ["fridge"])}
SIZE = {"beef": (377, 255), "bread": (266, 160), "chicken": (289, 206), "chiller": (223, 270), "combi": (248, 252), "cut-batonnet": (260, 161), "cut-brunoise": (227, 135), "cut-chiffonade": (265, 148), "cut-julienne": (262, 153), "cut-large-dice": (233, 174), "cut-medium-dice": (237, 143),
        "cut-paysanne": (259, 138), "cut-small-dice": (216, 125), "flatfish": (338, 245), "fridge": (400, 670), "fryer": (251, 254), "gn": (279, 230), "knife-stone": (249, 224), "lamb": (302, 252), "pig": (374, 212), "roundfish": (368, 195), "siphon": (124, 272), "spheres": (254, 148), "vacuum": (229, 278)}
W = 2048


def main(src, out):
    big = Image.open(src).convert("RGB"); assert big.size == (W, 6 * W), big.size
    for v, s in enumerate("fedcba"):
        sheet = big.crop((0, v * W, W, v * W + W)); n, names = CELLS[s]; S = W // n
        for i, k in enumerate(names):
            w, h = SIZE[k]; z = min(S * .84 / w, S * .84 / h); bw, bh = round(w * z), round(h * z); x, y = i % n * S + (S - bw) // 2, i // n * S + (S - bh) // 2
            im = sheet.crop((x, y, x + bw, y + bh)); a = np.asarray(im).astype(np.float32)
            if k != "fridge":
                # white that reaches the edge of the box is paper; what is left is the object, its shadow on the ground is small loose strokes
                paper = a.min(2) > 236; lab, _ = nd.label(np.pad(paper, 1, constant_values=True)); paper = (lab == lab[0, 0])[1:-1, 1:-1]
                obj = ~paper; lab, m = nd.label(nd.binary_closing(obj, iterations=3)); size = nd.sum(obj, lab, range(1, m + 1)); keep = np.isin(lab, 1 + np.flatnonzero(size > (200 if k.startswith("cut") else .02 * size.max()))) & obj
                al = Image.fromarray((nd.binary_erosion(keep, iterations=1, border_value=1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.1)); im.putalpha(al)
            r = 1.45 if k != "fridge" else 1; im = im.resize((round(w * r), round(h * r)), Image.LANCZOS); im.save(os.path.join(out, k + ".webp"), quality=52, alpha_quality=60, method=6)


if __name__ == "__main__": main(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else OUT)
