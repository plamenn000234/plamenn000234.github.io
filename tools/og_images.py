"""Link preview pictures (Open Graph, 1200 x 630) for the tech card pages of toquebook.app.

Called by build_site.py. Every tech card gets /og/<id>.jpg: graphite ground under a warm "heat lamp",
the card number, the dish name, portion / kcal / portions in the scale face, the collection's dish picture
and the Toquebook mark. A link sent in WhatsApp, Telegram or Facebook then shows a small poster.

Needs Pillow (requirements.txt). Without it the site still builds and pages use the store graphic.
Fonts in tools/fonts: Inter (SIL OFL 1.1) and JetBrains Mono (Apache 2.0), cut to Latin.
"""
import os

W, H = 1200, 630
BG, INK, MUTED, ACC, PLATE = (16, 19, 23), (244, 245, 247), (154, 162, 172), (255, 122, 51), (238, 240, 242)

try:
    from PIL import Image, ImageDraw, ImageFilter, ImageFont
except ImportError:  # the build goes on without pictures
    Image = None


def available():
    return Image is not None


class Maker:
    def __init__(self, root):
        f = os.path.join(root, "tools/fonts")
        self.f_title = [ImageFont.truetype(os.path.join(f, "Inter-ExtraBold.otf"), s) for s in (66, 56, 48)]
        self.f_sub = ImageFont.truetype(os.path.join(f, "Inter-SemiBold.otf"), 26)
        self.f_brand = ImageFont.truetype(os.path.join(f, "Inter-ExtraBold.otf"), 30)
        self.f_num = ImageFont.truetype(os.path.join(f, "JetBrainsMono-Bold.ttf"), 46)
        self.f_small = ImageFont.truetype(os.path.join(f, "JetBrainsMono-Bold.ttf"), 20)
        self.root = root
        self.dish_dir = os.path.join(root, "img/dish")
        self.dish = {}
        # ground: graphite with an orange glow from the top right, like the heat lamps over the pass
        g = Image.new("L", (W, H), 0)
        ImageDraw.Draw(g).ellipse((560, -380, 1300, 330), fill=120)
        g = g.filter(ImageFilter.GaussianBlur(150))
        self.ground = Image.composite(Image.new("RGB", (W, H), ACC), Image.new("RGB", (W, H), BG), g)
        # a porcelain plate for the dish picture
        m = Image.new("L", (1200, 1200), 0); ImageDraw.Draw(m).ellipse((0, 0, 1199, 1199), fill=255)
        self.plate_mask = m.resize((360, 360), Image.LANCZOS)
        sh = Image.new("L", (W, H), 0); ImageDraw.Draw(sh).ellipse((792, 150, 1152, 510), fill=150)
        self.shadow = sh.filter(ImageFilter.GaussianBlur(28))

    def _dish(self, name):
        if name not in self.dish:
            p = os.path.join(self.dish_dir, name + ".webp")
            if not os.path.exists(p): p = os.path.join(self.dish_dir, "pot.webp")
            self.dish[name] = Image.open(p).convert("RGBA").resize((270, 270), Image.LANCZOS)
        return self.dish[name]

    def _wrap(self, d, text, font, width, lines):
        words, out, cur = text.split(), [], ""
        for w in words:
            t = (cur + " " + w).strip()
            if d.textlength(t, font=font) <= width: cur = t
            else:
                if cur: out.append(cur)
                cur = w
        if cur: out.append(cur)
        if len(out) > lines:
            out = out[:lines]
            while out[-1] and d.textlength(out[-1] + "…", font=font) > width: out[-1] = out[-1][:-1]
            out[-1] = out[-1].rstrip(" ,·-") + "…"
        return out

    def make(self, path, serial, title, sub, stats, dish):
        im = self.ground.copy()
        im = Image.composite(Image.new("RGB", (W, H), (6, 7, 9)), im, self.shadow)
        plate = Image.new("RGB", (360, 360), PLATE)
        im.paste(plate, (792, 135), self.plate_mask)
        dimg = self._dish(dish)
        im.paste(dimg, (792 + 45, 135 + 45), dimg)
        d = ImageDraw.Draw(im)
        x = 72
        d.text((x, 64), serial, font=self.f_small, fill=MUTED)
        lines = []
        for f in self.f_title:
            lines = self._wrap(d, title, f, 660, 3)
            if len(lines) <= 2 or f is self.f_title[-1]: break
        y = 108
        for ln in lines:
            d.text((x, y), ln, font=f, fill=INK); y += int(f.size * 1.12)
        if sub:
            s = self._wrap(d, sub, self.f_sub, 660, 1)[0]
            d.text((x, y + 8), s, font=self.f_sub, fill=MUTED); y += 44
        sx = x
        for v, lab in stats[:3]:
            d.text((sx, 430), v, font=self.f_num, fill=ACC)
            d.text((sx, 488), lab, font=self.f_small, fill=MUTED)
            sx += max(d.textlength(v, font=self.f_num), d.textlength(lab, font=self.f_small)) + 54
        d.ellipse((x, 556, x + 16, 572), fill=ACC)
        d.text((x + 26, 546), "Toquebook", font=self.f_brand, fill=INK)
        u = "toquebook.app"
        d.text((W - 72 - d.textlength(u, font=self.f_small), 552), u, font=self.f_small, fill=MUTED)
        os.makedirs(os.path.dirname(path), exist_ok=True)
        im.save(path, "JPEG", quality=76, optimize=True, progressive=True)

    def brand(self, path, kicker, lines, accent):
        """A brand poster (home page, calculators): the slogan on the left, Fuego on his burner on the right."""
        if not hasattr(self, "fuego"):
            self.fuego = Image.open(os.path.join(self.root, "tools/fuego/fuego-og.png")).convert("RGBA")
        im = self.ground.copy()
        f = self.fuego; im.paste(f, (W - 90 - f.width, (H - f.height) // 2 - 6), f)
        d = ImageDraw.Draw(im); x = 72
        d.text((x, 70), kicker, font=self.f_small, fill=MUTED)
        y = 118
        for i, ln in enumerate(lines + [accent]):
            d.text((x, y), ln, font=self.f_title[0], fill=ACC if i == len(lines) else INK); y += 76
        d.ellipse((x, 556, x + 16, 572), fill=ACC)
        d.text((x + 26, 546), "Toquebook", font=self.f_brand, fill=INK)
        u = "toquebook.app"
        d.text((W - 72 - d.textlength(u, font=self.f_small), 552), u, font=self.f_small, fill=MUTED)
        os.makedirs(os.path.dirname(path), exist_ok=True)
        im.save(path, "JPEG", quality=80, optimize=True, progressive=True)
