"""3x3 sheet -> nine cells, cut along the emptiest line near each third. usage: split9.py sheet.jpg out-dir key1 ... key9 (a sheet twice as high holds two versions: keys get _1 and _2)"""
import os, sys
import numpy as np
from PIL import Image


def gut(ink, at, r):   # the emptiest position close to a third, the one nearest to it when several are empty
    s = ink[at - r:at + r].astype(float); k = np.ones(9) / 9; s = np.convolve(s, k, "same")
    return at - r + int(np.argmin(s + np.abs(np.arange(-r, r)) * .002))


def split(path, out, keys):
    im = Image.open(path).convert("RGB"); W, H = im.size; n = H // W
    for v in range(n):
        s = im.crop((0, v * W, W, v * W + W)); m = np.asarray(s).min(2) < 200; r = W // 11
        ys = [0, gut(m.sum(1), W // 3, r), gut(m.sum(1), 2 * W // 3, r), W]
        for y in range(3):
            row = m[ys[y]:ys[y + 1]].sum(0); xs = [0, gut(row, W // 3, r), gut(row, 2 * W // 3, r), W]
            for x in range(3):
                c = s.crop((xs[x], ys[y], xs[x + 1], ys[y + 1])); q = Image.new("RGB", (c.width + 24, c.height + 24), "white"); q.paste(c, (12, 12))
                q.save(os.path.join(out, keys[y * 3 + x] + (f"_{v + 1}" if n > 1 else "") + ".png"))


if __name__ == "__main__":
    os.makedirs(sys.argv[2], exist_ok=True); split(sys.argv[1], sys.argv[2], sys.argv[3:12])
