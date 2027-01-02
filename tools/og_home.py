"""Link posters (Open Graph, 1200 x 630) for toquebook.app: the ready sets, the home recipes and the tech cards.

Called by site_sets.py and site_home.py through build_site.py. A link sent in WhatsApp, Telegram or Pinterest shows the
same "pass" as the app: a graphite wall, a steel rail and a white ticket with the dish or the three dishes of the set.
The drawings are cut out of tools/site-data/rich/<pic>-1x1.jpg, whose ground is the ticket's white.

Every tech card gets the same ticket with its number, portion, kcal and portions; build_app.sh renders those into app_dist/og.
Needs Pillow (requirements.txt). Fonts in tools/fonts: Archivo and IBM Plex Sans (SIL OFL 1.1), JetBrains Mono (Apache 2.0), cut to Latin.
"""
import os

try:
    from PIL import Image, ImageChops, ImageDraw, ImageFont
except ImportError:  # the build goes on without pictures, pages use the store graphic
    Image = None

W, H = 1200, 630
PAPER = (250, 251, 252)  # the same white as in rich_images.py
WALL, INK, MUTED, ACC = (28, 31, 36), (22, 24, 28), (92, 99, 108), (255, 122, 51)
RAIL, X0, X1, Y1 = 96, 64, W - 64, 588


class Poster:
    def __init__(self, root):
        f = lambda n, s: ImageFont.truetype(os.path.join(root, "tools/fonts", n), s)
        self.title = [f("Archivo-Cond-ExtraBold.ttf", s) for s in (100, 88, 76, 66)]; self.long = [f("Archivo-Cond-ExtraBold.ttf", s) for s in (66, 56, 48)]
        self.brand, self.sub, self.name = f("Archivo-Cond-ExtraBold.ttf", 44), f("IBMPlexSans-SemiBold.ttf", 31), f("IBMPlexSans-SemiBold.ttf", 25)
        self.num, self.small = f("JetBrainsMono-Bold.ttf", 44), f("JetBrainsMono-Bold.ttf", 21)
        self.fits, self.pics, self.dir = {}, {}, os.path.join(root, "tools/site-data/rich")
        im = Image.new("RGB", (W, H), WALL); d = ImageDraw.Draw(im)
        d.rectangle((X0, RAIL, X1, Y1), fill=PAPER)
        for x in range(X0, X1, 16): d.ellipse((x, Y1 - 7, x + 15, Y1 + 8), fill=WALL)  # the torn edge
        for y in range(14):  # the rail
            k = y / 13; d.line((0, RAIL - 6 + y, W, RAIL - 6 + y), fill=tuple(round(a + (b - a) * k) for a, b in zip((220, 224, 228), (139, 148, 157))))
        d.line((0, RAIL + 8, W, RAIL + 8), fill=(106, 114, 123))
        d.ellipse((X0, 38, X0 + 14, 52), fill=ACC); d.text((X0 + 26, 58), "Toquebook", font=self.brand, fill=(244, 245, 247), anchor="ls")
        d.text((X1, 58), "toquebook.app", font=self.name, fill=(154, 162, 172), anchor="rs")
        self.ground = im

    def pic(self, name, w, h):
        """The drawing, trimmed to its pixels, in a box of w x h."""
        if name not in self.pics:
            own = next((f for d_ in ("card-art", "home-art") if os.path.exists(f := os.path.join(self.dir, "..", d_, name + ".webp"))), None)  # the master is transparent
            if own: a = Image.open(own).convert("RGBA"); p = Image.new("RGB", a.size, PAPER); p.paste(a, (0, 0), a)
            else: p = Image.open(os.path.join(self.dir, name + "-1x1.jpg")).convert("RGB")
            box = ImageChops.difference(p, Image.new("RGB", p.size, PAPER)).convert("L").point(lambda v: 255 if v > 12 else 0).getbbox()
            self.pics[name] = p.crop(box)
        p = self.pics[name]; k = min(w / p.width, h / p.height)
        return p.resize((round(p.width * k), round(p.height * k)), Image.LANCZOS)

    def wrap(self, d, text, font, width):
        out = [""]
        for w in text.split():
            t = (out[-1] + " " + w).strip()
            if d.textlength(t, font=font) <= width or not out[-1]: out[-1] = t
            else: out.append(w)
        return out

    def fit(self, d, text, width, lines, fonts):
        for f in fonts:
            ls = self.wrap(d, text, f, width)
            if len(ls) <= lines and max(d.textlength(x, font=f) for x in ls) <= width: break
        return f, ls[:lines]

    def save(self, im, path, quality=80):
        os.makedirs(os.path.dirname(path), exist_ok=True)
        im.save(path, "JPEG", quality=quality, optimize=True, progressive=True)

    def dish(self, path, name, lines, art):
        im = self.ground.copy(); d = ImageDraw.Draw(im); x = X0 + 48
        p = self.pic(art, 390, 360); im.paste(p, (X1 - 48 - 195 - p.width // 2, (RAIL + Y1) // 2 - p.height // 2))
        sub = [y for t in lines for y in self.wrap(d, t.rstrip("."), self.sub, 560)][:4]
        f, ls = self.fit(d, name, 560, 3, self.title)
        if len(ls) == 3 and f.size > 88: f, ls = self.fit(d, name, 560, 3, self.title[1:])  # three lines need air above and below
        lh = round(f.size * .98)
        y = (RAIL + 8 + Y1 - 8 - len(ls) * lh - 26 - len(sub) * 42) // 2
        for t in ls: d.text((x, y), t, font=f, fill=INK); y += lh
        y += 26
        for t in sub: d.text((x, y), t, font=self.sub, fill=MUTED); y += 42
        self.save(im, path)

    def card(self, path, serial, name, sub, stats, art):
        """A tech card: its number, the dish, what it is, and portions, weight and kcal in the figures of a scale."""
        im = self.ground.copy(); d = ImageDraw.Draw(im); x = X0 + 48
        p = self.fits.get(art) or self.fits.setdefault(art, self.pic(art, 410, 380))
        im.paste(p, (X1 - 40 - 205 - p.width // 2, (RAIL + Y1) // 2 - p.height // 2))
        d.text((x, RAIL + 42), serial, font=self.small, fill=MUTED, anchor="ls")
        for w in range(x, x + 560, 12): d.line((w, RAIL + 60, w + 6, RAIL + 60), fill=(185, 190, 196), width=2)
        f, ls = self.fit(d, name, 560, 2, self.title[1:3])
        if len(self.wrap(d, name, f, 560)) > 2 or max(d.textlength(t, font=f) for t in ls) > 560: f, ls = self.fit(d, name, 560, 3, self.long)
        lh = round(f.size * .98); y = RAIL + 74
        for t in ls: d.text((x, y), t, font=f, fill=INK); y += lh
        for t in self.wrap(d, sub, self.sub, 560)[:2 if len(ls) < 3 else 1] if sub else (): d.text((x, y + 14), t, font=self.sub, fill=MUTED); y += 38
        for v, lab in stats[:3]:
            d.text((x, Y1 - 70), v, font=self.num, fill=(178, 58, 10), anchor="ls"); d.text((x, Y1 - 37), lab, font=self.small, fill=MUTED, anchor="ls")
            x += max(d.textlength(v, font=self.num), d.textlength(lab, font=self.small)) + 48
        self.save(im, path, 62)  # one for each of 8,800 cards

    def week(self, path, name, line, dishes):
        im = self.ground.copy(); d = ImageDraw.Draw(im); x = X0 + 48
        f, ls = self.fit(d, name, X1 - X0 - 96, 1, self.title)
        d.text((x, RAIL + 34), ls[0], font=f, fill=INK)
        d.text((x, RAIL + 34 + round(f.size * 1.1)), line, font=self.sub, fill=MUTED)
        cw = (X1 - X0 - 96) / 3
        for i, (n, art) in enumerate(dishes):
            cx = round(x + cw * i); p = self.pic(art, 230, 152); im.paste(p, (cx, 452 - p.height))
            for j, t in enumerate(self.wrap(d, n, self.name, cw - 26)[:3]): d.text((cx, 468 + j * 31), t, font=self.name, fill=INK)
        self.save(im, path)
