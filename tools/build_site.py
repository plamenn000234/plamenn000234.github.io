#!/usr/bin/env python3
"""Builds the public website for toquebook.app into site/ (not committed).

Pages: home, every tech card (/r/<slug>-<id>/), collections (/c/<slug>/), all collections (/recipes/),
chef services (/services/), sitemap.xml, robots.txt, 404.html. Data comes from index.json + r/*.json,
the same files the app uses, so a new recipe in the app is a new page here on the next build.

Cloudflare Pages: build command `python3 tools/build_site.py`, output directory `site`.
The app itself lives at APP (app.toquebook.app); the site only links to it.
"""
import datetime, hashlib, html, json, os, re, shutil, subprocess, sys, time, unicodedata
from collections import Counter
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from concurrent.futures import ThreadPoolExecutor
import site_extra as X
import site_kit as SK
import site_global as G
import site_find
import site_growth as GR
import site_press as PR
import site_polish as P
import site_look as LK
import site_sets as SE
import site_pass as PS
import site_words as KW
import site_saved as SV
import home_art
import og_home
import og_pages

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.environ.get("SITE_OUT") or os.path.join(ROOT, "site")
# Tech card link posters (1200x630, one per card) are served by the app project (app.toquebook.app/og/<id>.jpg):
# they are ~6,900 files and Cloudflare Pages allows 20,000 per project. tools/build_app.sh renders them with
# CARD_OG_DIR=app_dist/og; the site build only links to them.
CARD_OG_DIR = os.environ.get("CARD_OG_DIR")
OG_HOST = "https://app.toquebook.app"
BASE = "https://toquebook.app"
APP = "https://app.toquebook.app/"
APP3 = APP + "v3/"  # the app itself (the root only redirects here)
PUBLISHED = "2026-11-30"  # tech cards went public with the site
# 21.12 item 6 (site cleanup): the cards name the chef who writes them, not the brand (the About page tells his story)
AUTHOR_LD = {"@type": "Person", "name": "Plamen", "jobTitle": "Chef", "url": "https://toquebook.app/about/",
             "description": "Working chef, 10 years in professional kitchens, banquets of up to 350 guests"}
BY = {"en": ("By", "chef: 10 years in professional kitchens, banquets of up to 350 guests", "Updated",
             ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]),
      "es": ("Por", "chef: 10 años en cocinas profesionales, banquetes de hasta 350 comensales", "Actualizada el",
             ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"])}
PLAY = "https://play.google.com/store/apps/details?id=app.chefsheet"
PLAY_LIVE = True  # public on Google Play since the production launch
# 15.12: tech cards with the most Google impressions (tools/site-data/popular.json): linked first from their sibling cards
# and listed on /recipes/, so Google crawls the pages it already likes more often
POP = {i: n for n, i in enumerate(json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "site-data/popular.json")))["ids"])}
# 22.12: "Chef's note" for the most-shown cards (cleanup item 7): the main mistake, the check point, what changes at 100+ portions
_NP = os.path.join(os.path.dirname(os.path.abspath(__file__)), "site-data/chef-notes.json")
NOTES = json.load(open(_NP)) if os.path.exists(_NP) else {}
# 22.12: cards Google never showed before the 12.12 drop (see the note in the file); kept for people, out of the index
_ND = os.path.join(os.path.dirname(os.path.abspath(__file__)), "site-data/noindex-no-demand.json")
NO_DEMAND = set(json.load(open(_ND))["ids"]) if os.path.exists(_ND) else set()
# 15.12: Play buttons on the site carry a referrer, so Play Console shows how many installs come from toquebook.app
# (User acquisition -> by UTM source). medium = which kind of page: card, home, page.
play_ref = lambda medium, campaign="site": PLAY + "&referrer=utm_source%3Dtoquebook.app%26utm_medium%3D" + medium + "%26utm_campaign%3D" + campaign
CONTACT = "mailto:chef@toquebook.app"
STICKERS = "https://t.me/addstickers/toquebook_fuego_live"  # Telegram video sticker pack with Fuego (animated)
# Toquebook on social networks (all @toquebook); the footer shows them on every page
SOCIAL = [("Instagram", "https://www.instagram.com/toquebook/", '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/>'),
          ("TikTok", "https://www.tiktok.com/@toquebook", '<path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5"/><path d="M14 3c.5 2.8 2.3 4.4 5 4.6"/>'),
          ("YouTube", "https://www.youtube.com/@toquebook", '<rect x="2.5" y="5.5" width="19" height="13" rx="4"/><path d="M10 9.2v5.6l4.8-2.8z" fill="currentColor" stroke="none"/>')]
SOCIAL_HTML = "".join(f'<a href="{u}" rel="noopener" aria-label="Toquebook on {n}"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{p}</svg>{n}</a>' for n, u, p in SOCIAL)
FOOT_H = {"en": "Recipes in grams for home cooks and professional kitchens. Written by a working chef.",
          "es": "Recetas en gramos para casa y para cocinas profesionales. Escritas por un chef en activo.",
          "de": "Rezepturen in Gramm für zu Hause und für Profiküchen. Von einem aktiven Küchenchef."}
PROMO_YT = "B-JfadaXVGo"  # the 30-second promo (also the Google Play listing video)
ALG = {1: "Gluten", 2: "Crustaceans", 3: "Eggs", 4: "Fish", 5: "Peanuts", 6: "Soy", 7: "Milk", 8: "Nuts", 9: "Celery", 10: "Mustard", 11: "Sesame", 12: "Sulphites", 13: "Lupin", 14: "Molluscs"}
COURSES = ["Breakfast", "Starters & canapés", "Salads", "Soups", "Mains", "Sides", "Sauces & dressings", "Bases & stocks", "Desserts", "Bread & bakery", "Drinks"]
CUISINES = ["Balkan", "Mediterranean", "French", "Central & Northern Europe", "Eastern Europe & Caucasus", "Middle East & Africa", "Indian", "East & Southeast Asia", "Latin America & Caribbean", "North American"]
SKIP_FOLDERS = {"My recipes"}

e = lambda s: html.escape(str(s), quote=True)
sec_en = lambda g: re.sub(r"\s*\(.*\)\s*$", "", g or "") or (g or "")  # "Mains (Plats & Hauptgerichte)" -> "Mains"
sec_nat = lambda g: (re.search(r"\((.*)\)\s*$", g or "") or [None, ""])[1]

# a generic first part ("Canapé · Brie & Cranberry Filo Parcel", "Menu I · 2 Cold · Venison Tartare · …") would make
# 150 list rows, titles and addresses read "Canapé" / "Menu I": the dish leads, the kind becomes the line below (as in the app)
KIND = re.compile(r"^(Canapé|Moulded Bonbon|Lunch Box)$")
MENU = re.compile(r"^(Menu I{1,3}|Plant-Based Menu)$")
def split_name(n):
    p = n.split(" · ")
    if len(p) > 1 and KIND.match(p[0]): return p[1], " · ".join([p[0]] + p[2:])
    if len(p) > 2 and MENU.match(p[0]) and re.match(r"^\d+ ", p[1]): return p[2], " · ".join(p[:2] + p[3:])
    return p[0], " · ".join(p[1:])
def short(n): return split_name(n)[0]
def two_lines(n):
    """Card name for a plain list: the dish, and what is in it on a line of its own."""
    a, b = split_name(n)
    return html.escape(a) + (f"<small>{html.escape(b.replace(' · ', ', '))}</small>" if b else "")

LASTMOD = {}  # sitemap <lastmod>: page address -> YYYY-MM-DD (cards and collections from git, other pages from page_dates())
CARD_DATE = {}  # card id -> date of the last commit that changed its r/*.json (left empty in a shallow clone)
# 21.12 site cleanup (December core update): pages kept out of Google's index. They stay on the site for people and the app,
# get <meta name="robots" content="noindex,follow"> and are left out of the sitemaps.
NOINDEX = set()
SHOWN = set()  # every drawing a page names, checked at the end: a phone with a sharp screen asks for the big one
RICH = set()  # the pictures for search results that a page names; the others are not uploaded (20,000 files is the limit of the host)
# parts of a whole: the courses of a tasting menu, one bonbon of a box, one lunch box of a range. Nobody searches for them alone.
PART = re.compile(r"^((Menu I{1,3}|Plant-Based Menu) · \d|Moulded Bonbon · |Lunch Box · )")


def noindex_cards(rows, details):
    """Card ids to keep out of the index: parts of a menu or a range (PART), and second copies of one dish (the same short
    name and at least 60 % of the same ingredients: "Greek Salad · Buffet batch" beside "Greek Salad · Staff canteen").
    Of each set of copies the one Google already shows (popular.json) stays, else the one with the longest method.
    A card in popular.json is never left out."""
    out = {a[0] for a in rows if PART.match(a[1])}
    ing = lambda rid: {re.sub(r"[^a-z]", "", x[0].lower()) for c in details.get(rid, {}).get("c", []) for x in c[2] if not re.match(r"(?i)^(cooked |total )?yield", x[0])}
    words = lambda rid: sum(len(z.split()) for c in details.get(rid, {}).get("c", []) for z in c[3])
    by = {}
    for a in rows:
        if a[0] not in out: by.setdefault(re.sub(r"[^a-z0-9]+", " ", short(a[1]).lower()).strip(), []).append(a[0])
    for ks in by.values():
        if len(ks) < 2: continue
        S = {k: ing(k) for k in ks}
        ks = sorted(ks, key=lambda k: (POP.get(k, 9999), -words(k)))
        kept = []
        for k in ks:
            if any(S[k] and S[j] and len(S[k] & S[j]) / len(S[k] | S[j]) >= 0.6 for j in kept): out.add(k)
            else: kept.append(k)
    return {k for k in out if k not in POP}
# Cloudflare Pages headers: versioned files (?v=hash) are cached for a year, every page gets HSTS and may not be framed.
# The full Content-Security-Policy runs in report-only mode first (from 14.12): it blocks nothing, violations go to
# Sentry (project toquebook-site). Enforce it once a week passes with no real reports, as the app did.
HEADERS = """/*
  Strict-Transport-Security: max-age=31536000; includeSubDomains
  Content-Security-Policy: frame-ancestors 'self'
  Content-Security-Policy-Report-Only: default-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' https://js-de.sentry-cdn.com https://browser.sentry-cdn.com https://eu-assets.i.posthog.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self' data:; connect-src 'self' https://api.toquebook.app https://app.toquebook.app https://*.ingest.de.sentry.io https://eu.i.posthog.com https://eu-assets.i.posthog.com; frame-src https://www.youtube-nocookie.com https://www.youtube.com; worker-src 'self' blob:; media-src 'self' data: blob:; object-src 'none'; base-uri 'self'; form-action 'self' https:; report-uri https://o4512571812937728.ingest.de.sentry.io/api/4512571847737424/security/?sentry_key=91e8fbf9a2a910416230d9baa171c25c
  X-Frame-Options: SAMEORIGIN
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()
/52-weeks/*.ics
  Content-Type: text/calendar; charset=utf-8
  Cache-Control: public, max-age=3600
/es/52-semanas/*.ics
  Content-Type: text/calendar; charset=utf-8
  Cache-Control: public, max-age=3600
/fuego/*
  Cache-Control: public, max-age=86400
/fuego/rive.js
  Cache-Control: public, max-age=31536000, immutable
/fuego/rive.wasm
  Cache-Control: public, max-age=31536000, immutable
/fuego/fuego.riv
  Cache-Control: public, max-age=31536000, immutable
/fuego/f.js
  Cache-Control: public, max-age=31536000, immutable
/fuego/ui.js
  Cache-Control: public, max-age=31536000, immutable
/fuego/site.riv
  Cache-Control: public, max-age=31536000, immutable
/s.css
  Cache-Control: public, max-age=31536000, immutable
/s.js
  Cache-Control: public, max-age=31536000, immutable
/h.js
  Cache-Control: public, max-age=31536000, immutable
/cook.js
  Cache-Control: public, max-age=31536000, immutable
/us.js
  Cache-Control: public, max-age=31536000, immutable
/home.js
  Cache-Control: public, max-age=31536000, immutable
/year.js
  Cache-Control: public, max-age=31536000, immutable
/list.js
  Cache-Control: public, max-age=31536000, immutable
/fonts/*
  Cache-Control: public, max-age=2592000
/img/*
  Cache-Control: public, max-age=86400
/og-site/*
  Cache-Control: public, max-age=604800
/img/toquebook-tech-card-sample.pdf
  Content-Disposition: attachment; filename="toquebook-tech-card-sample.pdf"
"""


def card_dates():
    """Last-commit date of each r/*.json, for the sitemap. Skipped when git or its history is missing."""
    try:
        git = lambda *a: subprocess.run(["git", *a], cwd=ROOT, capture_output=True, text=True).stdout.strip()
        # in a shallow clone the oldest fetched commits look as if they changed every file: their dates are not used
        sh = git("rev-parse", "--git-path", "shallow")
        edge = set(open(os.path.join(ROOT, sh)).read().split()) if git("rev-parse", "--is-shallow-repository") == "true" and os.path.exists(os.path.join(ROOT, sh)) else set()
        for f in sorted(os.listdir(os.path.join(ROOT, "r"))):
            if not f.endswith(".json"): continue
            h, _, d = git("log", "-1", "--format=%H %cs", "--", "r/" + f).partition(" ")
            if h and h not in edge and re.match(r"\d{4}-\d\d-\d\d$", d):
                for rid in json.load(open(os.path.join(ROOT, "r", f), encoding="utf-8")): CARD_DATE[rid] = d
    except Exception: CARD_DATE.clear()


def page_dates(urls):
    """Sitemap dates of the pages that have no JSON file of their own (home, tools, guides, weeks).

    Each deploy publishes /page-dates.json: address -> [hash of the text in <main>, date]. The next deploy reads the live copy:
    same text keeps its date, new text gets today's. Only the deploy sets SITE_DATES=1; elsewhere, or when the live copy can't be
    read, these pages go without a date, because Google stops trusting dates that move without a change."""
    if os.environ.get("SITE_DATES") != "1": return
    import urllib.error, urllib.request
    old = None
    for wait in (0, 3, 10):
        time.sleep(wait)
        try:
            req = urllib.request.Request(BASE + "/page-dates.json", headers={"User-Agent": "site-build"})
            old = json.load(urllib.request.urlopen(req, timeout=15)); break
        except urllib.error.HTTPError as e:
            if e.code == 404: old = {}; break  # the first deploy with this file
        except (OSError, ValueError): pass
    if old is None:
        print("page-dates: the live copy can't be read, pages go without dates"); return
    today = datetime.date.today().isoformat(); new = {}
    for u in urls:
        m = re.search(r"<main.*?</main>", open(os.path.join(OUT, u.strip("/"), "index.html"), encoding="utf-8").read(), re.S)
        if not m: continue
        text = re.sub(r"<(script|style)\b.*?</\1>|<[^>]+>", " ", m[0], flags=re.S)
        h = hashlib.sha1(" ".join(text.split()).encode()).hexdigest()[:12]
        was = old.get(u)
        new[u] = was if was and was[0] == h else [h, today]
        LASTMOD.setdefault(u, new[u][1])
    json.dump(new, open(os.path.join(OUT, "page-dates.json"), "w"), separators=(",", ":"))
    print(f"page-dates: {len(new)} pages, {sum(v[1] == today for v in new.values())} dated today")


IMGV = {}  # /img/dish/x.webp -> content hash
IMG_RE = re.compile(r'(/img/(?:dish|tool|big)/[\w-]+\.webp)(["\s)])')
V = {}  # content hashes of s.css, s.js and fuego/f.js: ?v= in the links, so a phone never mixes a new page with an old cached file


TRANSLIT = str.maketrans({"œ": "oe", "Œ": "Oe", "æ": "ae", "Æ": "Ae", "ø": "o", "Ø": "O", "ß": "ss", "đ": "d", "Đ": "D", "ł": "l", "Ł": "L", "þ": "th", "ð": "d", "ı": "i"})


def old_slug(s):  # before 04.12.2026 letters like œ, æ, ß were dropped (/r/buf-bourguignon/): kept for the 301s
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")[:70] or "recipe"


def slug(s):
    s = unicodedata.normalize("NFKD", s.translate(TRANSLIT)).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")[:70] or "recipe"


def comp_name(n):  # "BEEF, SEARED → 690 g" -> "Beef, seared → 690 g"
    head, sep, tail = n.partition("→")
    return (head.capitalize() if head == head.upper() else head) + sep + tail


SEEN = {}
SEEN_T = set()


def nv(v, i, lang="en"):  # nutrition cell: grams with one decimal, kcal whole
    try: v = float(v)
    except (TypeError, ValueError): return e(v)
    return f"{round(v)}" if i == 3 else f"{round(v, 1):g}".replace(".", "," if lang == "es" else ".")


def portions_word(n, lang):
    """The unit beside a portion count; the portions field on the page keeps the same rule."""
    one = int(n) <= 1
    return ("ración" if one else "raciones") if lang == "es" else ("portion" if one else "portions")


def egg_per(name):
    """Grams per egg without shell for whole eggs, yolks and whites (as in the app); 0 for egg bought by weight."""
    n = name.lower()
    if re.search(r"pasteuri|liquid|carton|powder|dried|quail|duck|noodle|pasta|tagliatelle|pappardelle|wash|glaze", n): return 0
    if re.match(r"egg yolks?\b", n): return 18
    if re.match(r"egg whites?\b", n): return 32
    if re.match(r"(whole )?eggs?\b(?! (yolk|white))", n): return 50
    return 0


def egg_txt(g, per, lang="en"):
    k = g / per if per else 0
    if k < 0.75: return ""
    v = round(k * 2) / 2 if k < 10 else round(k)
    u = ("pc" if v <= 1 else "pcs") if lang == "en" else ("ud." if v <= 1 else "uds.")
    v = f"{v:g}" if lang == "en" else f"{v:g}".replace(".", ",")
    return f" (≈ {v} {u})"


def fmt_g(g):
    if not g or g <= 0: return "–"
    if g >= 1000: return f"{round(g / 10) / 100:,g} kg"
    if g >= 500: return f"{round(g / 5) * 5} g"
    if g >= 10: return f"{round(g)} g"
    return f"{round(g * 10) / 10:g} g"


ENG = "tools/site-data/eng"  # the site's engraved icons (the app gets the same set with its next release)
# which engraving stands for each calculator and each "What it does" card
TOOL_ICON = X.TOOL_ICON
FEAT_ICON = ["tool/ratios", "tool/convert", "tool/shelf", "dish/chef", "dish/pan", "dish/celebrate"]


def es_n(n): return f"{n:,}".replace(",", ".")  # 1.794, as in Spanish and German


def folder_icons():
    src = open(os.path.join(ROOT, "app/src/core/constants.ts"), encoding="utf-8").read()
    m = re.search(r"export const FST[^=]*=\{(.*?)\};", src, re.S)
    a = re.search(r"export const DISHA[^=]*=\{(.*?)\};", src, re.S)
    alias = dict(re.findall(r'(\w+):"(\w+)"', a.group(1))) if a else {}
    have = {f[:-5] for f in os.listdir(os.path.join(ROOT, ENG, "dish")) if f.endswith(".webp")}
    def pic(v):  # same aliases as the app (snow -> fondue ...); never a missing file
        v = alias.get(v, v)
        return v if v in have else "pot"
    out = {k: pic(v) for k, v in re.findall(r'"([^"]+)":\[\d+,"([a-z]+)"\]', m.group(1))} if m else {}
    # own engraving per collection (tools/site-data/eng/collections.json); used once its picture exists
    own = os.path.join(ROOT, ENG, "collections.json")
    if os.path.exists(own):
        for k, v in json.load(open(own, encoding="utf-8")).items():
            if v in have:
                out[k] = v
    return out


CSS = """
/* IBM Plex Sans, as in the app (13.12): one variable file per script, weight 100-700, width 75-100% (headings at 75% = Plex Sans Condensed) */
@font-face{font-family:Plex;src:url(/fonts/ibm-plex-sans-latin-wdth.woff2) format("woff2");font-weight:100 700;font-stretch:75% 100%;font-display:swap;unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}
@font-face{font-family:Plex;src:url(/fonts/ibm-plex-sans-latin-ext-wdth.woff2) format("woff2");font-weight:100 700;font-stretch:75% 100%;font-display:swap;unicode-range:U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF}
@font-face{font-family:Plex;src:url(/fonts/ibm-plex-sans-cyrillic-wdth.woff2) format("woff2");font-weight:100 700;font-stretch:75% 100%;font-display:swap;unicode-range:U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116}
/* Plex has no Vietnamese letters (pho, banh mi): Inter fills in only those */
@font-face{font-family:Inter;src:url(/fonts/inter-latin-ext-wght-normal.woff2) format("woff2");font-weight:100 900;font-display:swap;unicode-range:U+1EA0-1EF1}
@font-face{font-family:"Toque Num";src:url(/fonts/jetbrains-mono-700.woff2) format("woff2");font-weight:500 800;font-display:swap}
:root{--num:"Toque Num",ui-monospace,Menlo,Consolas,monospace;--bg:#F3F4F6;--surface:#fff;--ink:#14171B;--ink2:#353B43;--muted:#5B636D;--line:#D9DDE2;--acc:#B23A0A;--accs:#FFF1EA;--r:16px}
@media (prefers-color-scheme:dark){:root{--bg:#0D0F12;--surface:#16191E;--ink:#EDEFF2;--ink2:#C8CDD4;--muted:#8A929C;--line:#2B3037;--acc:#FF7A33;--accs:#2A1A12}}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 Plex,Inter,system-ui,-apple-system,Segoe UI,Roboto,sans-serif}
a{color:var(--acc);text-decoration:none}a:hover{text-decoration:underline}main :is(p:not(.crumb):not(.pills),td) a:not([class]){text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:3px}
.w{max-width:1040px;margin:0 auto;padding:0 16px}
header.top{background:var(--surface);border-bottom:1px solid var(--line)}
header.top .w{display:flex;align-items:center;gap:16px;min-height:60px}
.logo{display:flex;align-items:center;gap:8px;font-weight:800;font-size:20px;color:var(--ink)}.logo i{width:11px;height:11px;border-radius:50%;background:var(--acc);display:inline-block}
nav.m{margin-left:auto;display:flex;gap:18px;font-weight:600;font-size:15px}nav.m a{color:var(--ink2)}
h1{font-size:clamp(28px,5vw,44px);line-height:1.12;margin:28px 0 10px;letter-spacing:-.02em}
h2{font-size:22px;margin:32px 0 12px}h3{font-size:17px;margin:20px 0 8px}
.lead{font-size:18px;color:var(--ink2);max-width:680px}
.card{background:var(--surface);border:1px solid var(--line);border-radius:var(--r);padding:20px}
.btn{display:inline-flex;align-items:center;gap:8px;min-height:46px;padding:0 20px;border-radius:999px;font-weight:700;border:1px solid var(--line);color:var(--ink);background:var(--surface)}
.btn.p{background:var(--acc);border-color:var(--acc);color:#fff}.btn:hover{text-decoration:none;filter:brightness(1.05)}
.acts{display:flex;flex-wrap:wrap;gap:10px;margin:18px 0}
.note{color:var(--muted);font-size:14px}
.grid{display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(230px,1fr))}

.shots{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(200px,240px);gap:14px;overflow-x:auto;padding:4px 0 12px}.shots img{width:100%;border-radius:20px;border:1px solid var(--line)}
.coll{display:flex;align-items:center;gap:12px;color:var(--ink)}.coll img{width:44px;height:44px}.coll small{display:block;color:var(--muted)}
.jump{display:flex;gap:8px;overflow-x:auto;padding:4px 0 12px;margin:8px 0 4px;scrollbar-width:none}.jump a{flex:none;border:1px solid var(--line);border-radius:999px;padding:7px 12px;color:var(--ink);background:var(--surface);font-size:14px;white-space:nowrap}.jump small{color:var(--muted);margin-left:5px}
.cf{width:100%;box-sizing:border-box;font:inherit;padding:11px 14px;border:1px solid var(--line);border-radius:12px;background:var(--surface);color:var(--ink);margin-top:16px}.grp{scroll-margin-top:72px}.grp h2{font-size:20px}
ul.list{list-style:none;padding:0;margin:0;display:grid;gap:8px}ul.list a{display:block;background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:12px 14px;color:var(--ink)}ul.list small{color:var(--muted);display:block}
.crumb{font-size:14px;color:var(--muted);margin-top:18px}.crumb a{color:var(--muted)}
.meta{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0 4px}.chip{background:var(--surface);border:1px solid var(--line);border-radius:999px;padding:4px 12px;font-size:14px}.chip.a{background:var(--accs);border-color:transparent;color:var(--acc);font-weight:600}
.two{display:grid;gap:16px;grid-template-columns:1fr}@media(min-width:860px){.two{grid-template-columns:1.1fr .9fr}}
table.ing{width:100%;border-collapse:collapse}table.ing td{padding:7px 0;border-bottom:1px solid var(--line);vertical-align:top}table.ing td:last-child{text-align:right;font-family:var(--num);font-weight:700;letter-spacing:-.02em;white-space:nowrap;padding-left:12px}table.ing tr.y td{color:var(--muted);font-weight:400}
ol.steps{padding-left:22px;margin:0}ol.steps li{margin:0 0 10px}
.scale{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:12px 0}.scale input{width:90px;min-height:42px;font:700 18px var(--num);padding:0 10px;border-radius:10px;border:1px solid var(--line);background:var(--surface);color:var(--ink)}
table.nut{border-collapse:collapse;width:100%;font-size:15px}table.nut th,table.nut td{text-align:right;padding:6px 4px;border-bottom:1px solid var(--line)}table.nut th:first-child,table.nut td:first-child{text-align:left}.wide{overflow-x:auto}table.hub td{white-space:nowrap}table.hub td:first-child{white-space:normal;min-width:170px;line-height:1.35;padding:10px 12px 10px 0}table.hub small{display:none;color:var(--muted);font-size:13.5px;margin-top:2px}@media(max-width:600px){table.hub small{display:block}table.hub th:last-child,table.hub td:last-child{display:none}}.pills a,.pills b{display:inline-block;padding:9px 12px;margin:4px 4px 4px 0;border-radius:4px}.pills a{background:var(--surface);box-shadow:inset 0 0 0 1px var(--line);color:inherit}.pills b{box-shadow:inset 0 0 0 1.5px currentColor}
.cta{background:var(--ink);color:var(--bg);border-radius:var(--r);padding:22px;margin:28px 0;position:relative}.cta.fz{padding-right:88px}@media(min-width:700px){.cta.fz{padding-right:120px}}.cta h2{margin:0 0 6px}.cta p{margin:0;color:inherit;opacity:.8}.cta .btn{border-color:transparent}
.lng{display:flex;gap:6px;margin-left:6px}.lng a{color:var(--muted);font-size:13px}.lng a[aria-current]{color:var(--ink)}
.how>ol{list-style:none;margin:0;counter-reset:h;padding:0;display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(220px,1fr))}.how li{counter-increment:h;background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:14px 16px}.how li::before{content:counter(h);font:700 13px ui-monospace,monospace;color:var(--accent,#B23A0A);display:block;margin-bottom:6px}.how b{display:block;margin-bottom:4px}.how span{color:var(--muted)}
.sam{margin-top:20px}.std{padding-left:20px}.std li{margin:6px 0}.faq details{border-bottom:1px solid var(--line);padding:12px 0}.faq summary{font-weight:700;cursor:pointer}.faq p{margin:8px 0 0;color:var(--muted)}

footer{margin:56px 0 0;padding:36px 0 40px;border-top:1px solid var(--line);background:var(--surface);color:var(--muted);font-size:14px}footer a{color:var(--ink2)}.fg{display:grid;gap:28px 24px;grid-template-columns:1.4fr 1fr 1fr 1fr}.fg h4,.fg h2.ft{margin:4px 0 10px;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:var(--muted)}.fg div>a{display:block;padding:5px 0}.soc{display:flex;flex-wrap:wrap;gap:8px}.soc a{display:inline-flex;align-items:center;gap:6px;min-height:40px;padding:0 12px;border:1px solid var(--line);border-radius:999px;font-weight:600;font-size:13.5px}.soc a:hover{border-color:var(--acc);color:var(--acc);text-decoration:none}.fl{display:flex;gap:6px;margin:22px 0 4px}.fl a{border:1px solid var(--line);border-radius:8px;padding:4px 10px;font-weight:600}.fl a[aria-current]{border-color:var(--ink2);color:var(--ink)}@media(max-width:820px){.fg{grid-template-columns:1fr 1fr}}
nav.m a{white-space:nowrap}

.hero{background:#101317;color:#F4F5F7;border-radius:22px;margin:20px 0 8px;padding:28px 22px 30px;position:relative;overflow:hidden;display:grid;gap:26px;grid-template-columns:1fr}
.hero::before{content:"";position:absolute;top:-30%;left:35%;right:-10%;height:85%;background:radial-gradient(closest-side,rgba(255,122,51,.32),transparent);pointer-events:none}
.hero>*{position:relative;min-width:0}
@media(min-width:860px){.hero{grid-template-columns:1.05fr .95fr;padding:44px 44px 46px;align-items:center}}
.hero h1{margin:0;font-size:clamp(38px,6.4vw,62px);line-height:1.02;letter-spacing:-.045em}
.hero h1 .kick{display:block;font:600 13px/1.4 var(--num);letter-spacing:.06em;text-transform:uppercase;color:#9AA2AC;margin-bottom:14px}
.hero h1 em{font-style:normal;color:#FF7A33}
.hero .lead{color:#B9C0C8;margin-top:16px}
.hero .btn{background:transparent;color:#F4F5F7;border-color:#2B3037}.hero .btn.p{background:#FF7A33;border-color:#FF7A33;color:#1A0C04}

.tkt{background:#FFFFFF;color:#1A1A1A;border-radius:6px;padding:18px 18px 22px;position:relative;box-shadow:0 22px 44px rgba(0,0,0,.45);transform:rotate(1deg)}
.tkt::after{content:"";position:absolute;left:0;right:0;bottom:-7px;height:7px;background:radial-gradient(circle at 6px -1px,transparent 6px,#FFFFFF 6.5px) 0 0/12px 7px repeat-x}
.tkt .sr{font:600 11px var(--num);color:#777;display:flex;justify-content:space-between;gap:8px;border-bottom:1px dashed #ccc;padding-bottom:8px}
.tkt h2{margin:12px 0;font-size:24px;color:#1A1A1A}.tkt h2 a{color:inherit}
.tkt label{display:flex;align-items:center;gap:12px;background:#14171B;color:#fff;border-radius:12px;padding:10px 12px;font-weight:600;font-size:14px}
.tkt input[type=range]{flex:1;min-width:0;accent-color:#FF7A33}
.tkt output{font:700 24px var(--num);color:#FF7A33;min-width:3ch;text-align:right;letter-spacing:-.03em}
.tkt table{width:100%;border-collapse:collapse;margin-top:8px;font-size:15px}.tkt td{padding:7px 0;border-bottom:1px solid #eee}.tkt td:last-child{text-align:right;font:700 15px var(--num);white-space:nowrap;padding-left:12px}
.tkt .stamp{position:absolute;right:14px;top:44px;font:800 11px var(--num);color:#B23A0A;border:1.5px solid #B23A0A;border-radius:4px;padding:1px 6px;transform:rotate(-8deg)}
.tkt .note{color:#666;font-size:12.5px;margin:10px 0 0}
.fgo{position:relative;display:block;width:120px;height:120px;flex:none}
.fgo img,.fgo canvas{position:absolute;display:block;width:138%;height:138%;left:-20.1%;top:-18.1%;transition:opacity .4s}
.fgo canvas{opacity:0}.fgo.on canvas{opacity:1}.fgo.on img{opacity:0}
.tkt .fgo{position:absolute;right:64px;top:-112px;width:120px;height:120px}.hero .tkt{margin-top:96px}
@media(min-width:860px){.tkt .fgo{right:72px;top:-142px;width:150px;height:150px}.hero .tkt{margin-top:120px}}

.nf{display:grid;justify-items:center;text-align:center;padding:28px 0 12px}.nf .fgo{width:150px;height:150px;margin-bottom:6px}
@media(prefers-reduced-motion:no-preference){.tkt{animation:tkt .7s cubic-bezier(.16,1,.3,1) .15s both}}@keyframes tkt{from{transform:translateY(-18px) rotate(0);opacity:0}}
nav.m .sh{display:none}
.soon{display:inline-flex;align-items:center;min-height:44px;font-size:14px;color:var(--muted)}.hero .soon{color:#aeb5be}.cta .soon{color:#aeb5be}
@media(max-width:600px){ul.list{gap:0;border:1px solid var(--line);border-radius:12px;overflow:hidden;background:var(--surface)}ul.list a{border:0;border-radius:0;border-top:1px solid var(--line);padding:10px 14px}ul.list li:first-child a{border-top:0}ul.list small{font-size:13px}.grp h2{font-size:18px;margin:22px 0 8px}.lmore{display:block;width:100%;margin-top:8px;font:inherit;font-weight:600;padding:11px;border:1px solid var(--line);border-radius:12px;background:var(--surface);color:var(--accent,#E8590C)}.grp:not(.q) li.lx{display:none}.grp.q .lmore{display:none}.feat{gap:8px}.feat .card{padding:14px 16px}.feat h3{font-size:16px;margin:0 0 4px}.feat p{margin:0;font-size:14.5px;line-height:1.45}.cgrid{grid-template-columns:1fr 1fr;gap:8px}.cgrid .coll{padding:10px;gap:8px}.cgrid .coll img{width:30px;height:30px}.cgrid .coll b{font-size:14px;line-height:1.25}.cgrid .coll small{font-size:12.5px}}
.feat h3{margin-top:0}
.pv{display:grid;gap:12px 28px;align-items:center;margin:28px 0}.pv h2{margin:0 0 4px}@media(min-width:860px){.pv{grid-template-columns:1fr 2fr}}.yt{position:relative;display:block;width:100%;padding:0;border:0;border-radius:18px;overflow:hidden;background:#111;cursor:pointer;aspect-ratio:16/9}.yt img,.yt iframe{display:block;width:100%;height:100%;border:0;object-fit:cover}.ytp{position:absolute;right:18px;bottom:16px;width:56px;height:56px;border-radius:50%;background:var(--acc);box-shadow:0 8px 30px rgba(0,0,0,.35);transition:transform .15s}.ytp::after{content:"";position:absolute;left:22px;top:17px;border-style:solid;border-width:11px 0 11px 17px;border-color:transparent transparent transparent #fff}.yt:hover .ytp{transform:scale(1.08)}.ytl{position:absolute;right:84px;bottom:29px;padding:5px 10px;border-radius:999px;background:rgba(0,0,0,.6);color:#fff;font-size:13px;font-weight:600}.totop{position:fixed;right:16px;bottom:16px;width:44px;height:44px;border-radius:50%;border:1px solid var(--line);background:var(--surface);color:var(--ink);font-size:20px;box-shadow:0 4px 14px rgba(0,0,0,.12);opacity:0;pointer-events:none;transition:opacity .2s;z-index:20}.totop.on{opacity:1;pointer-events:auto}
@media(max-width:600px){header.top .w{gap:10px}.logo{font-size:18px}nav.m{gap:10px;font-size:13.5px}nav.m .sh{display:inline}.lng{margin-left:0}}
@media(max-width:400px){.lng a:not([aria-current]){display:none}header.top .w{gap:8px}.logo{font-size:17px}nav.m{gap:9px;font-size:13px}}
header.top .logo,nav.m a,.lng a{min-height:40px;display:inline-flex;align-items:center}.lng a{min-width:32px;justify-content:center}
.hcd{margin:18px 0}.hcd[hidden]{display:none}
.hcd a{display:grid;grid-template-columns:auto 1fr;align-items:center;gap:10px 16px;background:#101317;color:#F4F5F7;border-radius:18px;padding:14px 16px 16px;text-decoration:none;position:relative;overflow:hidden}
.hcd a::before{content:"";position:absolute;left:-10%;top:-60%;width:60%;height:160%;background:radial-gradient(closest-side,rgba(255,122,51,.22),transparent);pointer-events:none}
.hcd a>*{position:relative}
.hcd .fgo{width:70px;height:70px;margin:-4px 0 -6px -4px}
.hcd .hk{display:block;font:600 11px/1.4 var(--num);letter-spacing:.06em;text-transform:uppercase;color:#9AA2AC}.hcd .hn{display:block;font-size:22px;font-weight:800;letter-spacing:-.02em;line-height:1.15}.hcd .he{display:block;color:#B9C0C8;font-size:14px}.hcd .hl{display:block;color:#FF7A33;font-weight:600;font-size:14px;margin-top:4px}
.cdw{grid-column:1/-1;position:relative;width:100%;max-width:316px;aspect-ratio:316/138;justify-self:center}
.cdh{position:absolute;inset:8px;display:grid;grid-template-columns:repeat(3,1fr);gap:16px;transition:opacity .3s}.cdh span{display:grid;justify-items:center;align-content:start;gap:4px}
.cdh b{display:grid;place-items:center;width:100%;aspect-ratio:84/88;background:#262B32;border-radius:10px;font:700 clamp(26px,8vw,40px) var(--num);color:#FF7A33;letter-spacing:-.03em}.cdh small{font:600 10px var(--num);letter-spacing:.08em;color:#9AA2AC}
.cdr{position:absolute;inset:0;width:100%;height:100%;opacity:0;transition:opacity .3s}.hcd.on .cdr{opacity:1}.hcd.on .cdh{opacity:0}
@media(min-width:700px){.hcd a{grid-template-columns:auto 1fr auto;padding:14px 22px}.hcd .fgo{width:84px;height:84px}.cdw{grid-column:auto;width:280px}}
.bq{display:grid;grid-template-columns:minmax(0,1fr);gap:18px;background:var(--surface);border:1px solid var(--line);border-radius:var(--r);padding:16px;margin:28px 0}
@media(min-width:860px){.bq{grid-template-columns:minmax(0,1.15fr) minmax(0,.85fr);align-items:center;padding:20px}}
.bqw{position:relative;aspect-ratio:520/380}.bqw img,.bqr{position:absolute;inset:0;width:100%;height:100%;display:block}.bqr{opacity:0;transition:opacity .4s}.bq.on .bqr{opacity:1}
.bqs{display:flex;align-items:center;gap:12px;margin:10px 0 6px;min-width:0}.bqs .fgo{width:64px;height:64px}
.bq label{flex:1;display:flex;align-items:center;gap:12px;background:#14171B;color:#fff;border-radius:12px;padding:10px 12px;font-weight:600;font-size:14px;min-width:0}
.bq input[type=range]{flex:1;min-width:0;accent-color:#FF7A33}.bq output{font:700 24px var(--num);color:#FF7A33;min-width:3ch;text-align:right;letter-spacing:-.03em}
.bql{list-style:none;padding:0;margin:6px 0 0}.bql li{display:flex;justify-content:space-between;gap:12px;padding:8px 0;border-bottom:1px solid var(--line)}.bql b{font:700 16px var(--num);letter-spacing:-.02em;white-space:nowrap}
.how{position:relative}.how>.fgo{position:absolute;left:0;top:0;width:64px;height:64px;z-index:2;pointer-events:none;transform:translate(150px,-46px)}
.how li{transition:border-color .3s,box-shadow .3s}.how li.now{border-color:var(--acc);box-shadow:0 0 0 1px var(--acc)}
@media(prefers-reduced-motion:no-preference){.how>.fgo{transition:transform .7s cubic-bezier(.3,1.35,.5,1)}}
"""

CSS2 = r'''
/* re-check 09.12: */
#rr[hidden]{display:none}
.lmore{color:var(--acc)}@media (prefers-color-scheme:dark){.dg.vg{color:#9ED493}}
button.btn{font:inherit;font-weight:700;cursor:pointer}
.cgrid .coll b{overflow-wrap:break-word;hyphens:auto}
@media(max-width:600px){.cgrid .coll,.cgrid.big .coll{flex-direction:column;align-items:flex-start;gap:8px;padding:14px}.cgrid .coll img{width:52px;height:52px}.cgrid.big .coll img{width:64px;height:64px}.cgrid .coll b{font-size:15px;line-height:1.25}}
@media (prefers-color-scheme:dark){.btn.p{color:#1A0C04}.cta{background:#1B1F25;color:var(--ink);border:1px solid var(--line)}.cta .enq input,.cta .enq select,.cta .enq textarea{background:#111418}}
.cta .btn.p{background:#FF7A33;border-color:#FF7A33;color:#1A0C04}
.hp{position:absolute!important;left:-9999px;width:1px;height:1px;overflow:hidden}
.enqm{margin:14px 0 0;font-weight:600}.enqm.ok{font-size:18px;margin:16px 0 4px}.enq .note{margin:0;color:inherit;opacity:.7}

input[type=search]::-webkit-search-cancel-button{-webkit-appearance:none;appearance:none;width:18px;height:18px;border-radius:50%;cursor:pointer;background:var(--muted) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 10'%3E%3Cpath d='M2.5 2.5l5 5M7.5 2.5l-5 5' stroke='white' stroke-width='1.6' stroke-linecap='round'/%3E%3C/svg%3E") center/10px no-repeat}
.list li.none{padding:12px 14px;color:var(--muted)}
.hsk{display:inline-block;font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--acc);margin-right:8px;vertical-align:1px}
.stp{display:inline-flex;align-items:center;border:1px solid var(--line);border-radius:12px;background:var(--surface);overflow:hidden}.scale .stp input{border:0;border-radius:0;width:68px;text-align:center;background:transparent;-moz-appearance:textfield}.stp input::-webkit-inner-spin-button,.stp input::-webkit-outer-spin-button{-webkit-appearance:none;margin:0}
.pm{width:44px;height:44px;border:0;background:transparent;font:500 22px/1 Plex,Inter,system-ui,sans-serif;color:var(--ink);cursor:pointer}.pm:hover{background:var(--bg)}
#px.bad{color:#C62828;box-shadow:inset 0 -2px 0 #C62828}
.pre{display:inline-flex;gap:6px}.pre button{min-height:36px;padding:0 12px;border-radius:999px;border:1px solid var(--line);background:var(--surface);color:var(--ink);font:600 14px var(--num);cursor:pointer}.pre button.on{border-color:var(--acc);color:var(--acc);box-shadow:inset 0 0 0 1px var(--acc)}
@media(max-width:860px){.pre{display:none}}
.yl{margin:10px 0 0;color:var(--muted);font-size:14px}
@media(max-width:600px){}
details>summary{min-height:44px;display:flex;align-items:center;justify-content:space-between;gap:12px;list-style:none}details>summary::-webkit-details-marker{display:none}
details>summary::after{content:"";width:8px;height:8px;border-right:2px solid var(--muted);border-bottom:2px solid var(--muted);transform:rotate(45deg);margin:0 6px 4px 0;flex:none;transition:transform .2s}details[open]>summary::after{transform:rotate(-135deg);margin-bottom:-4px}
.rt td a{display:inline-block;padding:4px 0}
@media(max-width:600px){.fg div>a{padding:10px 0}.chip{padding:7px 12px}.soc a{min-height:44px}}
@media (prefers-color-scheme:dark){.paper{background:#1C1D1F;color:#ECEDEE;border-color:#34373B;--line:#34373B;--muted:#A0A5AC;--ink:#ECEDEE;box-shadow:none}.paper h2,.paper h3{color:#ECEDEE}}
@media(min-width:900px){}

@media(max-width:600px){.feat .card{display:grid;grid-template-columns:56px 1fr;gap:2px 14px;padding:16px}.feat .fi{width:56px;height:56px;margin:0;grid-row:span 2}.feat h3{margin:4px 0 0}.feat p{margin:0;font-size:15px}}
@media(min-width:860px){.pv{grid-template-columns:5fr 7fr;gap:12px 36px}.pv h2{font-size:28px;margin-bottom:8px}}
.pvl{list-style:none;padding:0;margin:14px 0 0;display:grid;gap:10px}.pvl li{position:relative;padding-left:22px;font-weight:600;color:var(--ink2)}.pvl li::before{content:"";position:absolute;left:0;top:.5em;width:10px;height:10px;border-radius:50%;background:var(--acc)}
'''

NEW_CSS = r"""
@media(min-width:700px){.cgrid.big{grid-template-columns:repeat(3,1fr)}}
@media(max-width:600px){.scale{flex-wrap:nowrap;gap:8px}.scale .btn.pr{display:none}.scale .btn.sh{min-height:40px;padding:0 14px}.scale input{width:76px}}
.cgrid .coll{min-width:0}.cgrid .coll b{overflow-wrap:anywhere}
@media(max-width:600px){.cgrid.big .coll{padding:12px 10px}.cgrid.big .coll img{width:52px;height:52px}.cgrid.big .coll b{font-size:15px}.hs{width:34px;height:34px;margin:0 -4px}nav.m{gap:8px}}
.tools{grid-template-columns:repeat(auto-fill,minmax(300px,1fr))}

.tf{margin:8px 0 4px}
.enq{display:grid;gap:10px 14px;grid-template-columns:1fr 1fr;margin-top:14px}.enq label{display:grid;gap:4px;font-size:13px;font-weight:600;opacity:.9}.enq .wide{grid-column:1/-1}.enq input,.enq select,.enq textarea{font:inherit;font-size:15px;padding:10px 12px;border-radius:10px;border:1px solid #3A4048;background:#1B1F25;color:#F4F5F7}@media(max-width:600px){.enq{grid-template-columns:1fr}}
.cta .enq .btn:not(.p){background:transparent;color:inherit;border-color:#3A4048}
.hs{display:inline-flex;align-items:center;justify-content:center;width:40px;height:40px;border:0;background:transparent;color:var(--ink2);cursor:pointer;border-radius:50%}.hs:hover{background:var(--bg)}

.denote{background:var(--accs);color:var(--ink);border-radius:12px;padding:10px 14px}

.ico{object-fit:contain}
@media (prefers-color-scheme:dark){.ico{background:#E8E9EA;border-radius:50%;padding:5px}}
.cgrid .coll{padding:12px 14px}.cgrid .coll img{width:56px;height:56px}.cgrid.big .coll{padding:18px}.cgrid.big .coll img{width:84px;height:84px}.cgrid.big .coll b{font-size:17px}
.cgh{margin-top:34px}.cgh small,.grp h2 small{font-weight:500;font-size:14px;color:var(--muted)}
body:has(.cgrid,.list.grid,.tools) .w{max-width:1224px}
.feat{grid-template-columns:repeat(auto-fill,minmax(280px,1fr))}.feat .fi{width:72px;height:72px;display:block;margin:-4px 0 6px -4px}
@media(min-width:900px){.feat{grid-template-columns:repeat(3,1fr)}}
.shw{position:relative}.shots{scroll-snap-type:x mandatory;scrollbar-width:none}.shots::-webkit-scrollbar{display:none}.shots img{scroll-snap-align:start}
.sha{position:absolute;top:calc(50% - 26px);width:44px;height:44px;border-radius:50%;border:1px solid var(--line);background:var(--surface);color:var(--ink);font-size:26px;line-height:1;box-shadow:0 6px 18px rgba(0,0,0,.18);cursor:pointer;display:none;font-family:inherit;padding:0 0 3px}.sha.l{left:-14px}.sha.r{right:-14px}.sha[disabled]{opacity:0;pointer-events:none}
@media(hover:hover) and (min-width:700px){.sha{display:block}}
.dg{font-style:normal;font-size:13px;font-weight:600;color:#37702F;background:#E6F1E2;border-radius:6px;padding:1px 6px;margin-left:4px}.dg.vg{color:#2F6B2A}
@media (prefers-color-scheme:dark){.dg{background:#1E2E1C;color:#9ED493}}
.rh{display:grid;grid-template-columns:1fr auto;gap:18px;align-items:start;background:var(--surface);border:1px solid var(--line);border-radius:var(--r);padding:20px 22px;margin:14px 0 8px}
.rh h1{margin:6px 0 8px}.rh .lead{margin:0 0 8px;font-size:17px}.ser{margin:0;font:600 12px var(--num);letter-spacing:.06em;color:var(--muted)}
.rhi{width:156px;height:156px}@media(max-width:600px){.rh{grid-template-columns:1fr;padding:16px}.rhi{position:absolute;right:10px;top:50px;width:88px;height:88px}.rh h1{font-size:30px}.rh h1::before{content:"";float:right;width:90px;height:96px}}@media(max-width:350px){.rhi,.rh h1::before{display:none}}
.chip.al{background:#FFF4E5;border-color:#F3D3A6;color:#8A4B00}@media (prefers-color-scheme:dark){.chip.al{background:#2E2214;border-color:#5A4223;color:#F2C383}}
.paper{background:#FFFFFF;color:#1A1A1A;border-color:#DDE0E4;--line:#E4E6E9;--muted:#5A5F66;--ink:#1A1A1A;box-shadow:0 10px 30px rgba(0,0,0,.06)}.paper h2,.paper h3{color:#1A1A1A}
.scale .btn{min-height:42px}

@media(max-width:860px){.scale{position:sticky;top:0;z-index:6;background:var(--bg);margin:0 -16px;padding:8px 16px;border-bottom:1px solid var(--line)}.scale .note{display:none}#ing,#met,#alg,#nut{scroll-margin-top:72px}}
.toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:var(--ink);color:var(--bg);padding:10px 16px;border-radius:999px;font-weight:600;font-size:14px;z-index:30}

"""

NEW_CSS += CSS2

# portion buttons on a tech card: 4 is a family table (visitors used to press "minus" ten times to get there)
PRESETS = "".join(f'<button type="button" data-p="{x}">{x}</button>' for x in (4, 10, 20, 50, 100, 250))

SCALE_JS = """(function(){document.querySelectorAll("form.enq").forEach(function(f){f.addEventListener("submit",function(ev){ev.preventDefault();var o={},t=[];[].forEach.call(f.querySelectorAll("label:not(.hp)"),function(l){var x=l.querySelector("input,select,textarea");o[x.name]=x.value.trim();if(o[x.name])t.push(l.querySelector("span").textContent+": "+o[x.name])});o.web=f.querySelector("[name=web]").value;o.lang=f.dataset.lang;var b=f.querySelector("button[type=submit]");b.disabled=true;
function mail(){var p=document.createElement("p");p.className="enqm";p.textContent=f.dataset.bad;f.appendChild(p);location.href="mailto:"+f.dataset.to+"?subject="+encodeURIComponent(f.dataset.subj)+"&body="+encodeURIComponent(t.join("\\n")+"\\n");b.disabled=false}
fetch(f.dataset.api,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(o)}).then(function(r){return r.json().then(function(j){if(r.ok&&j.ok){if(window.tq)tq("site:enq");var d=document.createElement("p");d.className="enqm ok";d.setAttribute("role","status");d.textContent=f.dataset.ok;f.replaceWith(d)}else if(j.error=="bad_email"){b.disabled=false;f.querySelector("[name=email]").focus()}else mail()})}).catch(mail)})})})();
(function(){var k=new URLSearchParams(location.search).get("k"),s=document.querySelector("form.enq select");if(s&&k!==null&&s.options[+k])s.selectedIndex=+k})();
(function(){var d=document.querySelector(".denote");if(d&&(location.hash=="#de"||/^de/i.test(navigator.language||"")))d.hidden=false})();
(function(){document.querySelectorAll(".shw").forEach(function(w){var sh=w.querySelector(".shots"),bs=w.querySelectorAll(".sha");if(bs.length<2)return;function up(){bs[0].disabled=sh.scrollLeft<8;bs[1].disabled=sh.scrollLeft+sh.clientWidth>=sh.scrollWidth-8}bs.forEach(function(b){b.addEventListener("click",function(){sh.scrollBy({left:+b.dataset.dir*sh.clientWidth*.8,behavior:"smooth"})})});sh.addEventListener("scroll",up,{passive:true});addEventListener("resize",up);up()});
document.querySelectorAll("[data-share]").forEach(function(b){b.addEventListener("click",function(){var u=location.href.split("#")[0],t=document.title;function toast(){var d=document.createElement("div");d.className="toast";d.textContent=b.dataset.share;document.body.appendChild(d);setTimeout(function(){d.remove()},1800)}if(navigator.share){navigator.share({title:t,url:u}).catch(function(){})}else tqCopy(u,toast)})})})();
(function(){document.querySelectorAll(".yt").forEach(function(b){b.addEventListener("click",function(){var f=document.createElement("iframe");f.src="https://www.youtube-nocookie.com/embed/"+b.dataset.yt+"?autoplay=1&rel=0&playsinline=1";f.title=b.getAttribute("aria-label");f.allow="autoplay; encrypted-media; picture-in-picture; fullscreen";f.allowFullscreen=true;var d=document.createElement("div");d.className="yt";d.style.cursor="default";d.appendChild(f);b.replaceWith(d)},{once:true})})})();
(function(){var r=document.getElementById('gx');if(!r)return;var o=document.getElementById('go'),n=+r.dataset.n,L=document.documentElement.lang||'en';function f(g){if(g>=1000)return(Math.round(g/10)/100).toLocaleString(L)+' kg';if(g>=500)return Math.round(g/5)*5+' g';if(g>=10)return Math.round(g)+' g';return(Math.round(g*10)/10).toLocaleString(L)+' g'}
var a=document.querySelector('.tko'),ps=[].slice.call(document.querySelectorAll('.tkp button'));
function go(){var k=+r.value/n;o.textContent=r.value;document.querySelectorAll('[data-d]').forEach(function(c){c.textContent=f(+c.dataset.d*k)});if(a){a.href=a.dataset.h+'?p='+r.value;a.querySelector('span').textContent=r.value}ps.forEach(function(b){b.classList.toggle('on',b.dataset.p==r.value)})}r.addEventListener('input',go);
ps.forEach(function(b){b.addEventListener('click',function(){r.value=b.dataset.p;r.dispatchEvent(new Event('input',{bubbles:true}))})});go()})();
(function(){var i=document.getElementById('px');if(!i)return;var n=+i.dataset.n,p=n,L=document.documentElement.lang||'en';function f(g){if(!(g>0))return'–';if(g>=1000)return(Math.round(g/10)/100).toLocaleString(L)+' kg';if(g>=500)return Math.round(g/5)*5+' g';if(g>=10)return Math.round(g)+' g';return(Math.round(g*10)/10).toLocaleString(L)+' g'}
var pre=[].slice.call(document.querySelectorAll('.pre button'));
function set(v,typed,init){v=Math.round(v);if(!(v>=1&&v<=5000)){i.classList.add('bad');return}if(!init&&window.tq1)tq1('site:scale');i.classList.remove('bad');p=v;if(!typed)i.value=v;var k=p/n;document.querySelectorAll('[data-g]').forEach(function(c){var g=+c.dataset.g*k,e=+c.dataset.e||0,q=e?g/e:0;c.textContent=f(g)+(q>=.75?' (≈ '+(q=q<10?Math.round(q*2)/2:Math.round(q)).toLocaleString(document.documentElement.lang)+(document.documentElement.lang=='es'?q>1?' uds.)':' ud.)':q>1?' pcs)':' pc)'):'');if(window.tqOz)c.dataset.oz=tqOz(g)});document.querySelectorAll('.pc').forEach(function(c){var n=c.textContent=Math.max(1,Math.round(+c.dataset.n*k)),t=c.nextSibling;if(t&&t.data)t.data=t.data.replace(/^ (portions?|raci(ones|ón))/,function(u){return u[1]=='p'?n>1?' portions':' portion':n>1?' raciones':' ración'})});document.querySelectorAll('a[data-app]').forEach(function(a){a.href=a.dataset.app+(p==n?'':'?p='+p)});pre.forEach(function(b){b.classList.toggle('on',+b.dataset.p==p)});try{history.replaceState(null,'',p==n?location.pathname:'?p='+p)}catch(e){}}
function step(d){var s=p<20?1:p<100?5:10;set(d>0?Math.floor(p/s)*s+s:Math.ceil(p/s)*s-s)}
i.addEventListener('input',function(){if(i.value!=='')set(+i.value,1)});i.addEventListener('change',function(){if(!(+i.value>=1&&+i.value<=5000)){if(+i.value>5000)set(5000);else{i.classList.remove('bad');i.value=p}}});
document.querySelectorAll('.pm').forEach(function(b){var t=0,ran=0;function stop(){clearTimeout(t);t=0}function run(){ran=1;step(+b.dataset.k);t=setTimeout(run,110)}b.addEventListener('pointerdown',function(e){if(e.button)return;ran=0;stop();t=setTimeout(run,420)});['pointerup','pointerleave','pointercancel'].forEach(function(x){b.addEventListener(x,stop)});b.addEventListener('contextmenu',function(e){e.preventDefault()});b.addEventListener('click',function(){if(ran){ran=0;return}step(+b.dataset.k)})});pre.forEach(function(b){b.addEventListener('click',function(){set(+b.dataset.p)})});
var q=+(new URLSearchParams(location.search).get('p')||0);if(q)set(q,0,1);else set(n,0,1)})();
(function(){var i=document.getElementById('cf');if(!i)return;var ph=matchMedia('(max-width:600px)').matches,M=8;if(ph)document.querySelectorAll('.grp').forEach(function(g){var ls=g.querySelectorAll('li');if(ls.length<=M+2)return;for(var j=M;j<ls.length;j++)ls[j].classList.add('lx');var b=document.createElement('button');b.type='button';b.className='lmore';b.textContent=(document.documentElement.lang=='es'?'Ver las ':'Show all ')+ls.length;b.onclick=function(){g.querySelectorAll('li.lx').forEach(function(l){l.classList.remove('lx')});b.remove()};g.appendChild(b)});var t=document.createElement('button');t.type='button';t.className='totop';t.setAttribute('aria-label','Back to top');t.textContent='\u2191';t.onclick=function(){scrollTo({top:0,behavior:'smooth'})};document.body.appendChild(t);addEventListener('scroll',function(){t.classList.toggle('on',scrollY>1200)},{passive:true});i.addEventListener('input',function(){var q=i.value.trim().toLowerCase();document.querySelectorAll('.grp').forEach(function(g){var k=0;g.classList.toggle('q',!!q);g.querySelectorAll('li').forEach(function(l){var s=!q||l.dataset.q.indexOf(q)>=0;l.hidden=!s;if(s)k++});g.hidden=!k})})})();
(function(){var i=document.getElementById('rq');if(!i)return;var out=document.getElementById('rr'),grid=document.getElementById('rg'),dd=!!out.closest('.hq'),idx=null,xs=[],busy=0,raf=0,lastQ=null;
// dd = home page: the results open as a dropdown right under the field (09.12: they used to appear below the whole hero) and the page itself stays
function fold(t){t=t.toLowerCase();return /[^\\x00-\\x7f]/.test(t)?t.normalize('NFD').replace(/[\\u0300-\\u036f]/g,''):t}
function load(){if(idx||busy)return;busy=1;fetch(i.dataset.src).then(function(r){return r.json()}).then(function(j){var z=tqFind.load(j);idx=z[0];xs=z[1];busy=0;lastQ=null;go()}).catch(function(){busy=0})}
function esc(t){return String(t).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
var qt=0;function quiet(v){if(dd&&qt!=v&&(!v||innerWidth<700)){qt=v;document.dispatchEvent(new CustomEvent('tq:quiet',{detail:v}))}}  // phone: Fuego under the dropdown stops drawing
function vh(){return window.visualViewport?visualViewport.height:innerHeight}
function fit(){if(!dd)return;var r=i.getBoundingClientRect(),d=vh()-r.bottom<380&&r.top>100?r.top-84:0;if(d)scrollBy({top:d,behavior:'smooth'});out.style.maxHeight=Math.max(200,Math.min(560,vh()-(r.bottom-d)-16))+'px'}  // room for the list: the field moves up when it sits low
function hide(){out.hidden=true;i.setAttribute('aria-expanded','false');if(grid)grid.hidden=false;quiet(false)}
function show(){if(out.hidden)fit();out.hidden=false;i.setAttribute('aria-expanded','true');if(!dd&&grid)grid.hidden=true;quiet(true)}
function go(){raf=0;var q=fold(i.value.trim());if(q.length<2){lastQ=null;hide();return}if(!idx){load();if(dd){out.innerHTML='<li class="none">…</li>';show()}return}if(q==lastQ){show();return}lastQ=q;var lim=dd?20:60,z=tqFind(q,idx,xs,dd?3:4,lim),ex=z.ex,hit=z.hit,tot=z.tot;
var all=dd&&tot>lim&&i.dataset.all?'<li class="hall"><a href="'+i.dataset.all+encodeURIComponent(i.value.trim())+'">'+esc(i.dataset.allt)+'</a></li>':'';
out.innerHTML=ex.length+hit.length?(z.said?'<li class="none">'+esc(z.said)+'</li>':'')+ex.map(function(x){return'<li class="hx"><a href="'+x[2]+'">'+tqFind.pic(x)+'<span>'+esc(x[0])+'<small class="hsk">'+esc(x[1])+'</small></span></a></li>'}).join('')+hit.map(function(x){return'<li><a href="'+x[2]+'">'+tqFind.pic(x)+'<span>'+esc(x[0])+'<small>'+esc(x[3])+(x[4]?', '+x[4]+' kcal':'')+'</small></span></a></li>'}).join('')+all:'<li class="none">'+esc(i.dataset.none)+'</li>';out.scrollTop=0;show()}
function later(){if(!raf)raf=requestAnimationFrame(go)}  // fast typing: one search per frame, not one per key
i.addEventListener('focus',function(){load();if(dd&&i.value.trim().length>1)go();});i.addEventListener('input',later);
if(dd){i.setAttribute('role','combobox');i.setAttribute('aria-autocomplete','list');i.setAttribute('aria-controls','rr');i.setAttribute('aria-expanded','false');i.addEventListener('keydown',function(e){if(e.key=='Escape'){hide()}});document.addEventListener('pointerdown',function(e){if(!out.hidden&&!e.target.closest('.hq'))hide()})}})();"""


# home search (09.12): results drop down right under the field, over the page, instead of below the whole hero
HQ_CSS = """
.hq{position:relative}
.hq #rr{position:absolute;left:0;right:0;top:calc(100% + 6px);z-index:30;display:block;max-height:min(62vh,560px);overflow:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;box-shadow:0 14px 40px rgba(0,0,0,.18)}
.hq #rr[hidden]{display:none}
.hq ul#rr{gap:0;border:1px solid var(--line);border-radius:12px;background:var(--surface)}
.hq ul#rr a{border:0;border-radius:0;border-top:1px solid var(--line);padding:10px 14px}
.hq ul#rr li:first-child a{border-top:0}
.hq ul#rr a:hover,.hq ul#rr a:focus-visible{background:var(--accs);text-decoration:none}
.hero:has(#rr:not([hidden])){overflow:visible;z-index:5}
/* home ticket on a phone (09.12): straight, 5 lines, slider across the whole width, quick guest buttons, a way into the real card */
.tkp,.tko{display:none}
@media(max-width:700px){.tkt{transform:none;padding:16px 16px 18px}.tkt h2{font-size:22px;margin:10px 0}
.tkt label{display:grid;grid-template-columns:1fr auto;align-items:center;row-gap:2px;padding:10px 14px 6px}
.tkt input[type=range]{grid-column:1/-1;grid-row:2;width:100%;height:44px;margin:-4px 0}
.tkt output{grid-column:2;grid-row:1}
.tkp{display:flex;gap:8px;margin:8px 0 2px}
.tkp button{flex:1;min-height:40px;border:1px solid #DDD;border-radius:10px;background:#fff;color:#1A1A1A;font:700 15px var(--num);cursor:pointer;touch-action:manipulation}
.tkp button.on{background:#14171B;border-color:#14171B;color:#FF7A33}
.tkt tr.tm,.tkt .note{display:none}
.tkt td{padding:6px 0}.tkt table{margin-top:4px}
.tko{display:block;margin-top:12px;padding:11px 14px;border-radius:12px;background:#B23A0A;color:#fff;font-weight:700;text-align:center}
.tko:active{transform:scale(.98)}}
.hq #rr li.hall a{font-weight:600;color:var(--acc)}
@media not all and (prefers-color-scheme:dark){.hq #rr .hsk,.hq #rr li.hall a{color:#B23A0A}}  /* the hero sets a light orange for its dark ground, the list is white */
@media (prefers-color-scheme:dark){.hq #rr{box-shadow:0 14px 40px rgba(0,0,0,.55)}}
"""


L = {  # interface words of the site in its three languages; tech cards themselves are in English
    "en": dict(cards="Tech cards", tools="Tools", serv="Chef services", priv="Privacy", terms="Terms", open="Open the free web app", play="Get it on Google Play", soon="Android app: coming to Google Play",
               foot="A free recipe and meal prep app, with a library for professional kitchens. No ads, works offline. Allergen and nutrition data are derived from ingredients and are estimates; always check product labels."),
    "es": dict(cards="Fichas técnicas", tools="Herramientas", serv="Servicios de chef", priv="Privacidad", terms="Términos", open="Abrir la app web gratis", play="Disponible en Google Play", soon="App Android: pronto en Google Play",
               foot="App gratuita de recetas y menús semanales, con una biblioteca para cocinas profesionales. Sin anuncios, funciona sin conexión. Los datos de alérgenos y nutrición se calculan a partir de los ingredientes y son estimaciones; revisa siempre las etiquetas."),
    "de": dict(cards="Rezepturen", tools="Werkzeuge", serv="Koch-Service", priv="Datenschutz", terms="Nutzungsbedingungen", open="Kostenlose Web-App öffnen", play="Jetzt bei Google Play", soon="Android-App: bald bei Google Play",
               foot="Kostenlose App mit Rezepten und Wochenplänen für zu Hause und einer Bibliothek für Profiküchen. Ohne Werbung, funktioniert offline. Allergen- und Nährwertangaben werden aus den Zutaten berechnet und sind Schätzwerte; bitte immer die Produktetiketten prüfen."),
}
PFX = {"en": "", "es": "/es", "de": "/de"}
RW = {  # tech card page words
    "en": dict(tc="Tech cards", portions="portions", batch="1 batch", per_portion="per portion", ing="Ingredients", method="Method", storage="Storage and service", allergens="Allergens", none="none of the 14 declared allergens.",
               nutr="Nutrition", portion="Portion", nut_h=["Per", "Protein, g", "Fat, g", "Carbs, g", "kcal"], vegan="Vegan", veg="Vegetarian", yield_="Yield", print="Print or save as PDF",
               scale="All grams follow.", cta_h="Use this tech card in your kitchen", more="More from", kcal=" kcal per portion",
               cta_p="Scale it for any number of guests, add it to an order list for your supplier, cook with timers. Free, no ads, works offline.",
               title="{t} recipe in grams, {N} portions | Toquebook", title_b="{t} recipe: chef's method in grams | Toquebook", t2="{t} recipe in grams | Toquebook", desc="{t} recipe for {N} portions{g}, every ingredient in grams. Chef's method, allergens{a}{k}. Scale it to any batch.",
               c_title="{f}: {n} professional recipes in grams | Toquebook", c_desc="{n} professional tech cards for {f}: ingredients in grams, batch yields, method, allergens and nutrition. Scale any recipe to your portions.",
               c_lead="{n} tech cards in grams with batch yields, allergens and nutrition.", alg=list(ALG.values())),
    "es": dict(tc="Fichas técnicas", portions="raciones", batch="1 tanda", per_portion="por ración", ing="Ingredientes", method="Elaboración", storage="Conservación y servicio", allergens="Alérgenos", none="ninguno de los 14 alérgenos de declaración obligatoria.",
               nutr="Nutrición", portion="Ración", nut_h=["Por", "Proteínas, g", "Grasas, g", "Hidratos, g", "kcal"], vegan="Vegano", veg="Vegetariano", yield_="Rendimiento", print="Imprimir o guardar en PDF",
               scale="Todos los gramos se ajustan.", cta_h="Usa esta ficha en tu cocina", more="Más de", kcal=" kcal por ración",
               cta_p="Escálala a cualquier número de comensales, añádela a la lista de pedido para tu proveedor y cocina con temporizadores. Gratis, sin anuncios, funciona sin conexión.",
               title="{t}: receta en gramos, {N} raciones | Toquebook", title_b="{t}: receta de chef en gramos | Toquebook", t2="{t}: receta en gramos | Toquebook", desc="Receta de {t} para {N} raciones{g}, todo en gramos. Elaboración de chef, alérgenos{a}{k}. Escálala a cualquier tanda.",
               c_title="{f}: {n} recetas profesionales en gramos | Toquebook", c_desc="{n} fichas técnicas profesionales de {f}: ingredientes en gramos, rendimientos, elaboración, alérgenos y nutrición. Escala cualquier receta a tus raciones.",
               c_lead="{n} fichas técnicas en gramos con rendimientos, alérgenos y nutrición.",
               alg=["Gluten", "Crustáceos", "Huevos", "Pescado", "Cacahuetes", "Soja", "Leche", "Frutos de cáscara", "Apio", "Mostaza", "Sésamo", "Sulfitos", "Altramuces", "Moluscos"]),
}


# WebGL2, no "reduce motion", no Data Saver or 2G/3G: then <html> gets the class and ui.js may replace the HTML parts with Rive
# (on a phone the hero ticket stays HTML and the runtime loads only after the first scroll or tap: the first screen costs ~100 KB, not ~5 MB)
RV_HEAD = """<script>(function(){try{var c=document.createElement('canvas');if(!c.getContext('webgl2')||matchMedia('(prefers-reduced-motion: reduce)').matches)return;var n=navigator.connection;if(n&&(n.saveData||/2g|3g/.test(n.effectiveType||'')))return;document.documentElement.className+=' rv'}catch(e){}})()</script>"""

# the holiday countdown (item 20 of the Rive month): names of the app's holiday packs, his outfit for each one
HOL_NAMES = {"christmas": ("Christmas", "Navidad", "Weihnachten"), "new-year": ("New Year's Eve", "Nochevieja", "Silvester"),
             "lunar-new-year": ("Lunar New Year", "Año Nuevo Lunar", "Mondneujahr"), "valentines": ("Valentine's Day", "San Valentín", "Valentinstag"),
             "ramadan": ("Ramadan & Eid al-Fitr", "Ramadán y Eid al-Fitr", "Ramadan und Eid al-Fitr"), "easter": ("Easter", "Pascua", "Ostern"),
             "mardi-gras": ("Mardi Gras & Carnival", "Carnaval", "Karneval"), "st-patricks": ("St Patrick's Day", "San Patricio", "St. Patrick's Day"),
             "holi": ("Holi", "Holi", "Holi"), "passover": ("Passover", "Pésaj", "Pessach"), "mothers-day": ("Mother's Day", "Día de la Madre", "Muttertag"),
             "eid-al-adha": ("Eid al-Adha", "Eid al-Adha", "Opferfest"), "summer-grill": ("Summer grill & 4th of July", "Barbacoa de verano", "Sommergrill"),
             "mid-autumn": ("Mid-Autumn Festival", "Festival del Medio Otoño", "Mondfest"), "oktoberfest": ("Oktoberfest", "Oktoberfest", "Oktoberfest"),
             "diwali": ("Diwali", "Diwali", "Diwali"), "halloween": ("Halloween & Día de Muertos", "Halloween y Día de Muertos", "Halloween"),
             "hanukkah": ("Hanukkah", "Janucá", "Chanukka"), "thanksgiving": ("Thanksgiving", "Acción de Gracias", "Thanksgiving")}
OUTFIT = {"christmas": 1, "new-year": 2, "lunar-new-year": 3, "easter": 4, "halloween": 5, "ramadan": 6, "eid-al-adha": 6}
HCD = {"en": dict(k="Holiday countdown", lab="DAYS HOURS MIN", d="days", h="h", m="min", go="Menu and tech cards"),
       "es": dict(k="Cuenta atrás", lab="DÍAS HORAS MIN", d="días", h="h", m="min", go="Menú y fichas técnicas (EN)"),
       "de": dict(k="Countdown", lab="TAGE STUNDEN MIN", d="Tage", h="Std.", m="Min.", go="Menü und Rezepturen (EN)")}
PACKS = json.load(open(os.path.join(ROOT, "tools/site-data/seasons.json"), encoding="utf-8"))


def countdown(lang):
    """The next holiday of the app's packs with days, hours and minutes to go. Which one is decided in the visitor's browser
    (the site is built only when something changes); hidden until then, and when no pack is open."""
    i = ("en", "es", "de").index(lang); T = HCD[lang]
    data = [[k, f"/holidays/{k}/", HOL_NAMES.get(k, (s["name"],) * 3)[i], s["from"], s["to"], sorted(c[1] for c in s.get("count", []))]
            for s in PACKS for k in [re.sub(r"-\d{4}$", "", s["id"])] if s.get("count")]
    cards = "".join(f'<span><b>–</b><small>{x}</small></span>' for x in T["lab"].split(" "))
    return (f'<section class="hcd" hidden data-l="{T["lab"]}" data-s="{e(json.dumps(data, ensure_ascii=False, separators=(",", ":")))}"><a href="/holidays/">'
            f'<span class="fgo" role="img" aria-label="Fuego, the Toquebook kitchen flame"><img src="/fuego/fuego.webp" alt="" width="180" height="180" loading="lazy" decoding="async"></span>'
            f'<span class="hct"><small class="hk">{T["k"]}</small><b class="hn"></b><span class="he"></span><span class="hl">{T["go"]}</span></span>'
            f'<span class="cdw"><span class="cdh">{cards}</span><canvas class="cdr" aria-hidden="true"></canvas></span></a></section>')


# phone header: short words, so Chef services fits next to tech cards and calculators
CGROUP = {'Breakfast': 'dish', 'Brunch & Eggs': 'dish', 'Starters': 'dish', 'Soups': 'dish', 'Salads': 'dish', 'Main Courses': 'dish', 'Vegetarian Mains': 'dish', 'Sides': 'dish', 'Sauces': 'dish', 'Stocks, Fonds & Consommés': 'dish', 'Grill & Steak': 'dish', 'BBQ & Smokehouse': 'dish', 'Game': 'dish', 'Seafood & Raw Bar': 'dish', 'Whole Fish & Shellfish': 'dish', 'Burgers': 'dish', 'Sandwiches': 'dish', 'Street Food': 'dish', 'Cheese Course & Trolley': 'dish', 'Breakfast Preserves': 'dish', 'Adriatic & Balkan': 'cuisine', 'African': 'cuisine', 'Alpine': 'cuisine', 'American Diner & Southern': 'cuisine', 'British & Irish Pub': 'cuisine', 'Caribbean': 'cuisine', 'Creole': 'cuisine', 'Eastern European': 'cuisine', 'French': 'cuisine', 'Georgian & Caucasus': 'cuisine', 'German & Austrian': 'cuisine', 'Greek': 'cuisine', 'Indian': 'cuisine', 'Italian': 'cuisine', 'Latin American': 'cuisine', 'Middle Eastern': 'cuisine', 'Nordic': 'cuisine', 'North African': 'cuisine', 'Pan-Asian': 'cuisine', 'Persian': 'cuisine', 'Portuguese': 'cuisine', 'Spanish & Tapas': 'cuisine', 'Turkish': 'cuisine', 'Dutch & Belgian': 'cuisine', 'Australian & New Zealand': 'cuisine', 'Dim Sum & Cantonese Roast': 'cuisine', 'Kaiseki & Izakaya': 'cuisine', 'Sushi & Japanese Counter': 'cuisine', 'Robata & Nikkei': 'cuisine', 'Ramen & Noodle Bar': 'cuisine', 'Hot Pot, Shabu-Shabu & Table Cooking': 'cuisine', 'Plated Banquet & Wedding': 'event', 'Buffet': 'event', 'Canapés': 'event', 'Bowl Food & Flying Dishes': 'event', 'Live Stations': 'event', 'Afternoon Tea': 'event', 'Coffee Breaks & Conference': 'event', 'Iftar & Halal Buffet': 'event', 'Festive & Holidays': 'event', 'Room Service & Snacks': 'event', 'Staff Canteen': 'event', 'Island Resort': 'event', 'Après-Ski': 'event', 'Ski Lunches & Mountain Picnic': 'event', 'Kids Menu': 'event', 'Meal Prep & Grab & Go': 'event', 'Bar & Lounge': 'event', 'Winter Tasting Menus': 'event', 'Modern Fine Dining': 'event', 'Modern Bistro': 'event', 'Plant-Based Tasting Menu': 'event', 'Bakery & Bread': 'pastry', 'Sourdough & Long-Fermentation Bread': 'pastry', 'Viennoiserie Lab': 'pastry', 'Pâtisserie Boutique': 'pastry', 'Asian Pâtisserie': 'pastry', 'Desserts': 'pastry', 'À la Carte Plated Desserts': 'pastry', 'Celebration & Wedding Cakes': 'pastry', 'Gelato & Frozen Desserts': 'pastry', 'Bonbons & Confectionery': 'pastry', 'Sugar & Chocolate Décor': 'pastry', 'Gluten-Free Bakery & Pastry': 'pastry', 'Prep & Mise en Place': 'craft', 'Fine Dining Components': 'craft', 'Garde Manger & Charcuterie': 'craft', 'Salumi & Dry-Curing': 'craft', 'Butchery & Yield Tests': 'craft', 'Fermentation & Pickling': 'craft', 'House Dairy & Cheese-Making': 'craft', 'Marinades': 'craft', 'Sous-Vide & Cook-Chill': 'craft', 'Zero-Waste & By-Product Kitchen': 'craft', 'Wild Mushrooms & Mountain Foraging': 'craft', 'Healthy': 'diet', 'Plant-Based & Free-From': 'diet', 'Special Diets on Request': 'diet', 'Religious & Cultural Diets': 'diet', 'Texture-Modified Meals (IDDSI)': 'diet', 'Drinks': 'drink', 'Classic Cocktails & Bar Spec': 'drink', 'Batch Cocktails & Event Punches': 'drink', 'Zero-Proof & Hot Beverages': 'drink'}
CG_NAMES = [("dish", "By dish", "Por plato"), ("cuisine", "Cuisines of the world", "Cocinas del mundo"), ("event", "Banquets, events and service styles", "Banquetes, eventos y servicio"),
            ("pastry", "Pastry, bakery and bread", "Pastelería, bollería y pan"), ("craft", "Kitchen craft", "Técnica de cocina"), ("diet", "Diets", "Dietas"), ("drink", "Drinks", "Bebidas"), ("more", "More", "Más")]
FEATURED = ["plated-banquet-wedding", "buffet", "canapes", "modern-fine-dining", "french", "italian", "p-tisserie-boutique", "garde-manger-charcuterie", "festive-holidays", "bakery-bread", "breakfast", "sauces"]
CG_TOP = {"en": "Most used", "es": "Con más fichas en español"}
CARDW = {"en": ("Share", "Link copied", "Jump to", "Fewer portions", "More portions"), "es": ("Compartir", "Enlace copiado", "Ir a", "Menos raciones", "Más raciones"), "de": ("Teilen", "Link kopiert", "Springen zu", "Weniger Portionen", "Mehr Portionen")}
def lean_yield(yl, n):
    """Drop "10 plates", "10 × 400 g" and "× 400 g = 4000 g" from the front of "Portion: 400 g": the card already says 10 portions."""
    m = re.match(r"^((?:Yield|Rendimiento): )?(.*?) · ((?:Portion|Ración): (.+))$", yl)
    if not m: return yl
    lab, head, tail, por = m[1] or "", m[2], m[3], m[4]
    if n and re.fullmatch(rf"{n:g} (plates|bowls|glasses|servings|platos|cuencos|vasos)", head): return tail
    w = re.fullmatch(rf"(?:{n:g} )?× ([\d.,]+ (?:g|ml))(?: = [\d.,]+ (?:g|ml))?", head) if n else None
    if w and por == w[1]: return tail
    return f"{lab}{re.sub(r'^[(]([^()]+)[)]$', r'\1', head)} · {tail}"


DIETM = {lg: {1: f' <i class="dg">{v}</i>', 2: f' <i class="dg vg">{vg}</i>'} for lg, v, vg in (("en", "vegetarian", "vegan"), ("es", "vegetariano", "vegano"), ("de", "vegetarisch", "vegan"))}
SHORT = {"en": ("Cards", "Tools", "Services"), "es": ("Fichas", "Cálculo", "Servicios"), "de": ("Rezepte", "Rechner", "Service")}


NAV_L = {"en": "Main menu", "es": "Menú principal", "de": "Hauptmenü"}
SKIP = {"en": "Skip to content", "es": "Ir al contenido", "de": "Zum Inhalt springen"}
# Fuego's still picture is shown at ~100-150 px: a phone at 1x gets the 200 px file
FUEGO_SRCSET = 'src="/fuego/fuego.webp" srcset="/fuego/fuego-200.webp 200w, /fuego/fuego.webp 360w" sizes="150px"'
HS = {"en": ("Search", "Search tech cards, calculators, articles", "Nothing found. Try a product or another spelling.", "Cancel"),
      "es": ("Buscar", "Buscar fichas, calculadoras, artículos", "Nada encontrado. Prueba un producto u otra grafía.", "Cancelar"),
      "de": ("Suchen", "Rezepturen (Englisch), Rechner, Artikel suchen", "Nichts gefunden. Versuch es mit einem Produkt oder einer anderen Schreibweise.", "Abbrechen")}
ENQ = {"en": ("What do you need?", ["Tech cards for my menu", "A new menu", "Kitchen launch or audit", "Something else"], "Dishes or guests", "City / country", "When", "Anything else", "Chef services enquiry",
              "Your name", "Your email", "Thank you! Your message is on its way. I reply within two days.", "Could not send. Your mail app opens with the same text.", "Sent by email to Plamen; nothing is stored on the site."),
       "es": ("¿Qué necesitas?", ["Fichas técnicas para mi carta", "Una carta nueva", "Apertura o auditoría de cocina", "Otra cosa"], "Platos o comensales", "Ciudad / país", "Cuándo", "Algo más", "Consulta de servicios",
              "Tu nombre", "Tu email", "¡Gracias! Tu mensaje está en camino. Respondo en dos días.", "No se pudo enviar. Se abre tu app de correo con el mismo texto.", "Se envía por email a Plamen; la web no guarda nada."),
       "de": ("Was brauchst du?", ["Rezepturen für meine Karte", "Eine neue Karte", "Küchenstart oder Audit", "Etwas anderes"], "Gerichte oder Gäste", "Stadt / Land", "Wann", "Sonst noch etwas", "Anfrage Chef-Service",
              "Dein Name", "Deine E-Mail", "Danke! Deine Nachricht ist unterwegs. Ich antworte innerhalb von zwei Tagen.", "Senden fehlgeschlagen. Dein Mailprogramm öffnet sich mit demselben Text.", "Geht per E-Mail an Plamen; die Website speichert nichts.")}
API = "https://api.toquebook.app"


def enquiry(lang, btn):
    # sent by the API Worker as one email to Plamen (Reply-To = the visitor); if that fails, the visitor's own mail app opens with the same text
    q, opts, n, city, when, more, subj, nm, em, ok, bad, priv = ENQ[lang]
    opts = G.ENQ_OPTS[lang]
    f = lambda i, l, t="text", x="": f'<label><span>{l}</span><input name="{i}" type="{t}"{x}></label>'
    return (f'<form class="enq" data-to="{CONTACT[7:]}" data-subj="{e(subj)}" data-api="{API}/enquiry" data-lang="{lang}" data-ok="{e(ok)}" data-bad="{e(bad)}">'
            f'{f("name", nm, "text", " autocomplete=name maxlength=80")}{f("email", em, "email", " autocomplete=email required maxlength=120")}'
            f'<label><span>{q}</span><select name="kind">{"".join(f"<option>{e(o)}</option>" for o in opts)}</select></label>'
            f'{f("dishes", n, "text", " maxlength=200")}{f("city", city, "text", " maxlength=120")}{f("when", when, "text", " maxlength=120")}<label class="wide"><span>{more}</span><textarea name="msg" rows="3" maxlength="3000"></textarea></label>'
            f'<label class="hp" aria-hidden="true"><span>Website</span><input name="web" tabindex="-1" autocomplete="off"></label>'
            f'<div class="acts wide"><button class="btn p" type="submit">{btn}</button><a class="btn" href="{CONTACT}?subject=Chef%20services">chef@toquebook.app</a></div><p class="note wide">{priv}</p></form>')


def promo(lang):
    # 30-second film: a still picture first; YouTube (privacy mode) loads only after a tap
    h, p, btn, pts = {"en": ("Toquebook in 30 seconds", "Scale, order, cook: a quick look at the app.", "Play the film", ["Slide the guests: every gram follows", "One order list for the whole menu", "Cook mode with timers on every step"]),
                      "es": ("Toquebook en 30 segundos", "Escalar, pedir, cocinar: un vistazo rápido a la app.", "Ver el vídeo", ["Mueve los comensales: todos los gramos se ajustan", "Una lista de pedido para todo el menú", "Modo cocina con temporizadores en cada paso"]),
                      "de": ("Toquebook in 30 Sekunden", "Skalieren, bestellen, kochen: ein kurzer Blick in die App.", "Film abspielen", ["Gäste schieben: jedes Gramm passt sich an", "Eine Bestellliste für das ganze Menü", "Kochmodus mit Timern bei jedem Schritt"])}[lang]
    return (f'<section class="pv"><div><h2>{h}</h2><p class="note">{p}</p><ul class="pvl">{"".join(f"<li>{x}</li>" for x in pts)}</ul></div><button class="yt" type="button" data-yt="{PROMO_YT}">'
            f'<img src="/img/promo-poster.webp" alt="" width="960" height="540" loading="lazy" decoding="async"><span class="ytp" aria-hidden="true"></span><span class="ytl">{btn} · 0:30</span></button></section>')


# Directory badge (Fazier free launch needs it on the home page); home pages only, lazy, no referrer
FAZIER = '<p class="fz"><a href="https://fazier.com" target="_blank" rel="noopener"><img src="https://fazier.com/api/v1//public/badges/launch_badges.svg?badge_type=launched&amp;theme=neutral" width="120" height="51" alt="Fazier badge" loading="lazy" referrerpolicy="no-referrer"></a></p>'


def img_v(t):
    """Engravings carry their content hash, see page()."""
    return IMG_RE.sub(lambda m: m.group(1) + "?v=" + IMGV[m.group(1)] + m.group(2) if m.group(1) in IMGV else m.group(0), t)


def crumbs_ld(path, body):
    """The visible trail above the heading ("Tech cards › French") as a BreadcrumbList: Google shows names instead of the address."""
    m = re.search(r'<p class="crumb">(.*?)</p>', body, re.S); h1 = re.search(r"<h1[^>]*>(.*?)</h1>", body, re.S)
    if not m or not h1 or path in NOINDEX: return ""
    text = lambda x: re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", x))).strip()
    its = [{"@type": "ListItem", "position": i + 1, "name": text(n), "item": BASE + u} for i, (u, n) in enumerate(re.findall(r'<a href="(/[^"#]*)"[^>]*>(.*?)</a>', m.group(1), re.S))]
    if not its: return ""
    its.append({"@type": "ListItem", "position": len(its) + 1, "name": text(h1.group(1))})
    return '<script type="application/ld+json">' + json.dumps({"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": its}, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/") + "</script>"


# a card for one portion, a collection with one card
ONE = {"portions": "portion", "tech cards": "tech card", "raciones": "ración", "fichas técnicas profesionales": "ficha técnica profesional", "fichas técnicas": "ficha técnica", "recetas profesionales": "receta profesional", "Portionen": "Portion"}
ONE_RE = re.compile(r"(?<![\d.,/–-])(?<!\d )\b1 (" + "|".join(ONE) + r")\b")
PAGE_OG = {}  # "make": the link poster of a page (og_pages.py), set once Pillow is known to be there


def page(path, title, desc, body, ld=None, lang="en", alts=None, og=None):
    t = L[lang]; px = PFX[lang]
    canon = BASE + path
    if not og and "make" in PAGE_OG:
        f_ = PAGE_OG["make"](path, (alts or {}).get("en", path), body, desc, lang)
        og = f_ and BASE + f_
    if ld and isinstance(ld, dict) and ld.get("@type") == "Article":  # search results want a picture and the address of an article
        ld = {**ld, **({"image": [og]} if og else {}), "mainEntityOfPage": canon, "publisher": {"@type": "Organization", "name": "Toquebook", "url": BASE + "/", "logo": BASE + "/img/icon-192.png"}}
    alt = "".join(f'<link rel="alternate" hreflang="{k}" href="{BASE}{v}">' for k, v in (alts or {}).items())
    if alts: alt += f'<link rel="alternate" hreflang="x-default" href="{BASE}{alts["en"]}">'
    # the same header on every page: pages in one language only switch to the home page of the other languages
    switch = "".join(f'<a href="{v}"{" aria-current=page" if k == lang else ""}>{k.upper()}</a>' for k, v in (alts or {"en": "/", "es": "/es/", "de": "/de/"}).items())
    head = f"""<!doctype html><html lang="{lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(title)}</title><meta name="description" content="{e(desc)}">{'<meta name="robots" content="noindex,follow">' if path in NOINDEX else ''}<link rel="canonical" href="{canon}">{alt}
<meta property="og:type" content="website"><meta property="og:title" content="{e(title)}"><meta property="og:description" content="{e(desc)}"><meta property="og:url" content="{canon}"><meta property="og:image" content="{og or BASE + '/img/feature.png'}">{'<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">' if og else ''}
<meta name="theme-color" media="(prefers-color-scheme: light)" content="#EBEDEF"><meta name="theme-color" media="(prefers-color-scheme: dark)" content="#131210"><link rel="icon" href="/img/icon-192.png"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><link rel="preload" href="/fonts/ibm-plex-sans-latin-wdth.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="/s.css?v={V.get('css', '')}">
{('<script type="application/ld+json">' + json.dumps(ld, ensure_ascii=False).replace("</", "<\\/") + '</script>') if ld else ''}{crumbs_ld(path, body)}</head><body>
{PS.header(path, lang, px, switch, SKIP[lang], NAV_L[lang], HS[lang])}
<main class="w" id="main">"""
    head = head.replace("</head>", f'<script src="/h.js?v={V.get("h", "")}" defer></script></head>', 1)
    foot = "</main>" + PS.footer(lang, px, switch, t, FOOT_H[lang], SOCIAL_HTML, STICKERS, CONTACT, FAZIER if path in ("/", "/es/", "/de/") else "") + "</body></html>"
    if path.endswith(".html"): fn = os.path.join(OUT, path.strip("/"))
    else:
        d = os.path.join(OUT, path.strip("/")); os.makedirs(d, exist_ok=True); fn = os.path.join(d, "index.html")
    body = LK.with_pic(path, alts, body)
    body = body.replace('src="/s.js"', f'src="/s.js?v={V.get("js", "")}"').replace('src="/list.js"', f'src="/list.js?v={V.get("list", "")}"').replace('src="/saved.js"', f'src="/saved.js?v={V.get("saved", "")}"').replace('src="/quiz.js"', f'src="/quiz.js?v={V.get("quiz", "")}"').replace('src="/plan.js"', f'src="/plan.js?v={V.get("plan", "")}"').replace('src="/year.js"', f'src="/year.js?v={V.get("year", "")}"').replace('src="/cook.js"', f'src="/cook.js?v={V.get("cook", "")}"').replace('src="/us.js"', f'src="/us.js?v={V.get("us", "")}"').replace('src="/home.js"', f'src="/home.js?v={V.get("home", "")}"').replace('src="/fuego/f.js"', f'src="/fuego/f.js?v={V.get("fuego", "")}"').replace('src="/fuego/ui.js"', f'src="/fuego/ui.js?v={V.get("ui", "")}"')
    if 'src="/home.js' in body and lang != "de": head = head.replace('<link rel="stylesheet"', PS.PRO_HEAD + '<link rel="stylesheet"', 1)
    if 'src="/fuego/ui.js' in body:  # Rive parts of the page (ui.js)
        head = head.replace('<link rel="stylesheet"', RV_HEAD + '<link rel="stylesheet"', 1)
    # engraved icons carry their content hash: a phone that cached an older picture (max-age 1 day) gets the new one at once
    body = P.mark_arrow_links(body).replace('src="/fuego/fuego.webp"', FUEGO_SRCSET)
    if "/r/" not in path: body = P.stack_tables(P.units_page(body, not re.search(r"meal-prep|52-", path)))  # a tech card does it for its steps and storage
    html_ = ONE_RE.sub(lambda m: "1 " + ONE[m.group(1)], img_v(head + body + foot))
    RICH.update(re.findall(r"/img/rich/([\w-]+\.jpg)", html_)); SHOWN.update(re.findall(r"/img/(?:big|dish|tool)/[\w-]+\.webp", html_))
    with open(fn, "w", encoding="utf-8") as f: f.write(html_)


# 28.12: people who come for the course (most visitors from ChatGPT) land in Learn, not on the first-start question "Where do you cook?"
OPEN_LEARN = {"en": "Open the course", "es": "Abrir el curso", "de": "Kurs öffnen"}


def get_app_buttons(id_=None, lang="en", coll=None, medium=None, campaign="site", learn=None, tail="", text=""):
    """learn: "learn" (the whole course) or "m-<module id>": the button opens that place in the app. tail and text: any other place in the app and the words on its button."""
    t = L[lang]
    if learn:
        text = "Open this module" if learn != "learn" and lang == "en" else OPEN_LEARN[lang]
    tail = "#" + learn if learn else "#r-" + id_ if id_ else "#c-" + coll if coll else tail
    open_ = f'<a class="btn p" href="{APP3}{tail}">{text or ({"es": "Abrir en la app gratis", "de": "In der kostenlosen App öffnen"}.get(lang, "Open in the free app")) if tail else t["open"]}</a>'
    play = f'<a class="btn" href="{play_ref(medium or ("card" if id_ else "page"), campaign)}">{t["play"]}</a>' if PLAY_LIVE else f'<span class="soon">{t["soon"]}</span>'
    return f'<div class="acts">{open_}{play}<a class="ios" href="{G.APP_PATH[lang]}#iphone">{G.IOS_LINK[lang]}</a></div>'


HOME = {
    "en": dict(title="Toquebook: tech cards and kitchen tools for professional chefs", desc="Free app for professional kitchens: {n} tech cards you can scale, order lists for suppliers, food cost, HACCP logs, kitchen calculators and training for cooks. No ads, works offline.",
               h1="Tech cards and kitchen tools for professional chefs", all_calc="All calculators", sh_back="Back", sh_more="More screenshots", cw="tech cards", slogan="Every gram.<br>Every guest.<br><em>Yes, chef.</em>", guests="Guests", demo="Slide it: every gram follows. A real card from the app.", lead="Scale any recipe to your guests, get the order list for your supplier, train your team. Made by a working chef. Free, no ads, works offline.",
               s1="tech cards in grams", s2="collections", s3="kitchen tools", s4="training modules", what="What it does", bycoll="Tech cards by collection", all="All {n} collections",
               cta_h="Need tech cards for your own menu?", cta_p="Menu development, tech cards with food cost and allergens, kitchen launch and audit.",
               feats=[("Scale and order", "Set guests and portions, every gram follows. The order list groups products by section and supplier, with trim losses. PDF or CSV."),
                      ("Kitchen tools", "Food cost, yield, brines, doneness, sous-vide by thickness, baker's %, gels, pans, unit converter, thawing, shelf life and more."),
                      ("Allergens and HACCP", "14 allergens on every card, an allergen matrix with a QR for guests, temperature, cooling and delivery logs with a monthly PDF."),
                      ("Train the team", "Short lessons from knife skills to banquets, tests with certificates, a first-week plan for a new cook."),
                      ("Cook mode", "Big text, the screen stays on, tap a time in a step to start a timer."),
                      ("Holiday packs", "Before Christmas, New Year, Easter, Ramadan, Thanksgiving and other big holidays: festive tech cards, a menu and a prep timeline.")]),
    "es": dict(title="Toquebook: fichas técnicas y herramientas para chefs profesionales", desc="App gratuita para cocinas profesionales: {n} fichas técnicas escalables, listas de pedido para proveedores, escandallos, registros APPCC, calculadoras de cocina y formación. Sin anuncios, funciona sin conexión.",
               h1="Fichas técnicas y herramientas de cocina para chefs profesionales", all_calc="Todas las calculadoras", sh_back="Atrás", sh_more="Más capturas", cw="fichas técnicas", slogan="Cada gramo.<br>Cada comensal.<br><em>¡Oído, chef!</em>", guests="Comensales", demo="Desliza: todos los gramos se ajustan. Una ficha real de la app.", lead="Escala cualquier receta a tus comensales, obtén la lista de pedido para tu proveedor y forma a tu equipo. Hecha por un chef en activo. Gratis, sin anuncios, funciona sin conexión.",
               s1="fichas técnicas en gramos", s2="colecciones", s3="herramientas de cocina", s4="módulos de formación", what="Qué hace", bycoll="Fichas técnicas por colección", all="Las {n} colecciones",
               en_note="Las fichas técnicas están en inglés.", cta_h="¿Necesitas fichas técnicas para tu carta?", cta_p="Desarrollo de cartas, fichas técnicas con escandallo y alérgenos, apertura y auditoría de cocinas.",
               feats=[("Escalar y pedir", "Indica comensales y raciones y todos los gramos se ajustan. La lista de pedido agrupa productos por sección y proveedor, con mermas. PDF o CSV."),
                      ("Herramientas", "Escandallo, rendimiento, salmueras, puntos de cocción, sous-vide por grosor, porcentaje panadero, gelificantes, bandejas GN, conversor, descongelación, vida útil y más."),
                      ("Alérgenos y APPCC", "14 alérgenos en cada ficha, matriz de alérgenos con QR para clientes, registros de temperatura, enfriamiento y recepción con PDF mensual."),
                      ("Forma al equipo", "Lecciones cortas, de cortes a banquetes, tests con certificado y un plan para la primera semana de un nuevo cocinero."),
                      ("Modo cocina", "Letra grande, la pantalla no se apaga y un toque en un tiempo del paso inicia el temporizador."),
                      ("Packs festivos", "Antes de Navidad, Año Nuevo, Semana Santa, Ramadán, Acción de Gracias y otras grandes fiestas: fichas festivas, un menú y un plan de producción.")]),
    "de": dict(title="Toquebook: Rezepturen und Küchenwerkzeuge für Profiköche", desc="Kostenlose App für Profiküchen: {n} skalierbare Rezepturen, Bestelllisten für Lieferanten, Wareneinsatz, HACCP-Protokolle, Küchenrechner und Schulung. Ohne Werbung, funktioniert offline.",
               h1="Rezepturen und Küchenwerkzeuge für Profiköche", all_calc="Alle Rechner", sh_back="Zurück", sh_more="Mehr Bilder", cw="Rezepturen", slogan="Jedes Gramm.<br>Jeder Gast.<br><em>Ja, Chef!</em>", guests="Gäste", demo="Schieben: jedes Gramm passt sich an. Eine echte Rezeptur aus der App.", lead="Jedes Rezept auf deine Gäste skalieren, die Bestellliste für den Lieferanten erstellen, das Team schulen. Von einem aktiven Küchenchef. Kostenlos, ohne Werbung, funktioniert offline.",
               s1="Rezepturen in Gramm", s2="Sammlungen", s3="Küchenwerkzeuge", s4="Schulungsmodule", what="Was die App kann", bycoll="Rezepturen nach Sammlung", all="Alle {n} Sammlungen",
               en_note="Die Rezepturen sind auf Englisch.", cta_h="Rezepturen für deine eigene Karte?", cta_p="Menüentwicklung, Rezepturen mit Wareneinsatz und Allergenen, Küchenaufbau und Audit.",
               feats=[("Skalieren und bestellen", "Gäste und Portionen eingeben, alle Grammangaben passen sich an. Die Bestellliste gruppiert nach Bereich und Lieferant, inklusive Putzverlust. PDF oder CSV."),
                      ("Küchenwerkzeuge", "Wareneinsatz, Ausbeute, Laken, Garstufen, Sous-vide nach Dicke, Bäckerprozent, Geliermittel, GN-Behälter, Einheitenrechner, Auftauen, Haltbarkeit und mehr."),
                      ("Allergene und HACCP", "14 Allergene auf jeder Rezeptur, Allergenmatrix mit QR für Gäste, Temperatur-, Abkühl- und Wareneingangsprotokolle mit Monats-PDF."),
                      ("Team schulen", "Kurze Lektionen vom Messer bis zum Bankett, Tests mit Zertifikat und ein Plan für die erste Woche neuer Köche."),
                      ("Kochmodus", "Große Schrift, der Bildschirm bleibt an, ein Tipp auf eine Zeit im Arbeitsschritt startet den Timer."),
                      ("Feiertagspakete", "Vor Weihnachten, Silvester, Ostern, Ramadan, Thanksgiving und anderen großen Festen: festliche Rezepturen, ein Menü und ein Produktionsplan.")]),
}
BQ = {  # chef services: the banquet hall (item 19 of the Rive month)
    "en": dict(h="From 10 to 350 guests", p="Banquets for up to 350 guests were my daily work. Move the slider: the hall is laid table by table, and the order for the Bœuf bourguignon on the menu follows to the gram.",
               g="Guests", t="Round tables of 10", ing=["Beef chuck", "Dry red wine", "Button mushrooms"], alt="A banquet hall seen from above: a head table and round tables of ten",
               n="Grams from the {a}real tech card{b}: 10 portions of 300 g. In the app the whole menu becomes one order list."),
    "es": dict(h="De 10 a 350 comensales", p="Los banquetes de hasta 350 comensales eran mi trabajo diario. Mueve el control: el salón se monta mesa a mesa y el pedido del Bœuf bourguignon del menú se ajusta al gramo.",
               g="Comensales", t="Mesas redondas de 10", ing=["Aguja de ternera", "Vino tinto seco", "Champiñones"], alt="Un salón de banquetes visto desde arriba: mesa presidencial y mesas redondas de diez",
               n="Gramos de la {a}ficha técnica real{b}: 10 raciones de 300 g. En la app todo el menú se convierte en una sola lista de pedido."),
    "de": dict(h="Von 10 bis 350 Gästen", p="Bankette mit bis zu 350 Gästen waren mein Alltag. Schieb den Regler: der Saal wird Tisch für Tisch eingedeckt, und die Bestellung für das Bœuf bourguignon auf dem Menü folgt aufs Gramm.",
               g="Gäste", t="Runde Tische à 10", ing=["Rinderschulter", "Trockener Rotwein", "Champignons"], alt="Ein Bankettsaal von oben: Ehrentafel und runde Tische für je zehn Gäste",
               n="Gramm aus der {a}echten Rezeptur{b}: 10 Portionen à 300 g. In der App wird das ganze Menü zu einer Bestellliste."),
}
SERV = {
    "en": dict(title="Chef services: tech cards, menu development, kitchen launch | Toquebook", desc="A working chef turns your menu into professional tech cards with food cost, allergens and nutrition, develops new menus and sets up kitchens.",
               lead="I am a working chef and the author of Toquebook. I turn menus into professional tech cards, develop new menus and set up kitchens. Your team gets the cards in the app, ready to scale and cook.",
               pk=[("Tech cards for your menu", "from €15 per dish", ["Grams, batch yield and portion weight", "Method, storage and service temperatures", "14 allergens, nutrition, food cost", "PDF and in the Toquebook app for your team"], "A menu of 40 dishes: about €600–1,200."),
                   ("New menu", "from €1,500", ["Concept, dishes and testing", "Food cost and selling prices", "Tech cards and plating standards", "Training the brigade"], ""),
                   ("Kitchen launch or audit", "from €150 per day", ["HACCP logs and standards", "Prep lists, ordering, par levels", "Onboarding plan for new cooks", "Hotel, banquet and buffet operations"], "")],
               cta_h="Tell me about your kitchen", cta_p="What you cook, how many covers, what you need. I reply within two days.", btn="Write to me", note="Prices are a guide and depend on the scope. Work is done remotely or on site.",
               how_h="How it works", how=[("Brief", "You send the menu, covers, equipment and photos of how you plate today."), ("Draft", "Tech cards in grams with yields, method, storage, allergens and food cost, within 5–10 days for 40 dishes."), ("Kitchen test", "Your team cooks from the cards; I adjust grams, timings and plating from your notes."), ("Handover", "Final PDFs and the cards in the Toquebook app, ready to scale for any number of guests.")],
               sam_h="See a real tech card", sam_p="Every card you get looks like the ones in the app: open one and scale it, or download a PDF sample.", sam_a="Open a tech card", sam_pdf="Download a PDF sample",
               faq_h="Questions", faq=[("Do you copy recipes?", "No. The cards are written for your kitchen and your equipment; texts are original."), ("Who owns the tech cards?", "You do. The cards and PDFs are yours to use and change."), ("Which languages?", "English, Spanish or German for the cards; we talk in English."), ("Do I have to use the app?", "No. You always get the PDFs; the app is a free extra for the team.")]),
    "es": dict(title="Servicios de chef: fichas técnicas, desarrollo de cartas, apertura de cocinas | Toquebook", desc="Un chef en activo convierte tu carta en fichas técnicas profesionales con escandallo, alérgenos y nutrición, desarrolla cartas nuevas y pone en marcha cocinas.",
               lead="Soy chef en activo y autor de Toquebook. Convierto cartas en fichas técnicas profesionales, desarrollo cartas nuevas y pongo en marcha cocinas. Tu equipo recibe las fichas en la app, listas para escalar y cocinar.",
               pk=[("Fichas técnicas de tu carta", "desde 15 € por plato", ["Gramos, rendimiento y peso por ración", "Elaboración, conservación y temperaturas de servicio", "14 alérgenos, nutrición, escandallo", "PDF y en la app Toquebook para tu equipo"], "Una carta de 40 platos: unos 600–1.200 €."),
                   ("Carta nueva", "desde 1.500 €", ["Concepto, platos y pruebas", "Escandallo y precios de venta", "Fichas técnicas y estándares de emplatado", "Formación de la brigada"], ""),
                   ("Apertura o auditoría de cocina", "desde 150 € por día", ["Registros APPCC y estándares", "Listas de producción, pedidos, stock mínimo", "Plan de incorporación para cocineros nuevos", "Hotel, banquetes y bufé"], "")],
               cta_h="Cuéntame sobre tu cocina", cta_p="Qué cocinas, cuántos cubiertos, qué necesitas. Respondo en dos días.", btn="Escríbeme", note="Los precios son orientativos y dependen del alcance. Trabajo en remoto o en tu cocina.",
               how_h="Cómo trabajo", how=[("Briefing", "Me envías la carta, los cubiertos, el equipamiento y fotos de cómo emplatas hoy."), ("Borrador", "Fichas técnicas en gramos con rendimientos, elaboración, conservación, alérgenos y escandallo, en 5–10 días para 40 platos."), ("Prueba en cocina", "Tu equipo cocina con las fichas; ajusto gramos, tiempos y emplatado según vuestras notas."), ("Entrega", "PDF finales y las fichas en la app Toquebook, listas para escalar a cualquier número de comensales.")],
               sam_h="Mira una ficha técnica real", sam_p="Cada ficha que recibes es como las de la app: abre una y escálala, o descarga un PDF de muestra.", sam_a="Abrir una ficha técnica", sam_pdf="Descargar PDF de muestra",
               faq_h="Preguntas", faq=[("¿Copias recetas?", "No. Las fichas se escriben para tu cocina y tu equipamiento; los textos son originales."), ("¿De quién son las fichas?", "Tuyas. Las fichas y los PDF son tuyos para usar y cambiar."), ("¿En qué idiomas?", "Fichas en inglés, español o alemán; hablamos en inglés o español."), ("¿Tengo que usar la app?", "No. Siempre recibes los PDF; la app es un extra gratuito para el equipo.")]),
    "de": dict(title="Koch-Service: Rezepturen, Menüentwicklung, Küchenaufbau | Toquebook", desc="Ein aktiver Küchenchef macht aus deiner Karte professionelle Rezepturen mit Wareneinsatz, Allergenen und Nährwerten, entwickelt neue Menüs und baut Küchen auf.",
               lead="Ich bin aktiver Küchenchef und Autor von Toquebook. Ich mache aus Speisekarten professionelle Rezepturen, entwickle neue Menüs und baue Küchen auf. Dein Team bekommt die Rezepturen in der App, bereit zum Skalieren und Kochen.",
               pk=[("Rezepturen für deine Karte", "ab 15 € pro Gericht", ["Gramm, Ausbeute und Portionsgewicht", "Zubereitung, Lagerung und Ausgabetemperaturen", "14 Allergene, Nährwerte, Wareneinsatz", "PDF und in der Toquebook-App für dein Team"], "Eine Karte mit 40 Gerichten: etwa 600–1.200 €."),
                   ("Neues Menü", "ab 1.500 €", ["Konzept, Gerichte und Probekochen", "Wareneinsatz und Verkaufspreise", "Rezepturen und Anrichtestandards", "Schulung der Brigade"], ""),
                   ("Küchenaufbau oder Audit", "ab 150 € pro Tag", ["HACCP-Protokolle und Standards", "Mise-en-place-Listen, Bestellung, Mindestbestände", "Einarbeitungsplan für neue Köche", "Hotel, Bankett und Buffet"], "")],
               cta_h="Erzähl mir von deiner Küche", cta_p="Was du kochst, wie viele Gedecke, was du brauchst. Ich antworte innerhalb von zwei Tagen.", btn="Schreib mir", note="Die Preise sind Richtwerte und hängen vom Umfang ab. Arbeit remote oder vor Ort.",
               how_h="So arbeite ich", how=[("Briefing", "Du schickst Karte, Gedeckzahl, Ausstattung und Fotos, wie ihr heute anrichtet."), ("Entwurf", "Rezepturen in Gramm mit Ausbeute, Zubereitung, Lagerung, Allergenen und Wareneinsatz, in 5–10 Tagen für 40 Gerichte."), ("Probekochen", "Dein Team kocht nach den Rezepturen; ich passe Gramm, Zeiten und Anrichten nach euren Notizen an."), ("Übergabe", "Fertige PDFs und die Rezepturen in der Toquebook-App, skalierbar für jede Gästezahl.")],
               sam_h="Sieh dir eine echte Rezeptur an", sam_p="Jede Rezeptur sieht aus wie die in der App: öffne eine und skaliere sie oder lade ein PDF-Beispiel.", sam_a="Rezeptur öffnen", sam_pdf="PDF-Beispiel laden",
               faq_h="Fragen", faq=[("Kopierst du Rezepte?", "Nein. Die Rezepturen werden für deine Küche und Ausstattung geschrieben; die Texte sind eigene."), ("Wem gehören die Rezepturen?", "Dir. Rezepturen und PDFs gehören dir zum Nutzen und Ändern."), ("Welche Sprachen?", "Rezepturen auf Englisch, Spanisch oder Deutsch; wir sprechen Englisch."), ("Muss ich die App nutzen?", "Nein. Du bekommst immer die PDFs; die App ist ein kostenloses Extra fürs Team.")]),
}


ABOUT = {  # text only; testimonials will come later from app reviews
    "en": dict(title="About the author | Toquebook", desc="Toquebook is made by a working chef with 10 years in hotel, banquet and restaurant kitchens: tech cards and tools he uses on his own shifts.",
               p=["I am a working chef with 10 years in professional kitchens, most of them in hotels: banquets of up to 350 guests, breakfast and dinner buffets, à la carte service and themed nights.",
                  "In every kitchen I saw the same problem. Recipes lived in notebooks, old Excel files and in the heads of two or three people. When the order for a banquet changed from 80 to 140 guests, someone recalculated everything by hand, and the order to the supplier was a guess.",
                  "I built Toquebook to fix that for my own shifts first: tech cards in grams that scale to any number of guests, an order list for the supplier, allergens on every card, HACCP logs and short lessons for new cooks.",
                  "Every tech card is written in the format I use at work: batch yield and portion weight, method with temperatures and times, storage, the 14 allergens and nutrition. The texts are our own, not copied from books or websites.",
                  "The app is free for cooks, without ads, and works offline. If your kitchen needs tech cards for its own menu, a new menu or help with a kitchen launch, see the chef services page or write to me."],
               btn="Write to me", std_h="How every tech card is made",
               std=["Batch for a real kitchen: usually 10 portions or more, everything in grams, with a yield line for each component", "Method with temperatures, times and core temperatures; cooling, storage and reheating rules", "The 14 EU allergens with their source, vegetarian and vegan marks, nutrition per portion and per 100 g", "Written from kitchen practice, then checked by a script on every update: missing steps, impossible nutrition, allergen gaps"]),
    "es": dict(title="Sobre el autor | Toquebook", desc="Toquebook lo hace un chef en activo con 10 años en cocinas de hotel, banquetes y restaurante: fichas técnicas y herramientas que usa en sus propios turnos.",
               p=["Soy chef en activo con 10 años en cocinas profesionales, la mayoría en hoteles: banquetes de hasta 350 comensales, bufés de desayuno y cena, servicio a la carta y noches temáticas.",
                  "En todas las cocinas vi el mismo problema. Las recetas vivían en libretas, en viejos archivos de Excel y en la cabeza de dos o tres personas. Cuando un banquete pasaba de 80 a 140 comensales, alguien lo recalculaba todo a mano y el pedido al proveedor se hacía a ojo.",
                  "Creé Toquebook para resolverlo, primero en mis propios turnos: fichas técnicas en gramos que se escalan a cualquier número de comensales, una lista de pedido para el proveedor, alérgenos en cada ficha, registros APPCC y lecciones cortas para cocineros nuevos.",
                  "Cada ficha técnica sigue el formato que uso en el trabajo: rendimiento y peso por ración, elaboración con temperaturas y tiempos, conservación, los 14 alérgenos y la información nutricional. Los textos son nuestros, no copiados de libros ni de webs.",
                  "La app es gratuita para cocineros, sin anuncios, y funciona sin conexión. Si tu cocina necesita fichas técnicas de su propia carta, una carta nueva o ayuda para poner en marcha una cocina, mira la página de servicios de chef o escríbeme."],
               btn="Escríbeme", std_h="Cómo se hace cada ficha técnica",
               std=["Tanda para una cocina real: normalmente 10 raciones o más, todo en gramos, con rendimiento de cada componente", "Elaboración con temperaturas, tiempos y temperaturas en el centro; reglas de enfriado, conservación y regeneración", "Los 14 alérgenos de la UE con su origen, marcas vegetariano y vegano, nutrición por ración y por 100 g", "Escrita desde la práctica de cocina y revisada por un script en cada actualización: pasos que faltan, nutrición imposible, alérgenos"]),
    "de": dict(title="Über den Autor | Toquebook", desc="Toquebook stammt von einem aktiven Küchenchef mit 10 Jahren in Hotel-, Bankett- und Restaurantküchen: Rezepturen und Werkzeuge, die er in seinen eigenen Schichten nutzt.",
               p=["Ich bin aktiver Koch mit 10 Jahren in Profiküchen, die meisten davon in Hotels: Bankette mit bis zu 350 Gästen, Frühstücks- und Abendbuffets, À-la-carte-Service und Themenabende.",
                  "In jeder Küche sah ich dasselbe Problem. Rezepte lagen in Notizbüchern, alten Excel-Dateien und in den Köpfen von zwei oder drei Leuten. Wenn ein Bankett von 80 auf 140 Gäste wuchs, rechnete jemand alles von Hand um, und die Bestellung beim Lieferanten war geschätzt.",
                  "Ich habe Toquebook gebaut, um das zuerst in meinen eigenen Schichten zu lösen: Rezepturen in Gramm, die sich auf jede Gästezahl skalieren lassen, eine Bestellliste für den Lieferanten, Allergene auf jeder Rezeptur, HACCP-Protokolle und kurze Lektionen für neue Köche.",
                  "Jede Rezeptur folgt dem Format, das ich in der Küche nutze: Ausbeute und Portionsgewicht, Zubereitung mit Temperaturen und Zeiten, Lagerung, die 14 Allergene und Nährwerte. Die Texte sind unsere eigenen, nicht aus Büchern oder Websites kopiert.",
                  "Die App ist für Köche kostenlos, ohne Werbung, und funktioniert offline. Wenn deine Küche Rezepturen für die eigene Karte, ein neues Menü oder Hilfe beim Küchenaufbau braucht, sieh dir den Koch-Service an oder schreib mir."],
               btn="Schreib mir", std_h="So entsteht jede Rezeptur",
               std=["Charge für eine echte Küche: meist ab 10 Portionen, alles in Gramm, mit Ausbeute für jede Komponente", "Zubereitung mit Temperaturen, Zeiten und Kerntemperaturen; Regeln für Abkühlen, Lagern und Regenerieren", "Die 14 EU-Allergene mit Quelle, vegetarisch und vegan markiert, Nährwerte pro Portion und pro 100 g", "Aus der Küchenpraxis geschrieben und bei jedem Update per Skript geprüft: fehlende Schritte, unmögliche Nährwerte, Allergenlücken"]),
}


# A card listed in a collection through "also" (10.12.2026) is grouped by that collection's own sections, not by the
# section of its home collection: 230 vegetarian mains from 60 collections would otherwise make ~170 one-card groups.
ALSO_OTHER = "From other collections"
VEG_GROUPS = [  # Vegetarian Mains' own sections, first match wins
    ("Pasta, Risotto & Dumplings", r"pasta|macaroni|mac and cheese|risotto|gnocchi|gnudi|ravioli|tortell|agnolotti|noodle|dumpling|spaghetti|linguine|penne|tagliatell|tajarin|fettuccine|pappardelle|orecchiette|orzo|kasnudeln|schlutzkrapfen|pierogi|varenyky|momo|gyoza|mezzelune|mandilli|testaroli|corzetti|trofie|pici|udon|soba|ramen|kongguksu|khinkali|manti|spätzle|spaetzle|knödel|nockerl|strangolapreti|ciceri e tria"),
    ("Bakes, Pies & Pastry", r"bake|baked|\bpie\b|pastry|wellington|\btart\b|tarte|quiche|gratin|moussaka|lasagn|cannelloni|strudel|b[oö]rek|burek|banitsa|parmigiana|pizza|galette|crumble|furna|štrukli|strukli|spanakopita|pastilla|tortilla|frittata|souffl|stuffed|gemista|dolma|sarmi"),
    ("Stews, Curries & Grains", r"stew|curry|\bdal\b|dhal|daal|tagine|chilli|chili|masala|\bwat\b|korma|biryani|pilaf|pilau|plov|polo\b|couscous|bowl|rice|\boriz|grain|bean|lentil|chickpea|goulash|ragù|ragu|ragout|sabzi|kuzhambu|khichdi|feijoada|bourguignon|stroganoff|ladera|giouvetsi|risi|mapo|kung pao|stir-fry|bibimbap|keema|paneer|tofu|tempeh|seitan|kik|shiro|ajapsandali|türlü|turlu|undhiyu|baingan|aloo|gobi|matar|palak|kofta"),
]
def also_group(fname, fi, b):
    if b[2] == fi: return b[3] or ""
    if fname == "Vegetarian Mains":
        n = b[1].split(" · ")[0].lower() + " " + b[1].lower()
        for g, rx in VEG_GROUPS:
            if re.search(rx, n): return g
        return "Plated"
    return ALSO_OTHER
# dish collections hold a curated pick; the whole library of that course is one filtered search away
DISH_SEARCH = {"Breakfast": ("0", "breakfast dishes"), "Starters": ("1", "starters"), "Salads": ("2", "salads"), "Soups": ("3", "soups"),
               "Main Courses": ("4", "main courses"), "Vegetarian Mains": ("4&d=1", "vegetarian and vegan main courses"), "Sides": ("5", "sides"),
               "Sauces": ("6", "sauces and dressings"), "Stocks, Fonds & Consommés": ("7", "bases and stocks"), "Desserts": ("8", "desserts"),
               "Bakery & Bread": ("9", "bread and bakery cards"), "Drinks": ("10", "drinks")}
LIB_N = {}  # filled in main(): search query -> number of English cards it finds
def lib_link(fname, lang):
    if lang != "en" or fname not in DISH_SEARCH: return ""
    q, what = DISH_SEARCH[fname]; n = LIB_N.get(q, 0)
    return f'<p class="note libn">This collection is a selection. All {n:,} {what} in the library: <a href="/search/?c={q}">search with filters</a> (allergens, diet, cuisine, kcal).</p>' if n else ""


KEEP_SAMPLE = {"0c385889", "d6c7599a"}  # cards the home and services pages link to


NOT_ADJ = {"Hot Pot, Shabu-Shabu & Table Cooking", "Sushi & Japanese Counter"}  # "... recipes" does not read well after these


# the dishes a reader knows a cuisine by, as links under its heading (short card names; a renamed card just drops out)
KNOWN = {
    "Adriatic & Balkan": ["Banitsa with Sirene", "Leskovački Ćevapi", "Sarma od Kiselog Kupusa", "Burek sa Mesom", "Ajvar"],
    "African": ["Nigerian Party Jollof Rice", "Doro Wat", "Injera", "Bobotie", "Nyama Choma"],
    "Alpine": ["Cheese Fondue", "Tartiflette", "Älplermagronen", "Tiroler Gröstl", "Kaiserschmarrn"],
    "American Diner & Southern": ["Chicken & Andouille Gumbo", "Southern Buttermilk Fried Chicken", "Diner Meatloaf"],
    "Caribbean": ["Jamaican Curry Goat", "Jamaican Rice & Peas", "Trinidad Callaloo"],
    "Eastern European": ["Zelenyi Borshch", "Pierogi Ruskie", "Bigos", "Pelmeni", "Kotlety po-Kyivsky"],
    "French": ["Bœuf Bourguignon", "Coq au Vin", "Blanquette de Veau", "Cassoulet de Castelnaudary", "Ratatouille Niçoise"],
    "Georgian & Caucasus": ["Khachapuri Adjaruli", "Khinkali Kalakuri", "Chakhokhbili", "Satsivi", "Kharcho"],
    "Greek": ["Moussaka", "Pastitsio", "Spanakopita", "Lamb Kleftiko", "Tzatziki", "Galaktoboureko"],
    "Indian": ["Rogan Josh", "Chana Masala", "Naan"],
    "Italian": ["Ossobuco alla Milanese", "Risotto alla Milanese", "Vitello Tonnato", "Tiramisù"],
    "Latin American": ["Ceviche Clásico", "Lomo Saltado", "Cochinita Pibil", "Pollo en Mole Poblano", "Feijoada"],
    "Middle Eastern": ["Hummus", "Falafel with Tahini Sauce", "Tabbouleh", "Shakshuka", "Chicken Shawarma with Garlic Sauce"],
    "Nordic": ["Smørrebrød", "Janssons Frestelse", "Frikadeller", "Kanelbullar"],
    "North African": ["Lamb Tagine", "Couscous Royal", "Chicken Pastilla", "Koshari"],
    "Pan-Asian": ["Phở Bò", "Bibimbap", "Tom Yum Goong", "Okonomiyaki"],
    "Portuguese": ["Bacalhau à Brás", "Caldo Verde", "Arroz de Marisco", "Francesinha", "Cataplana de Marisco"],
    "Spanish & Tapas": ["Paella Valenciana", "Gambas al Ajillo", "Patatas Bravas", "Croquetas de Jamón", "Gazpacho Andaluz"],
}


def cuisine_intro(fn, lst, groups, url_of):
    """Heading and first lines (HTML) of a national cuisine: what is inside, by section, and the dishes it is known for.
    AI search shows the text around the heading, and "Greek" alone does not say that these are recipes."""
    secs = sorted(((len(v), sec_en(g)) for g, v in groups.items() if g and g != ALSO_OTHER), key=lambda x: (-x[0], x[1]))[:5]
    inside = ": " + ("; " if any("," in g for _, g in secs) else ", ").join(f"{e(g)} ({n})" for n, g in secs) if len(secs) > 2 else ""
    at = {}
    for b in sorted(lst, key=lambda b: (b[0] in NO_DEMAND, POP.get(b[0], 9999))): at.setdefault(short(b[1]), b[0])
    dishes = [f'<a href="{url_of(at[d], "en")}">{e(d)}</a>' for d in KNOWN.get(fn, []) if d in at]
    known = f' Among them: {", ".join(dishes)}.' if len(dishes) > 2 else ""
    return e(fn) + " recipes", (f"{len(lst)} {e(fn)} recipes for professional kitchens, in grams{inside}.{known} "
                                "Each has the batch yield, a numbered method, allergens and nutrition, and scales to any number of portions.")


def main():
    if os.path.isdir(OUT): shutil.rmtree(OUT)
    os.makedirs(OUT)
    idx = json.load(open(os.path.join(ROOT, "index.json"), encoding="utf-8"))
    card_dates()
    folders, rows = idx["folders"], idx["r"]
    icons = {**folder_icons(), **{fn: LK.ART["folders"][fs] for fn, fs in folders if LK.ART["folders"].get(fs)}}
    details = {}
    for fname, fslug in folders:
        p = os.path.join(ROOT, "r", fslug + ".json")
        if os.path.exists(p): details.update(json.load(open(p, encoding="utf-8")))

    # static assets
    for sub_ in ("dish", "tool"):
        os.makedirs(os.path.join(OUT, "img", sub_))
        for f in os.listdir(os.path.join(ROOT, ENG, sub_)):
            shutil.copy(os.path.join(ROOT, ENG, sub_, f), os.path.join(OUT, "img", sub_, f))
            IMGV[f"/img/{sub_}/{f}"] = hashlib.md5(open(os.path.join(ROOT, ENG, sub_, f), "rb").read()).hexdigest()[:8]
    PS.big_pictures(ROOT, OUT)
    shutil.copytree(os.path.join(ROOT, "tools/site-data/rich"), os.path.join(OUT, "img", "rich"))  # Recipe JSON-LD pictures (tools/rich_images.py)
    for n in home_art.build(ROOT, OUT): IMGV[f"/img/dish/{n}.webp"] = hashlib.md5(open(os.path.join(OUT, "img/dish", n + ".webp"), "rb").read()).hexdigest()[:8]
    for f in os.listdir(os.path.join(OUT, "img/big")): IMGV["/img/big/" + f] = hashlib.md5(open(os.path.join(OUT, "img/big", f), "rb").read()).hexdigest()[:8]
    shutil.copy(os.path.join(ROOT, "icon-192.png"), os.path.join(OUT, "img/icon-192.png"))
    shutil.copy(os.path.join(ROOT, "tools/site-data/toquebook-tech-card-sample.pdf"), os.path.join(OUT, "img/toquebook-tech-card-sample.pdf"))
    shutil.copy(os.path.join(ROOT, "tools/fuego/banquet-hall.webp"), os.path.join(OUT, "img/banquet-hall.webp"))  # the hall before Rive draws it
    # Android App Links: tech card pages on toquebook.app open in the app
    shutil.copytree(os.path.join(ROOT, ".well-known"), os.path.join(OUT, ".well-known"), dirs_exist_ok=True)
    # the Gmail signature GIF: a lasting address for it (https://toquebook.app/img/signature/...), not a raw link to a branch
    shutil.copytree(os.path.join(ROOT, "store/signature"), os.path.join(OUT, "img", "signature"), dirs_exist_ok=True)
    shutil.copy(os.path.join(ROOT, "store/feature-graphic-1024x500-v3.png"), os.path.join(OUT, "img/feature.png"))
    shutil.copy(os.path.join(ROOT, "tools/site-data/promo-poster.webp"), os.path.join(OUT, "img/promo-poster.webp"))
    shutil.copytree(os.path.join(ROOT, "tools/site-data/app"), os.path.join(OUT, "img/app"))  # made by tools/site_app_shots.mjs
    os.makedirs(os.path.join(OUT, "fonts"))
    for f in ("jetbrains-mono-700.woff2", "ibm-plex-sans-latin-wdth.woff2", "ibm-plex-sans-latin-ext-wdth.woff2", "ibm-plex-sans-cyrillic-wdth.woff2", "LICENSE.txt"): shutil.copy(os.path.join(ROOT, "app/public/fonts", f), os.path.join(OUT, "fonts", f))
    shutil.copy(os.path.join(ROOT, "tools/site-data/fonts/inter-latin-ext-wght-normal.woff2"), os.path.join(OUT, "fonts"))  # Vietnamese letters only (Plex has none)
    for f in LK.FONTS: shutil.copy(os.path.join(ROOT, "tools/site-data/fonts", f), os.path.join(OUT, "fonts", f))  # heading font of the new look
    try: from PIL import Image
    except ImportError: Image = None  # CI check without Pillow
    # favicon.ico and apple-touch-icon.png at the root, where browsers and iOS look for them without asking
    if Image:
        ic = Image.open(os.path.join(ROOT, "icon-512.png")).convert("RGBA")
        ic.save(os.path.join(OUT, "favicon.ico"), sizes=[(16, 16), (32, 32), (48, 48)])
        ic.convert("RGB").resize((180, 180), Image.LANCZOS).save(os.path.join(OUT, "apple-touch-icon.png"), optimize=True)
    # Fuego: the Rive runtime (tools/fuego/rive.min.js, MIT) and the same WASM and .riv the app ships in v3/assets
    os.makedirs(os.path.join(OUT, "fuego"))
    for src, dst in (("tools/fuego/rive.min.js", "rive.js"), ("tools/fuego/fuego.webp", "fuego.webp"), ("tools/fuego/fuego-200.webp", "fuego-200.webp"), ("tools/fuego/fuego-mini.webp", "mini.webp"), ("tools/fuego/LICENSE.txt", "LICENSE.txt")):
        shutil.copy(os.path.join(ROOT, src), os.path.join(OUT, "fuego", dst))
    for f in os.listdir(os.path.join(ROOT, "v3/assets")):
        if re.match(r"rive-[\w-]+\.wasm$", f): shutil.copy(os.path.join(ROOT, "v3/assets", f), os.path.join(OUT, "fuego/rive.wasm"))
    # the site has its own Fuego file: the app's one plus the holiday outfits and the scripted embers (tools/fuego/README.md)
    shutil.copy(os.path.join(ROOT, "tools/fuego/fuego.riv"), os.path.join(OUT, "fuego/fuego.riv"))
    shutil.copy(os.path.join(ROOT, "tools/fuego/site.riv"), os.path.join(OUT, "fuego/site.riv"))
    h = lambda b: hashlib.md5(b).hexdigest()[:8]
    fjs = open(os.path.join(ROOT, "tools/fuego/f.js"), encoding="utf-8").read()
    ujs = open(os.path.join(ROOT, "tools/fuego/ui.js"), encoding="utf-8").read()
    for n in ("rive.js", "rive.wasm", "fuego.riv", "site.riv"):  # the loaders ask for exactly these versions
        v = f'"/fuego/{n}?v={h(open(os.path.join(OUT, "fuego", n), "rb").read())}"'
        fjs = fjs.replace(f'"/fuego/{n}"', v); ujs = ujs.replace(f'"/fuego/{n}"', v)
    outfits = sorted([s["from"], s["to"], OUTFIT[k], max(c[1] for c in s["count"])] for s in PACKS for k in [re.sub(r"-\d{4}$", "", s["id"])] if k in OUTFIT and s.get("count"))
    fjs = fjs.replace("/*SEASONS*/[]", json.dumps(outfits, separators=(",", ":")))
    open(os.path.join(OUT, "fuego/f.js"), "w", encoding="utf-8").write(fjs)
    open(os.path.join(OUT, "fuego/ui.js"), "w", encoding="utf-8").write(ujs)
    V["fuego"] = h(fjs.encode()); V["ui"] = h(ujs.encode())
    css_all = P.gate_hover(CSS.strip() + X.EXTRA_CSS + NEW_CSS + G.SEARCH_CSS + P.POLISH_CSS + HQ_CSS + P.FD_CSS + LK.LOOK_CSS + SE.CSS + SE.HR.CSS + SE.SK.CSS + KW.CSS) + PS.read("pass.css")
    css_all = re.sub(r"\bPlex,(?=Inter|sans-serif|system-ui)", "Plex,PlexF,PlexG,", css_all)  # the stand-in for Plex, see the end of pass.css
    css_all = re.sub(r"\n+", "", re.sub(r"/\*.*?\*/", "", css_all, flags=re.S))  # comments stay in the sources: a tenth of the file on the wire
    open(os.path.join(OUT, "s.css"), "w").write(css_all)
    open(os.path.join(OUT, "s.js"), "w").write(SCALE_JS)
    open(os.path.join(OUT, "sw.js"), "w").write(G.SW_JS)
    V["css"] = h(css_all.encode())  # the whole written file: polish/search CSS changes used to keep the old ?v= (phones kept the old file)
    V["js"] = h(SCALE_JS.encode())

    # from the app's own rules (tools/card_extras.mjs): the ingredients of each step and the cards that are close
    EX = dict(u={}, h={}, s={}, k={})
    try: EX = json.loads(subprocess.run(["node", "--no-warnings", os.path.join(ROOT, "tools/card_extras.mjs")], capture_output=True, check=True, text=True).stdout)
    except (OSError, subprocess.CalledProcessError) as x:
        if os.environ.get("CI"): raise
        print("card_extras.mjs did not run (Node 22.18+ needed): no amounts under the steps, no close cards", x)
    du = lambda use, i: f' data-u="{",".join(map(str, use[i]))}"' if i < len(use) and use[i] else ""

    urls, by_folder = ["/", "/recipes/", "/services/"], {}
    recipe_url = {}
    for a in rows:
        if folders[a[2]][0] in SKIP_FOLDERS or a[0] not in details: continue
        s = slug(short(a[1])) + "-" + a[0]
        recipe_url[a[0]] = f"/r/{s}/"
        by_folder.setdefault(a[2], []).append(a)
        for x in a[9] or []: by_folder.setdefault(x, []).append(a)

    # Spanish tech cards: tools/site-data/es/<collection>.json (text) + ing.json (ingredient names) + collections.json
    esd = os.path.join(ROOT, "tools/site-data/es")
    ES, ING, ESF = {}, {}, {}
    if os.path.isdir(esd):
        for f in sorted(os.listdir(esd)):
            if f in ("titles.json", "notes.json"): continue  # made for the app by tools/build_es_names.py
            dd = json.load(open(os.path.join(esd, f), encoding="utf-8"))
            if f == "ing.json": ING = dd
            elif f == "collections.json": ESF = dd
            else: ES.update({k: v for k, v in dd.items() if k in recipe_url})
        import build_es_names
        ING = build_es_names.names()  # ing.json and es_names.txt, the same names as in the app
    # a Spanish name reads "Dish · what it is · Salsa fresca": the parts are shown joined by commas, so the third one starts in lower case
    # unless the cards write the word with a capital inside a sentence (Navidad, Yucatán)
    tx_ = json.dumps(list(ES.values()), ensure_ascii=False)
    lo_, up_ = Counter(re.findall(r"(?<!\w)[a-zà-ÿ][\w'-]*", tx_)), Counter(w.lower() for w in re.findall(r"(?<=[a-zà-ÿ,] )[A-ZÀ-Ý][\w'-]*", tx_))
    for tx in ES.values():
        ps_ = tx["n"].split(" · ")
        for i, p_ in enumerate(ps_[2:], 2):
            w_ = re.match(r"[\w'-]*", p_).group(0).lower()
            if lo_[w_] > up_[w_]: ps_[i] = p_[:1].lower() + p_[1:]
        tx["N"], tx["n"] = tx["n"], " · ".join(ps_)  # N = as written, for the page title
    es_url = {rid: f"/es/r/{slug(short(tx['n']))}-{rid}/" for rid, tx in ES.items()}

    def nlab(b, lang):  # "10 portions"; a one-batch card shows its yield ("≈ 150 g", "1 drink") instead of "1 portions"
        R = RW[lang]; n = b[4] or 1
        if n > 1: return f"{n} {R['portions']}"
        y = ((ES.get(b[0]) or {}).get("yl") if lang == "es" else None) or (details.get(b[0]) or {}).get("yl") or ""
        y = re.sub(r"^\s*(Yield|Rendimiento)\s*:\s*", "", y.split(" · ")[0]).strip()
        return y if 0 < len(y) <= 28 else R["batch"]

    def url_of(rid, lang): return es_url[rid] if lang == "es" else recipe_url[rid]
    BYID = {a[0]: a for a in rows if a[0] in recipe_url}
    def fname_of(fi, lang): return ESF.get(folders[fi][1], folders[fi][0]) if lang == "es" else folders[fi][0]
    # a few collection ids lost their accented letters ("asian-p-tisserie"): the site uses a clean address, the app keeps the id
    csl = {}
    for fname_, fslug_ in folders:
        clean = slug(fname_)
        csl[fslug_] = clean
    LK.ART["folders"].update({csl[k]: v for k, v in list(LK.ART["folders"].items()) if k in csl})  # some addresses are shorter than the file name of the collection
    def cpath(fi, lang): return ("/es" if lang == "es" else "") + f"/c/{csl[folders[fi][1]]}/"
    def name_of(a, lang): return ES[a[0]]["n"] if lang == "es" else a[1]

    # h.js: search, menu panels (their collection links need the addresses above), statistics; home.js: the first screen
    fidx = {f[0]: k for k, f in enumerate(folders)}
    def coll_link(name, lang):
        fi = fidx.get(name)
        if fi is None or not by_folder.get(fi) or (lang == "es" and folders[fi][1] not in ESF): return None
        return re.sub(r"\s*\(.*\)$", "", fname_of(fi, lang)), cpath(fi, lang)
    for f_, k_, js_ in (("h.js", "h", PS.read("find.js") + PS.nav_js(coll_link) + G.OBS_JS + G.GOAL_JS), ("home.js", "home", PS.read("home.js")), ("us.js", "us", PS.us_js()), ("cook.js", "cook", PS.cook_js(h(PS.us_js().encode()))), ("saved.js", "saved", PS.read("saved.js")), ("quiz.js", "quiz", PS.read("quiz.js")), ("plan.js", "plan", PS.read("plan.js")), ("year.js", "year", PS.read("year.js")), ("list.js", "list", PS.read("list.js"))):
        open(os.path.join(OUT, f_), "w", encoding="utf-8").write(js_); V[k_] = h(js_.encode())

    TCOUNT = {}
    for lg in ("en", "es"):
        cnt = {}
        for a_ in rows:
            if lg == "es" and a_[0] not in ES: continue
            k = short(ES[a_[0]]["n"] if lg == "es" else a_[1])
            cnt[k] = cnt.get(k, 0) + 1
        TCOUNT[lg] = cnt
    FULL = {}
    for a_ in rows: FULL[a_[1]] = FULL.get(a_[1], 0) + 1

    def step_name(z):
        # short summary of a step for HowToStep.name: its first clause, at most 10 words
        w = re.split(r"[;.:]\s", z.strip(), maxsplit=1)[0].rstrip(".;:").split()
        return " ".join(w[:10]) + ("…" if len(w) > 10 else "")

    SEEN.update(en=set(), es=set(), de=set())
    def dupnames(lst, lang):  # 12: names that occur twice in one list (Burrata ×5 in the library)
        c = {}
        for b in lst: k = short(name_of(b, lang)).lower(); c[k] = c.get(k, 0) + 1
        return {k for k, v in c.items() if v > 1}

    def dsub(b, lang, dn):  # "Burrata · Heirloom Tomatoes, Basil Oil · 10 portions": the descriptor tells two cards apart
        if short(name_of(b, lang)).lower() not in dn: return ""
        d_ = split_name(name_of(b, lang))[1]
        return (e(d_[:48].rsplit(" ", 1)[0] + "…" if len(d_) > 50 else d_).replace(" · ", ", ") + "<br>") if d_ else ""

    def pcs(h, lang):  # "Magronen · 10 portions": the number is a span the portions field updates
        return re.sub(r"\b(\d+)\s+(portions?|raciones|ración)\b", lambda m: f'<span class="pc" data-n="{m[1]}">{m[1]}</span> {portions_word(m[1], lang)}', h)

    PICS = {}
    def pic_of(a):
        if a[0] not in PICS: PICS[a[0]] = LK.ART["cards"].get(a[0]) or LK.dish_pic(*split_name(a[1]), folders[a[2]][0], a[10], idx["products"], a[11], icons)
        return PICS[a[0]]

    NI_ = noindex_cards([a for a in rows if a[0] in recipe_url], details)  # no links from a card to second copies
    wanted = {n for l in KNOWN.values() for n in l}
    def fame(a):
        """Lower = better known: the name of the dish (app/src/core/known.ts), then the cards Google shows."""
        return 1000 - 200 * max(EX["k"].get(a[0], 0), 4 if short(a[1]) in wanted else 0) - (150 - POP[a[0]] // 4 if a[0] in POP else 0) + (60 if a[0] in NO_DEMAND else 0)
    def recipe_page(a, lang):
        rid, name, fi, sub, N, pg, pu, algs, kcal, also, lines, diet = a[:12]
        R = RW[lang]; tx = ES.get(rid) if lang == "es" else None
        tg = a[12] if len(a) > 12 else [-1, -1, -1]
        d = details[rid]
        t, s_ = split_name(tx["n"] if tx else name)
        parts = [t] + ([split_name(tx["N"])[1] if tx else s_] if s_ else [])
        fname = fname_of(fi, lang)
        N = N or 1
        course = COURSES[tg[0]] if tg and 0 <= tg[0] < len(COURSES) else ""
        cuisine = CUISINES[tg[2]] if tg and len(tg) > 2 and 0 <= tg[2] < len(CUISINES) else ""
        alg_names = [R["alg"][x - 1] for x in algs if x in ALG]
        alg_nums = [x for x in algs if x in ALG]
        pic = pic_of(a)  # the dish, not its collection
        dietw = R["vegan"] if diet == 2 else R["veg"] if diet == 1 else ""
        comps, ing_ld, steps_ld = [], [], []
        page_url = BASE + url_of(rid, lang); sn = 0  # steps are numbered across components: #step-1, #step-2 … (HowToStep.url)
        for ci, c in enumerate(d.get("c", [])):
            cname, csteps = (tx["c"][ci][0], tx["c"][ci][1]) if tx else (c[0], c[3])
            trs = []
            for x in c[2]:
                y = re.match(r"^(cooked |total )?yield", x[0], re.I)
                iname = (R["yield_"] if y and tx else ING.get(x[0], x[0])) if tx else x[0]
                if isinstance(x[1], (int, float)):
                    gtxt = fmt_g(x[1]) if lang == "en" else fmt_g(x[1]).replace(".", ",")
                    ep = egg_per(x[0])  # eggs: pieces beside the grams, kept in step when the portions change
                    amt = f'<td data-g="{x[1]}"{f' data-e="{ep}"' if ep else ""}>{gtxt}{egg_txt(x[1], ep, lang)}</td>'
                    if not y: ing_ld.append(f"{gtxt} {iname}")
                else:
                    amt = f"<td>{e(ING.get(x[1], x[1]) if tx else x[1])}</td>"
                    if not y: ing_ld.append(f"{x[1]} {iname}")
                trs.append(f'<tr{" class=y" if y else ""}><td>{e(iname)}</td>{amt}</tr>')
            st = "".join(f'<li id="step-{sn + i + 1}"{du(EX["u"].get(rid, []), sn + i)}>{PS.hot(P.units_nbsp(e(z)))}</li>' for i, z in enumerate(csteps))
            many = cname and len(d["c"]) > 1
            steps_ld += [{"@type": "HowToStep", "name": step_name(z), "text": (cname + ": " if many else "") + z, "url": f"{page_url}#step-{sn + i + 1}"} for i, z in enumerate(csteps)]
            sn += len(csteps)
            hd = f"<h3>{pcs(e(comp_name(cname)), lang)}</h3>" if many else ""
            real = [x for x in c[2] if not re.match(r"^(cooked |total )?yield", x[0], re.I)]
            hs = "" if many and comp_name(cname).strip().lower() == R["method"].lower() else hd  # the section above has the same heading
            hd = "" if many and comp_name(cname).strip().lower() == R["ing"].lower() else hd
            comps.append(((hd + f'<table class="ing"><tbody>{"".join(trs)}</tbody></table>') if real else "", (hs + f'<ol class="steps">{st}</ol>') if st else ""))
        nu = d.get("nu") or {}
        nut = ""
        if nu.get("p"):
            rows_ = f'<tr><td>{R["portion"]}</td>{"".join(f"<td>{nv(v, i, lang)}</td>" for i, v in enumerate(nu["p"]))}</tr>' + (f'<tr><td>100 g</td>{"".join(f"<td>{nv(v, i, lang)}</td>" for i, v in enumerate(nu["h"]))}</tr>' if nu.get("h") else "")
            nut = f'<h2>{R["nutr"]}</h2><table class="nut"><thead><tr>{"".join(f"<th>{h}</th>" for h in R["nut_h"])}</tr></thead><tbody>{rows_}</tbody></table>'
        chips = [f'<a class="chip" href="{cpath(fi, lang)}">{e(fname)}</a>', f'<span class="chip">{pcs(e(nlab(a, lang)), lang)}</span>']
        al, yl, stg = (tx.get("al"), tx.get("yl"), tx.get("st")) if tx else (d.get("al"), d.get("yl"), d.get("st"))
        # 10: the yield line repeats the chips; keep only what it adds ("Portion: ≈ 350 g + 60 g apple sauce")
        if yl: yl = re.sub(r"^\s*(Yield|Rendimiento)\s*:\s*\d+\s+(portions?|raciones)\s*(·\s*)?", "", yl).strip()
        if yl: yl = lean_yield(yl, a[4])
        if pg and not (yl and re.search(r"(?i)portion|ración", yl)): chips.append(f'<span class="chip">{pg:g} {e(pu or "g")} {R["per_portion"]}</span>')
        if kcal: chips.append(f'<span class="chip">{kcal} kcal</span>')
        if dietw: chips.append(f'<span class="chip a">{dietw}</span>')
        alg_html = f"<p>{e(', '.join(alg_names))}</p>" if alg_names else f"<p>{R['none'][0].upper() + R['none'][1:]}</p>"
        if al and not alg_names and re.match(r"(?i)(none of the 14|ninguno de los 14)", al): alg_html = f"<p>{e(al)}</p>"  # one line, not "none" twice
        elif al: alg_html = (f'<p>{e(al)}</p>' if alg_names else alg_html + f'<p class="note">{e(al)}</p>')  # 10: the names are already on top as chips
        ing_col = "".join(x[0] for x in comps)
        step_col = KW.block([z for i, c in enumerate(d.get("c", [])) for z in (tx["c"][i][1] if tx else c[3])], lang) + "".join(x[1] for x in comps)
        # several cards share a short first part ("Canapé", "Menu I"): add the next part so every page has its own title
        tt = t + " · " + parts[1] if len(parts) > 1 and TCOUNT[lang].get(t, 0) > 1 else t
        if FULL.get(name, 0) > 1: tt += " (" + fname + ")"  # the same dish in two collections
        if tt in SEEN[lang]: tt += " (" + (sub if lang == "en" and sub else rid) + ")"  # two cards with the same name in one collection
        SEEN[lang].add(tt)
        # search results show ~60 characters of a title and ~155 of a description: the facts go first, the long parts go when they do not fit
        tq = re.sub(r" · ([^·()]+)$", r" (\1)", tt)  # "Beurre Noisette · Brown Butter" reads as "Beurre Noisette (Brown Butter) recipe"
        # 15.12 title test: cards whose id ends in an odd hex digit get the second pattern; Search Console CTR of the two halves
        # is compared after 4 weeks (from 15.12) and the better pattern then goes to every card
        title = R["title_b" if int(rid[-1], 16) % 2 and "title_b" in R else "title"].format(t=tq, N=N)
        if len(title) > 65: title = R["t2"].format(t=tq)  # 14.12 item 9: people search "… recipe", keep the word when it fits
        if len(title) > 65: title = tt + " | Toquebook"
        if len(title) > 65:  # still long: cut the name at a word, keep the brand
            cut = tt[:52].rsplit(" ", 1)[0].rstrip(" ·,(") + "…"
            title = cut + " | Toquebook"
        if title in SEEN_T: title = title.replace(" | Toquebook", " · " + fname + " | Toquebook")
        SEEN_T.add(title)
        g_ = f" × {pg:g} {pu or 'g'}" if pg else ""
        # all allergens of the card or none of them: a cut list in a search result reads as the whole list
        for a_, k_ in ((alg_names, kcal), (alg_names, 0), ([], kcal), ([], 0)):
            desc = R["desc"].format(t=t, N=N, g=g_, a=(": " + ", ".join(a_)) if a_ else "", k=(", " + str(k_) + R["kcal"]) if k_ else "")
            if len(desc) <= 158: break
        if len(desc) > 158: desc = desc[:155].rsplit(" ", 1)[0].rstrip(" ,·:") + "…"
        ld = {"@context": "https://schema.org", "@type": "Recipe", "name": t, "description": desc, "inLanguage": lang, "recipeYield": nlab(a, lang), "recipeIngredient": ing_ld[:80],
              "recipeInstructions": steps_ld[:60], "author": AUTHOR_LD, "image": f"{BASE}/img/dish/{pic}.webp"}
        # no prepTime, cookTime or totalTime: a tech card states cooking and waiting times only, the hands-on work is not written
        ld["datePublished"] = PUBLISHED
        if rid in CARD_DATE and CARD_DATE[rid] > PUBLISHED: ld["dateModified"] = CARD_DATE[rid]
        nup = (d.get("nu") or {}).get("p")
        if kcal:
            ld["nutrition"] = {"@type": "NutritionInformation", "calories": f"{kcal} kcal"}
            if nup and None not in nup:
                ld["nutrition"].update(proteinContent=f"{nup[0]:g} g", fatContent=f"{nup[1]:g} g", carbohydrateContent=f"{nup[2]:g} g")
            if pg and (pu or "g") == "g": ld["nutrition"]["servingSize"] = f"{pg:g} g"
        if course: ld["recipeCategory"] = course
        if cuisine: ld["recipeCuisine"] = cuisine
        kw = []
        for k_ in (t, fname, sub if lang == "en" else "", course, cuisine, dietw, R["tc"]):
            if k_ and k_.lower() not in [x.lower() for x in kw]: kw.append(k_)
        ld["keywords"] = ", ".join(kw)
        if diet: ld["suitableForDiet"] = "https://schema.org/VeganDiet" if diet == 2 else "https://schema.org/VegetarianDiet"
        pool = [b for b in by_folder.get(fi, []) if b[0] != rid and (lang != "es" or b[0] in ES)]
        pool.sort(key=lambda b: (b[3] != sub, fame(b)))  # 11: a main course is followed by mains, not soups; 15.12: the cards Google already shows first
        # the dish next to this one by what is in it, with its drawing; the names below are the same collection
        near = [BYID[x] for x in EX["s"].get(rid, []) if x in BYID and x in recipe_url and (lang != "es" or x in ES) and x not in NI_]
        seen_p = {}; near = [b for b in near if seen_p.setdefault(pic_of(b), []).append(b) or len(seen_p[pic_of(b)]) < 3][:6]  # no column of the same drawing
        # the rest of the collection stands on the steel shelf of the home page: eight known dishes, each with a drawing of its own
        rel_, on_ = [], {pic} | {pic_of(b) for b in near}
        for fits in (lambda b: pic_of(b) not in on_ and len(short(name_of(b, lang))) <= 30, lambda b: pic_of(b) not in on_, lambda b: True):
            for b in pool:
                if len(rel_) < 8 and b not in rel_ and b not in near and fits(b): rel_.append(b); on_.add(pic_of(b))
        dn = dupnames(rel_, lang)
        rel = "".join(f'<li><a href="{url_of(b[0], lang)}"><img src="/img/dish/{pic_of(b)}.webp" alt="" width="96" height="96" loading="lazy" decoding="async"><b>{e(short(name_of(b, lang)))}</b><small>{dsub(b, lang, dn).removesuffix("<br>")}</small></a></li>'.replace("<small></small>", "") for b in rel_)
        adj = lang == "en" and CGROUP.get(fname) == "cuisine" and not re.search(r"Tapas|Dim Sum|Izakaya|Counter|Nikkei|Bar|Cooking", fname)
        allc = f'<p class="allc"><a href="{cpath(fi, lang)}">{f"Todas: {e(fname)}" if lang == "es" else f"All {len(by_folder[fi])} {e(fname)} dishes" if adj else f"All {len(by_folder[fi])} cards in {e(fname)}"}</a></p>'
        nearh = "".join(f'<li><a href="{url_of(b[0], lang)}"><img src="/img/dish/{pic_of(b)}.webp" alt="" width="64" height="64" loading="lazy" decoding="async"><span><b>{e(short(name_of(b, lang)))}</b><small>{e(", ".join(x for x in (split_name(name_of(b, lang))[1].replace(" · ", ", "), f"{b[8]} kcal" if b[8] else "") if x))}</small></span></a></li>' for b in near)
        cards_root = "/es/recetas/" if lang == "es" else "/recipes/"
        # tech cards this one refers to ("see the Pâte Sucrée tech card")
        lk = [b for b in (BYID.get(x) for x in d.get("ln") or []) if b and (lang != "es" or b[0] in ES)]
        lnk = (f'<h3>{dict(en="Tech cards used here", es="Fichas técnicas que se usan aquí").get(lang, "")}</h3><ul class="list">' + "".join(f'<li><a href="{url_of(b[0], lang)}">{e(short(name_of(b, lang)))}</a></li>' for b in lk) + "</ul>") if lk else ""
        SW = CARDW[lang]
        # 14.12 item 14: the step from a page read on the phone to the app, at the portions the cook just set (s.js updates the link)
        # 21.12 item 6: who wrote the card and when it last changed, the same facts as in the Recipe data
        upd = CARD_DATE.get(rid, PUBLISHED)
        y_, m_, d_ = upd.split("-")
        byline = (f'<p class="by">{BY[lang][0]} <a href="{X.sp("about", lang)}">Plamen</a>, {BY[lang][1]} · '
                  f'<time datetime="{upd}">{BY[lang][2]} {int(d_)} {BY[lang][3][int(m_) - 1]} {y_}</time></p>')
        # 21.12 item 8: the calculators that fit this card (the scaler and food cost always, the rest by what the card cooks)
        txt = " ".join([name] + [x[0] for c in d.get("c", []) for x in c[2]] + [z for c in d.get("c", []) for z in c[3]]).lower()
        meat = re.search(r"\b(beef|veal|lamb|mutton|pork|chicken|duck|turkey|goose|venison|game|rabbit|pigeon|quail|steak|fillet|loin|salmon|cod|trout|sea bass|halibut|turbot|tuna)\b", txt) and re.search(r"\bcore\b", txt)
        ck = ["scale", "cost"] + [k for k, ok in (
            ("salt", re.search(r"\b(brine|brined|cure|cured|curing|gravlax|dry-?age)", txt)),
            ("done", meat),
            ("yield", meat and re.search(r"\b(roast|braise|grill|sear|confit|smoke)", txt)),
            # 22.12 item 8: the new pastry, bread and cooling calculators
            ("lam", re.search(r"\b(croissants?|puff pastry|pâte feuilletée|danish pastr(y|ies)|danish dough|laminat\w*|pain au chocolat|palmiers?|mille-?feuille|vol-au-vents?|single fold|book fold)\b", txt)),
            ("bak", re.search(r"\bflour\b", txt) and re.search(r"\b(bread|loaf|loaves|dough|focaccia|brioche|baguette|sourdough|ciabatta|rolls|buns|pizza|levain|poolish|biga)\b", txt)),
            ("cool", N >= 20 and re.search(r"\b(blast[- ]chill\w*|cook[- ]chill|(cool|chill)\w* (to|below) (below )?\d+ ?°c)", txt)),
            ("pans", N >= 40 or re.search(r"\b(buffet|banquet|gastronorm|gn 1/1|hotel pan|tray bake|traybake)\b", txt)),
        ) if ok][:2]
        nt = NOTES.get(rid, {}).get(lang)
        note_html = (f'<section class="cnote"><h2>{dict(en="Chef\'s note", es="Nota del chef")[lang]}</h2><p>{P.units_nbsp(e(nt))}</p></section>\n' if nt else "")
        calc = (f'<h2>{dict(en="Kitchen calculators for this card", es="Calculadoras para esta ficha")[lang]}</h2><p class="ln">'
                + "".join(f'<a href="{X.sp("tools", lang)}{X.C_TXT[k][lang]["slug"]}/">{e(X.C_TXT[k][lang]["h1"].split(":")[0])}</a>' for k in ck) + "</p>")
        IA = dict(en=("Open in the app at {n} {u}", "Grams for any batch, offline at the pass. Free, no ads."),
                  es=("Abrir en la app con {n} {u}", "Gramos para cualquier tanda, sin conexión en la cocina. Gratis, sin anuncios."))[lang]
        ing_app = (f'<div class="ingapp"><a class="btn p" data-app="{APP3}#r-{rid}" href="{APP3}#r-{rid}">{IA[0].format(n=f'<span class="pc" data-n="{N}">{N}</span>', u=portions_word(N, lang))}</a>'
                   + (f'<a class="btn" href="{play_ref("card")}" rel="noopener">{L[lang]["play"]}</a>' if PLAY_LIVE else "") + f'<small>{IA[1]}</small></div>')
        algc = "".join(f'<span class="chip al"><b>{n_}</b> {e(x)}</span>' for n_, x in zip(alg_nums, alg_names))
        jump = "".join(f'<a href="#{k}">{v}</a>' for k, v in (("ing", R["ing"]), ("met", R["method"]), ("alg", R["allergens"])) + ((("nut", R["nutr"]),) if nut else ()))
        body = f"""<p class="crumb"><a href="{cards_root}">{R["tc"]}</a> › <a href="{cpath(fi, lang)}">{e(fname)}</a>{' › ' + e(sec_en(sub)) if sub and lang == "en" else ''}</p>
<header class="rh"><div class="rht"><p class="ser">TQ-{rid[:5].upper()} · {e(fname.upper())} · BASE {N}</p><h1>{e(t)}</h1>{f'<p class="lead">{e(s_.replace(" · ", ", "))}</p>' if s_ else ''}<div class="meta">{''.join(chips)}</div>{f'<div class="meta">{algc}</div>' if algc else ''}{f'<p class="yl">{e(yl)}</p>' if yl else ''}</div><img class="ico rhi" src="/img/dish/{pic}.webp" srcset="/img/dish/{pic}.webp 192w, /img/big/{pic}.webp 520w" sizes="(max-width:600px) 60px, 156px" alt="" width="156" height="156" decoding="async"></header>
<div class="byr">{byline}<div class="qa"><button type="button" class="sh" data-share="{e(SW[1])}">{SW[0]}</button><button type="button" onclick="print()">{R["print"]}</button>{SE.HR.save_button(pic, ", ".join(x for x in (nlab(a, lang), f"{kcal} kcal" if kcal else "") if x), "c", lang, "")}</div></div>
{SE.HR.from_card(rid, lang, slug, ROOT)}<div class="scale"><label for="px"><b>{R["portions"].capitalize()}</b></label><span class="stp"><button class="pm" type="button" data-k="-1" aria-label="{SW[3]}">−</button><input id="px" type="number" aria-label="{R["portions"].capitalize()}" min="1" max="5000" inputmode="numeric" value="{N}" data-n="{N}"><button class="pm" type="button" data-k="1" aria-label="{SW[4]}">+</button></span><span class="pre">{PRESETS}</span><button class="btn p ckb" type="button" data-cook>{dict(en="Cook mode", es="Modo cocina")[lang]}</button></div>
<div class="two"><section class="card paper" id="ing"><h2 style="margin-top:0">{R["ing"]}</h2><div class="pre pph" role="group" aria-label="{R["portions"].capitalize()}">{PRESETS}</div>{ing_col}{ing_app}</section><section class="card" id="met"><h2 style="margin-top:0">{R["method"]}</h2>{step_col}
{lnk}{f'<h3>{R["storage"]}</h3><p>{P.units_nbsp(e(stg))}</p>' if stg else ''}</section></div>
<div class="fact"><div><h2 id="alg">{R["allergens"]}</h2>{alg_html}</div><div>{nut.replace("<h2>", '<h2 id="nut">', 1)}</div></div>
{note_html}<div class="np">{f'<h2>{dict(en="Close to this dish", es="Platos parecidos")[lang]}</h2><ul class="dsh">{nearh}</ul>' if nearh else ""}{f'<h2>{f"More {e(fname)} dishes" if adj else R["more"] + " " + e(fname)}</h2><div class="shw2 mor"><ul style="--n:{len(rel_)}">{rel}</ul></div>{allc}' if rel else ''}
{calc}</div>
<script src="/s.js" defer></script><script src="/cook.js" defer></script>"""
        alts = {"en": recipe_url[rid], "es": es_url[rid]} if rid in ES else None
        og = None
        if OG:
            if lang == "en":
                stats = [(f"{pg:g} {pu or 'g'}", "portion")] if pg else []
                if kcal: stats.append((str(kcal), "kcal"))
                stats.append((str(N), "portions") if N > 1 else (nlab(a, "en")[:12], "yield"))
                if CARD_OG_DIR: og_jobs.append(og_pool.submit(poster.card, os.path.join(CARD_OG_DIR, rid + ".jpg"), f"TQ-{rid[:5].upper()} · {fname.upper()}", t, s_.replace(" · ", ", "), stats, pic))
            og = f"{OG_HOST}/og/{rid}.jpg"  # the link poster (with text) stays for WhatsApp, Telegram, Facebook
        # 15.12: Google's recipe results crop the picture to 1:1, 4:3 or 16:9; the poster's text came out cut in half there.
        # Three clean drawings of the dish, 1200 px wide (tools/rich_images.py), one per collection picture.
        # 02.01.2027: all three only on the cards people find that have a drawing of their own dish; the other cards in the index carry 4:3, the cards out of the index the drawing of the page (the host takes 20,000 files).
        rich = [] if rid in NI_ND else [f"/img/rich/{pic}-{k}.jpg" for k in (("1x1", "4x3", "16x9") if rid in POP and os.path.exists(os.path.join(ROOT, "tools/site-data/home-art", pic + ".webp")) else ("4x3",))]
        here = lambda u: os.path.exists(OUT + u)
        ld["image"] = [BASE + u for u in rich if here(u)] or [BASE + next(u for u in (f"/img/big/{pic}.webp", f"/img/dish/{pic}.webp") if here(u))]  # a few drawings have no crops for search results
        page(url_of(rid, lang), title, desc, body, ld, lang, alts, og)
        urls.append(url_of(rid, lang))
        if rid in CARD_DATE: LASTMOD[url_of(rid, lang)] = CARD_DATE[rid]

    OG = og_home.Image is not None and os.environ.get("NO_OG") != "1"
    og_pool, og_jobs = ThreadPoolExecutor(os.cpu_count()), []
    if not OG: print("og: Pillow not installed or NO_OG=1, tech card pages use the store graphic")
    if CARD_OG_DIR and not OG: sys.exit("CARD_OG_DIR needs Pillow (pip install -r requirements.txt)")
    poster = og_home.Poster(ROOT) if OG else None
    if poster:  # every page that brings no picture of its own gets a ticket with its heading
        by_slug = {fs: icons.get(fn, "cloche") for fn, fs in folders}
        PAGE_OG["make"] = lambda path, en, body, desc, lang: og_pages.make(poster, OUT, path, en, ONE_RE.sub(lambda m: "1 " + ONE[m.group(1)], body), desc, lang, by_slug)
    NI = noindex_cards([a for a in rows if a[0] in recipe_url], details)
    print(f"noindex: {len(NI)} tech cards (menu courses, bonbons, lunch boxes, second copies of a dish)")
    ND = {i for i in NO_DEMAND if i in recipe_url and i not in POP} - NI
    print(f"noindex: {len(ND)} tech cards Google never showed (site-data/noindex-no-demand.json)")
    NI |= ND; NI_ND = NI
    NOINDEX.update(url_of(i, "en") for i in NI); NOINDEX.update(url_of(i, "es") for i in NI if i in ES)
    sample = int(os.environ.get("SITE_SAMPLE", 1))  # work on the design: SITE_SAMPLE=200 writes only every 200th card
    for k_, a in enumerate(rows):
        if a[0] not in recipe_url or (k_ % sample and a[0] not in KEEP_SAMPLE): continue
        recipe_page(a, "en")
        if a[0] in ES: recipe_page(a, "es")
    for j_ in og_jobs: j_.result()  # a poster that could not be drawn stops the build

    # collections
    for a in rows:
        if a[0] not in recipe_url: continue
        c_ = (a[12] or [-1])[0] if len(a) > 12 else -1
        if c_ is None or c_ < 0: continue
        LIB_N[str(c_)] = LIB_N.get(str(c_), 0) + 1
        if c_ == 4 and (a[11] or 0) >= 1: LIB_N["4&d=1"] = LIB_N.get("4&d=1", 0) + 1
    def what(b, lang, dn):
        """What the dish is, in a few words: "Bourdeto" alone says nothing to a cook who is not from Corfu."""
        return dsub(b, lang, dn) or next((e(x.strip()) + ", " for x in split_name(name_of(b, lang))[1].split(" · ") if len(x) > 3 and not x[0].isdigit() and x.strip().lower() not in ("vegan", "vegetarian", "vegano", "vegetariano")), "")
    def en_more(fi, lst, lang):  # most collections have a few cards in Spanish: the page ends there unless it says where the others are
        n_ = len(by_folder.get(fi, []))
        return f'<p class="note">En inglés esta colección tiene {es_n(n_)} fichas: <a href="{cpath(fi, "en")}" hreflang="en" lang="en">{e(folders[fi][0])}</a>.</p>' if lang == "es" and n_ > len(lst) * 1.5 else ""
    def start_with(lst, lang, fi):
        """Six dishes of a long collection that most people know, each with its own drawing; the full list below is by section and alphabet."""
        out, pics, seen = [], [], set()
        best = sorted(lst, key=lambda b: (b[0] in NI_, fame(b) + (0 if b[2] == fi else 250 if CGROUP.get(folders[fi][0]) == "cuisine" else 1000), len(short(name_of(b, lang)))))
        for twice in (1, 2, 3):  # a bar or a bakery has few kinds of drawing: then two or three dishes may share one
            for b in best:
                n_ = short(name_of(b, lang)); w_ = {x for x in re.findall(r"[^\W\d_]{3,}", n_.lower())} - {"with", "and", "the", "sauce"}
                if len(out) == 6: break
                if b in out or len(n_) > 32 or pics.count(pic_of(b)) >= twice or (w_ & seen and twice < 3): continue
                pics.append(pic_of(b)); seen |= w_; out.append(b)
        if len(out) < 6: return ""
        return (f'<section class="fst np"><h2>{dict(en="Start with these", es="Para empezar")[lang]}</h2><ul>' + "".join(
            f'<li><a href="{url_of(b[0], lang)}"><img src="/img/dish/{pic_of(b)}.webp" srcset="/img/dish/{pic_of(b)}.webp 192w, /img/big/{pic_of(b)}.webp 520w" sizes="(max-width:620px) 96px, 132px" alt="" width="132" height="132" loading="lazy" decoding="async"><b>{e(short(name_of(b, lang)))}</b></a></li>' for b in out) + "</ul></section>")
    def sec_pics(groups, lang, fi):
        """A drawing for each section: what its name says, else its best known dish; no drawing twice on a page."""
        out, used = {}, set()
        own = CGROUP.get(folders[fi][0]) == "cuisine" or folders[fi][1] == "canapes"
        for g in sorted(groups, key=lambda g: not LK.sec_art(g)):
            lst = sorted(groups[g], key=lambda b: (fame(b), len(short(name_of(b, lang)))))
            best = [LK.sec_art(g)] + [pic_of(b) for b in lst]
            if own and LK.SEC_DISH.search(g) and fame(lst[0]) <= (1000 if folders[fi][1] == "canapes" else 500): best = best[1:] + best[:1]
            k = next((x for x in best if x and x not in used), best[1] if len(best) > 1 else best[0]); used.add(k)
            out[g] = f'<img src="/img/dish/{k}.webp" alt="" width="56" height="56" loading="lazy" decoding="async">'
        return out
    SUB_ES, NO_SUB = json.load(open(os.path.join(ROOT, "tools/site-data/subs-es.json"), encoding="utf-8")), set()  # the sections of a collection in Spanish
    cards, cards_es, CARD_F = [], [], {}
    for fi, (fname, fslug) in enumerate(folders):
        for lang in ("en", "es"):
            lst = [b for b in by_folder.get(fi, []) if lang == "en" or (b[0] in ES and fslug in ESF)]
            if not lst: continue
            R = RW[lang]; fn = fname_of(fi, lang)
            lst.sort(key=lambda b: name_of(b, lang).lower())
            dn = dupnames(lst, lang)
            li = lambda b, sub=True: f'<li data-q="{e((name_of(b, lang) + ' ' + ' '.join(x[0] for c in details[b[0]].get('c', []) for x in c[2] if x[0] != 'Yield')).lower())}"><a href="{url_of(b[0], lang)}">{e(short(name_of(b, lang)))}<small>{what(b, lang, dn)}{e(fname_of(b[2], lang)) + ", " if b[2] != fi else e(sec_en(b[3])) + ", " if sub and b[3] and lang == "en" else ""}{str(b[8]) + "\u00a0kcal" if b[8] else e(nlab(b, lang))}{DIETM[lang][b[11]] if b[11] in (1, 2) else ""}</small></a></li>'
            groups = {}
            for b in lst: groups.setdefault(re.sub(r"^(.+?) \(\1\)$", r"\1", also_group(fname, fi, b)), []).append(b)
            if lang == "es":
                if len(lst) > 24: NO_SUB.update(g for g in groups if g and g != ALSO_OTHER and g not in SUB_ES)
                if any(g and g != ALSO_OTHER and g not in SUB_ES for g in groups): groups = {"": lst}  # a section without a Spanish name: the list stays plain
            if len(groups) > 1 and len(lst) > 24:  # a long collection: by section, with a jump row and a filter
                tr_ = (lambda g: SUB_ES.get(g, "")) if lang == "es" else (lambda g: g)
                order = sorted(groups, key=lambda g: (g == ALSO_OTHER, g == "", tr_(g).lower()))
                gid = lambda g: "s-" + (slug(tr_(g)) or "more")
                sp = sec_pics(groups, lang, fi)
                other = dict(en="More", es="Más")[lang]
                gn = lambda g: tr_(g) if lang == "es" else re.sub(r"\s*\(.*\)\s*$", "", g) or g  # "Bread & Breakfast (Boulangerie …)" -> "Bread & Breakfast"
                items = (f'<input id="cf" class="cf" type="search" placeholder="{dict(en="Filter by dish or product", es="Filtrar por plato o producto")[lang]}" aria-label="{dict(en="Filter", es="Filtrar")[lang]}">'
                         + f'<nav class="wbar np" aria-label="{dict(en="On this page", es="En esta página")[lang]}">' + "".join(f'<a href="#{gid(g)}">{e(gn(g) or other)} <small>{len(groups[g])}</small></a>' for g in order) + "</nav>"
                         + "".join(f'<section class="grp" id="{gid(g)}"><h2>{sp[g]}{e(gn(g) or other)}{f" <small>{e(sec_nat(g))}</small>" if lang == "en" and sec_nat(g) else ""}</h2><ul class="list grid">{"".join(li(b, False) for b in groups[g])}</ul></section>' for g in order))
            else:
                items = f'<ul class="list grid">{"".join(li(b) for b in lst)}</ul>'
            c_h1, c_lead = e(fn), R["c_lead"].format(n=len(lst))
            if lang == "en" and CGROUP.get(fname) == "cuisine" and fname not in NOT_ADJ: c_h1, c_lead = cuisine_intro(fn, lst, groups, url_of)
            has_es = fslug in ESF and any(b[0] in ES for b in by_folder.get(fi, []))
            if lang == "es": NOINDEX.add(cpath(fi, lang))  # 21.12: a Spanish collection is a bare list (~90 words), out of the index until it has its own text
            page(cpath(fi, lang), R["c_title"].format(f=fn, n=len(lst)), R["c_desc"].format(f=fn, n=len(lst)),
                 f'<p class="crumb"><a href="{"/es/recetas/" if lang == "es" else "/recipes/"}">{R["tc"]}</a></p><h1>{c_h1}</h1><p class="lead">{c_lead}</p>{lib_link(fname, lang)}{en_more(fi, lst, lang)}{start_with(lst, lang, fi) if len(lst) > 24 else ""}{items}<div class="cta"><h2>{dict(en="Cook these in the free app", es="Cocina estas fichas en la app gratis").get(lang)}</h2><p>{dict(en="Scale any card to your guests, make the order list, cook with timers. No ads, works offline.", es="Escala cualquier ficha a tus comensales, haz la lista de pedido y cocina con temporizadores. Sin anuncios, sin conexión.").get(lang)}</p>{get_app_buttons(lang=lang, coll=fslug)}</div><script src="/s.js" defer></script>',
                 None, lang, {"en": cpath(fi, "en"), "es": cpath(fi, "es")} if has_es else None)
            urls.append(cpath(fi, lang))
            ds = [CARD_DATE[b[0]] for b in lst if b[0] in CARD_DATE]
            if ds: LASTMOD[cpath(fi, lang)] = max(ds)
            card = f'<a class="card coll" href="{cpath(fi, lang)}"><img class="ico" src="/img/dish/{icons.get(fname, "pot")}.webp" alt="" loading="lazy" width="56" height="56"><span><b>{e(fn)}</b><small>{len(lst)} {dict(en="cards", es="fichas")[lang]}</small></span></a>'
            (cards if lang == "en" else cards_es).append(card); CARD_F[card] = fname
    if NO_SUB: print("es: sections without a Spanish name (tools/site-data/subs-es.json):", sorted(NO_SUB))
    n_rec = len(recipe_url)
    def grouped(cl, lang):
        # 102 collections A–Z gave no place to start: the most used first, then by kind
        byc = {re.search(r'href="(?:/es)?/c/([^/]+)/', c).group(1): c for c in cl}
        top = [byc[csl[x]] for x in FEATURED if csl.get(x) in byc][:6]
        if lang == "es":  # a third of the collections have one to three cards in Spanish: the fullest come first
            full = lambda c: -int(re.search(r"<small>([\d.,]+)", c).group(1).replace(".", "").replace(",", ""))
            cl = sorted(cl, key=full); top = cl[:6]
        by = {}
        for c in cl: by.setdefault(CGROUP.get(CARD_F[c], "more"), []).append(c)
        out_ = f'<h2 class="cgh">{CG_TOP[lang]}</h2><div class="grid cgrid big">{"".join(top)}</div><nav class="jump ixj" aria-label="{CG_TOP[lang]}">' + "".join(f'<a href="#g-{k}">{en_ if lang == "en" else es_}</a>' for k, en_, es_ in CG_NAMES if by.get(k)) + '</nav><div class="lbc ix">'
        for k, en_, es_ in CG_NAMES:
            if by.get(k): out_ += f'<section id="g-{k}"><h2>{en_ if lang == "en" else es_}</h2><ul>{"".join(map(PS.index_row, by[k]))}</ul></section>'
        return out_ + "</div>"
    # search across every tech card on /recipes/ (and /es/recetas/): a small index loaded when the box gets focus
    def q_index(lang):
        # {"p": address prefix, "c": collection names, "r": [name, descriptor, slug-id, collection, kcal, first ingredients]}
        cols, ci, rows_ = [], {}, []
        pre = "/r/" if lang == "en" else "/es/r/"
        for a in rows:
            rid = a[0]
            if rid not in recipe_url or (lang == "es" and rid not in ES): continue
            base, desc = split_name(name_of(a, lang))
            ings = " ".join(x[0].split(",")[0].split("(")[0].strip() for c in details.get(rid, {}).get("c", [])[:1] for x in c[2][:3] if not re.match(r"^(cooked |total )?yield", x[0], re.I)) if lang == "en" else ""
            cn = fname_of(a[2], lang)
            if cn not in ci: ci[cn] = len(cols); cols.append(cn)
            rows_.append([base, desc, url_of(rid, lang)[len(pre):].strip("/"), ci[cn], a[8] or 0, ings])
        # 7: calculators, collections, articles and the main pages come first in the results ("food cost", "brine", "glossary")
        KW = {"en": ("Calculator", "Collection", "Article", "Page"), "es": ("Calculadora", "Colección", "Artículo", "Página")}[lang]
        xs = [[n_, KW[0], u_] for u_, n_ in X.calc_links(lang)]
        xs += [[fname_of(fi_, lang), KW[1], cpath(fi_, lang)] for fi_ in range(len(folders)) if by_folder.get(fi_) and (lang == "en" or folders[fi_][1] in ESF)]
        xs += [[a_[lang]["t"], KW[2], X.sp("arts", lang) + a_[lang]["slug"] + "/"] for a_ in X.ARTS if lang in a_]
        xs += [[X.sn(k_, lang), KW[3], X.sp(k_, lang)] for k_ in ("gloss", "ref", "hol", "arts", "schools", "teams", "about", "tools")]
        xs += [[L[lang]["serv"], KW[3], PFX[lang] + "/services/"], [G.KIT_NAME[lang], KW[3], PFX[lang] + "/services/"], [G.NAV[lang]["app"] + " · iPhone, Android", KW[3], G.APP_PATH[lang]],
               ["Search with filters: allergens, diet, course", KW[3], "/search/"], ["Event planners: banquet, buffet, canapés", KW[3], "/plan/"], ["Tech card standard", KW[3], "/standard/"]]
        fn_ = "q.json" if lang == "en" else "q-es.json"
        open(os.path.join(OUT, fn_), "w", encoding="utf-8").write(json.dumps({"p": pre, "c": cols, "r": rows_, "x": xs}, ensure_ascii=False, separators=(",", ":")))
        return "/" + fn_
    def q_box(lang):
        src = q_index(lang)
        ph, none = (("Dish, product or cuisine", "Nothing found. Try a product or another spelling.") if lang == "en"
                    else ("Plato, producto o cocina", "Nada encontrado. Prueba un producto u otra grafía."))
        return f'<input id="rq" class="cf" type="search" placeholder="{e(ph)}" aria-label="{e("Search tech cards" if lang == "en" else "Buscar fichas")}" data-src="{src}" data-none="{e(none)}" autocomplete="off"><ul id="rr" class="list grid" hidden></ul>'
    top = [i for i in sorted(POP, key=POP.get) if i in recipe_url][:48]
    pop_li = lambda i: f'<li><a href="{recipe_url[i]}"><img src="/img/dish/{pic_of(BYID[i])}.webp" alt="" width="64" height="64" loading="lazy" decoding="async"><span><b>{e(short(BYID[i][1]))}</b><small>{e(fname_of(BYID[i][2], "en"))}</small></span></a></li>'
    pop_html = ('<h2>Tech cards chefs open most</h2><ul class="dsh pop">' + "".join(map(pop_li, top[:12])) + "</ul>"
                + (f'<details class="hrec"><summary>{len(top) - 12} more</summary><ul class="list grid">' + "".join(f'<li><a href="{recipe_url[i]}">{e(short(BYID[i][1]))}</a></li>' for i in top[12:]) + "</ul></details>" if len(top) > 12 else "")) if top else ""
    page("/recipes/", f"{n_rec:,} professional tech cards for chefs | Toquebook", f"{n_rec:,} professional tech cards in {len(cards)} collections: cuisines, banquet, buffet, pastry, bakery, fine dining. Grams, yields, allergens, nutrition.",
         f'<h1>{n_rec:,} tech cards for professional kitchens</h1><p class="lead">Recipes written as technical cards: grams, batch yields, method, storage, 14 allergens and nutrition. Pick a collection or search.</p>{q_box("en")}<nav class="ln lnk" aria-label="More ways into the library">{"".join(f'<a href="{u}">{n}</a>' for n, u in G.LIB_LINKS)}</nav><div id="rg">{grouped(cards, "en")}{pop_html}</div>{f"""<p><a href="/es/recetas/">{len(ES):,} fichas técnicas en español</a></p>""" if ES else ""}<p class="note denote" hidden lang="de">Die Rezepturen sind auf Englisch ({len(ES):,} auch auf Spanisch). Gramm, Allergene und Methode bleiben gleich.</p><script src="/s.js" defer></script>',
         None, "en", {"en": "/recipes/", "es": "/es/recetas/"} if ES else None)
    if ES:
        n_es = es_n(len(ES))
        page("/es/recetas/", f"{n_es} fichas técnicas profesionales en español | Toquebook", f"{n_es} fichas técnicas profesionales en español: gramos, rendimientos, elaboración, conservación, 14 alérgenos y nutrición. Escala cualquier receta a tus raciones.",
             f'<h1>Fichas técnicas para cocinas profesionales</h1><p class="lead">{n_es} fichas técnicas ya traducidas al español, con gramos, rendimientos, elaboración, conservación, 14 alérgenos y nutrición. Para cocinar en casa hay <a href="/es/meal-prep/">menús listos para la semana</a>. Seguimos traduciendo colección a colección; <a href="/recipes/">la biblioteca completa, {es_n(n_rec)} fichas, está en inglés</a>.</p>{q_box("es")}<div id="rg">{grouped(cards_es, "es")}</div><script src="/s.js" defer></script>',
             None, "es", {"en": "/recipes/", "es": "/es/recetas/"})
        urls.append("/es/recetas/")
    missing = sorted({x[0] for rid in ES for c in details[rid]["c"] for x in c[2] if x[0] not in ING and not re.match(r"^(cooked |total )?yield", x[0], re.I)})
    bad = [rid for rid, tx in ES.items() if len(tx["c"]) != len(details[rid]["c"])]
    if missing: print(f"es: {len(missing)} ingredient names without translation, e.g. {missing[:5]}")
    if bad: sys.exit(f"es: component count differs from the English card: {bad[:5]}")

    # home and chef services, in English, Spanish and German
    import learn_io
    learn = learn_io.load()
    n_mod = len(learn["mods"])
    ld_app = {"@context": "https://schema.org", "@type": "SoftwareApplication", "name": "Toquebook", "operatingSystem": "Android, Web", "applicationCategory": "LifestyleApplication", "offers": {"@type": "Offer", "price": "0", "priceCurrency": "EUR"}, "url": BASE, "downloadUrl": PLAY, "installUrl": PLAY}
    # the home page also says who publishes the site and how to search it (Organization + WebSite, for search and AI answers)
    ld_home = {"@context": "https://schema.org", "@graph": [
        {"@type": "Organization", "@id": BASE + "/#org", "name": "Toquebook", "url": BASE, "logo": BASE + "/img/icon-192.png", "email": CONTACT,
         "sameAs": [PLAY, "https://www.instagram.com/toquebook/", "https://www.tiktok.com/@toquebook", "https://www.youtube.com/@toquebook",
                    "https://www.producthunt.com/products/toquebook", STICKERS]},
        {"@type": "WebSite", "@id": BASE + "/#site", "name": "Toquebook", "url": BASE, "inLanguage": ["en", "es", "de"], "publisher": {"@id": BASE + "/#org"},
         "potentialAction": {"@type": "SearchAction", "target": {"@type": "EntryPoint", "urlTemplate": BASE + "/search/?q={search_term_string}"}, "query-input": "required name=search_term_string"}},
        {k: v for k, v in ld_app.items() if k != "@context"} | {"publisher": {"@id": BASE + "/#org"}}]}
    nr = f"{n_rec:,}"
    # the home page ticket: a real tech card that scales while you slide the guests (Béarnaise, else the first card with grams)
    demo = next((a for a in rows if a[0] == "0c385889" and a[0] in details), None) or next(a for a in rows if a[0] in recipe_url)
    dlines = [x for c in details[demo[0]].get("c", []) for x in c[2] if isinstance(x[1], (int, float)) and not re.match(r"^(cooked |total )?yield", x[0], re.I)][:9]
    dN = demo[4] or 1
    # the ticket speaks the page's language (names and decimal comma); Spanish uses the card translations where they exist
    DEMO_TX = {"es": {"Béarnaise": "Bearnesa", "SAUCES": "SALSAS", "Shallot, chopped": "Chalota picada", "White wine vinegar": "Vinagre de vino blanco",
                      "Dry white wine": "Vino blanco seco", "Tarragon stalks": "Tallos de estragón", "Black pepper, crushed": "Pimienta negra machacada",
                      "Egg yolks, pasteurised": "Yemas pasteurizadas", "Clarified butter": "Mantequilla clarificada",
                      "Tarragon leaves, chopped": "Hojas de estragón picadas", "Salt": "Sal"},
               "de": {"Béarnaise": "Béarnaise", "SAUCES": "SAUCEN", "Shallot, chopped": "Schalotte, gehackt", "White wine vinegar": "Weißweinessig",
                      "Dry white wine": "Trockener Weißwein", "Tarragon stalks": "Estragonstiele", "Black pepper, crushed": "Schwarzer Pfeffer, geschrotet",
                      "Egg yolks, pasteurised": "Eigelb, pasteurisiert", "Clarified butter": "Geklärte Butter",
                      "Tarragon leaves, chopped": "Estragonblätter, gehackt", "Salt": "Salz"}}
    def loc_g(g, lang):
        t = fmt_g(g)
        return t.replace(",", "\u202f").replace(".", ",") if lang in ("es", "de") else t
    def ticket(T, lang="en"):
        tx = DEMO_TX.get(lang, {})
        def nm(x): return tx.get(x) or (ING.get(x, x) if lang == "es" else x)
        trs = "".join(f'<tr{" class=tm" if k >= 5 else ""}><td>{e(nm(x[0]))}</td><td data-d="{x[1]}">{loc_g(x[1] * 80 / dN, lang)}</td></tr>' for k, x in enumerate(dlines))  # tm: hidden on a phone (5 lines are enough there)
        op = {"en": ("Full card for ", " guests"), "es": ("Ficha completa: ", " comensales"), "de": ("Ganze Rezeptur: ", " Gäste")}[lang]
        fo = folders[demo[2]][0].upper(); dn = demo[1].split(" · ")[0]
        href = es_url.get(demo[0], recipe_url[demo[0]]) if lang == "es" else recipe_url[demo[0]]
        return f"""<div class="tkt"><div class="sr"><span>TQ-{demo[0][:5].upper()} · {e(tx.get(fo, fo))}</span><span>BASE {dN}</span></div><span class="stamp" aria-hidden="true">FIRE</span><span class="fgo" role="img" aria-label="Fuego, the Toquebook kitchen flame"><img src="/fuego/fuego.webp" alt="" width="180" height="180" decoding="async"></span>
<h2><a href="{href}">{e(tx.get(dn, dn))}</a></h2><label for="gx">{T["guests"]}<input id="gx" type="range" min="10" max="200" step="10" value="80" data-n="{dN}"><output id="go" for="gx">80</output></label>
<div class="tkp" role="group" aria-label="{T["guests"]}">{"".join(f'<button type="button" data-p="{v}">{v}</button>' for v in (10, 50, 100, 200))}</div>
<table><tbody>{trs}</tbody></table><p class="note">{T["demo"]}</p><a class="tko" href="{href}?p=80" data-h="{href}">{op[0]}<span>80</span>{op[1]}</a></div>"""
    # the home page opens with the strongest collections for a professional kitchen, not the first letters of the alphabet
    SAMPLE_ID = "d6c7599a"  # Bœuf Bourguignon: the sample card on the chef services page
    # banquet panel: grams per guest of three lines of the sample card (beef, red wine, mushrooms)
    _sl = {x[0]: x[1] for c in details[SAMPLE_ID]["c"] for x in c[2] if isinstance(x[1], (int, float))}
    _sn = next((a for a in rows if a[0] == SAMPLE_ID), [0] * 5)[4] or 10
    bq_pp = [round(_sl[k] / _sn, 2) for k in ("Beef chuck, 3–4 cm dice", "Dry red wine", "Button mushrooms, halved")]
    # the home page: this week's dinners and the biggest collections of every kind
    hsets = json.load(open(os.path.join(ROOT, "tools/site-data/sets.json"), encoding="utf-8"))
    hmore = json.load(open(os.path.join(ROOT, "tools/site-data/home-more.json"), encoding="utf-8"))
    hyear = PS.Y.load(ROOT, hsets)
    hctx = dict(tonight=SE.HR.tonight(({d_["id"]: d_ for s_ in hsets for d_ in s_["dishes"]} | {d_["id"]: d_ for d_ in hmore}).values()), slug=slug, by={s_["id"]: s_ for s_ in hsets}, order=hyear["north"], n_home=len({d_["id"] for s_ in hsets for d_ in s_["dishes"]} | {d_["id"] for d_ in hmore}))
    os.makedirs(os.path.join(OUT, "52-weeks"), exist_ok=True)
    for lg, half in ((a_, b_) for a_ in ("en", "es") for b_ in ("north", "south")):  # the home page is built for today: its script reads the other weeks from here
        o_ = hyear[half]
        j_ = dict(stage=[img_v(PS.stage(w_, hctx["by"][o_[w_ - 1]], lg, hctx, False)) for w_ in range(1, 53)], next=[img_v(PS.next_four(w_, o_, hctx["by"], lg)) for w_ in range(1, 53)])
        open(os.path.join(OUT, f"52-weeks/home-{lg}{'-south' if half == 'south' else ''}.json"), "w", encoding="utf-8").write(json.dumps(j_, ensure_ascii=False, separators=(",", ":")))

    def hgroups(lang):
        lg, out_ = "es" if lang == "es" else "en", {}
        for fi, f_ in enumerate(folders):
            n_ = sum(1 for b in by_folder.get(fi, []) if lg == "en" or b[0] in ES)
            if n_ and (lg == "en" or f_[1] in ESF): out_.setdefault(CGROUP.get(f_[0], "more"), []).append((re.sub(r"\s*\(.*\)$", "", fname_of(fi, lg)), cpath(fi, lg), n_))
        return {k_: sorted(v_, key=lambda x: -x[2]) for k_, v_ in out_.items()}

    for lang, T in HOME.items():
        px = PFX[lang]
        feats = "".join(f'<div class="card"><img class="ico fi" src="/img/{FEAT_ICON[i]}.webp" alt="" width="72" height="72" loading="lazy"><h3>{h}</h3><p>{x}</p></div>' for i, (h, x) in enumerate(T["feats"]))
        H = G.HOME[lang]; nrl = nr if lang == "en" else nr.replace(",", ".")
        page(px + "/", H["title"], H["desc"].format(n=nrl), PS.home_body(lang, hctx, ticket(T, lang), hgroups(lang), f"{len(ES):,}".replace(",", ".") if lang == "es" else nrl, len(cards), get_app_buttons(lang=lang), countdown(lang)),
             ld_home, lang, {k: PFX[k] + "/" for k in HOME})
        AP = G.APPP[lang]
        sha = f'''<button class="sha l" type="button" aria-label="{T["sh_back"]}" data-dir="-1">‹</button><button class="sha r" type="button" aria-label="{T["sh_more"]}" data-dir="1">›</button>'''
        new = "".join(f'<div class="card"><img class="ico fi" src="/img/{i_}.webp" alt="" width="72" height="72" loading="lazy"><h3>{h_}</h3><p>{x_}</p></div>' for i_, (h_, x_) in zip(G.NEW_ICON, AP["new"][1]))
        steps = "".join(f"<li>{x.format(s=G.SHARE_SVG, p=G.PLUS_SVG)}</li>" for x in AP["ios"][2])
        andr = f'<a class="btn p" href="{play_ref("home")}">{L[lang]["play"]}</a>' if PLAY_LIVE else f'<span class="soon">{L[lang]["soon"]}</span>'
        page(G.APP_PATH[lang], AP["title"], AP["desc"].format(n=nrl),
             f"""<div class="aph"><div><h1>{AP["h1"]}</h1><p class="lead">{AP["lead"].format(n=nrl)}</p>{get_app_buttons(lang=lang)}</div>
{PR.phones(lang)}</div>
<h2>{AP["home"][0]}</h2><p class="apl">{AP["home"][1]}</p><div class="shw"><div class="shots">{PR.row(lang)}</div>{sha}</div>
<p class="ln"><a href="{"/es/52-semanas/" if lang == "es" else "/52-weeks/"}">{AP["home"][2]}</a></p>
<h2>{AP["new"][0]}</h2><div class="grid feat">{new}</div>
<h2>{AP["get"]}</h2><ol class="ways"><li><h3>{AP["web"][0]}</h3><p>{AP["web"][1]}</p><a class="btn p" href="{APP3}">{AP["open"]}</a></li>
<li><h3>{AP["android"][0]}</h3><p>{AP["android"][1]}</p>{andr}</li>
<li id="iphone"><h3>{AP["ios"][0]}</h3><p>{AP["ios"][1]}</p><ol class="steps-i">{steps}</ol></li></ol>
<h2>{AP["pro"][0]}</h2><p class="apl">{AP["pro"][1]}</p><div class="shw"><div class="shots">{PR.pro_row(lang)}</div>{sha}</div>
{promo(lang)}<h2>{AP["what"]}</h2><div class="grid feat">{feats}</div>
<h2>{AP["bridge"][0]}</h2><p class="apl">{AP["bridge"][1]}</p><script src="/s.js" defer></script>""",
             ld_app, lang, dict(G.APP_PATH))
        urls.append(G.APP_PATH[lang])
        S = SERV[lang]
        B = BQ[lang]
        bq_rows = "".join(f'<li><span>{B["ing"][i]}</span><b data-pp="{pp}"{' data-u="l"' if i == 1 else ''}></b></li>' for i, pp in enumerate(bq_pp))
        bq = (f'<section class="bq"><div class="bqw"><img src="/img/banquet-hall.webp" alt="{B["alt"]}" width="1040" height="760" loading="lazy" decoding="async"><canvas class="bqr" aria-hidden="true"></canvas></div>'
              f'<div class="bqt"><h2 style="margin-top:0">{B["h"]}</h2><p>{B["p"]}</p>'
              f'<div class="bqs"><span class="fgo" role="img" aria-label="Fuego, the Toquebook kitchen flame"><img src="/fuego/fuego.webp" alt="" width="180" height="180" loading="lazy" decoding="async"></span>'
              f'<label for="bqg">{B["g"]}<input id="bqg" type="range" min="10" max="350" step="10" value="120"><output for="bqg">120</output></label></div>'
              f'<ul class="bql"><li><span>{B["t"]}</span><b data-per="10"></b></li>{bq_rows}</ul>'
              f'<p class="note">{B["n"].format(a=f'<a href="{recipe_url.get(SAMPLE_ID, "/recipes/")}">', b="</a>")}</p></div></section>')
        K = G.KIT[lang]
        packs = [(K["free"][0], K["free"][1], K["free"][2], K["free"][3], 0, K["free"][4]), (S["pk"][0][0], K["cards"][0], S["pk"][0][2], K["cards"][1], 1, ""),
                 (K["event"][0], K["event"][1], K["event"][2], K["event"][3], 2, ""), (S["pk"][1][0], K["menu"][0], S["pk"][1][2], K["menu"][1], 3, ""), (S["pk"][2][0], K["day"][0], S["pk"][2][2], K["day"][1], 4, "")]
        # frontend-design 09.12: the services read like a restaurant menu (name, dotted leader, price), not a SaaS pricing grid
        pk = "".join(f'<li{" class=free" if i == 0 else ""}><div class="mh"><h2>{h}</h2><span class="ld" aria-hidden="true"></span><b class="mp">{pr}</b></div><p class="md">{" ".join(x.rstrip(".") + "." for x in li)}</p>{f"<p class=note>{n}</p>" if n else ""}<a class="btn{" p" if i == 0 else ""}" href="?k={i}#enq">{bt or S["btn"]}</a></li>' for h, pr, li, n, i, bt in packs)
        msg = ([f'<a class="btn" href="https://wa.me/{G.WHATSAPP}" rel="noopener">WhatsApp</a>'] if G.WHATSAPP else []) + ([f'<a class="btn" href="https://t.me/{G.TELEGRAM}" rel="noopener">Telegram</a>'] if G.TELEGRAM else [])
        msg = f'<p class="msg">{K["msg"]} {"".join(msg)}</p>' if msg else ""
        _a = next(a for a in rows if a[0] == SAMPLE_ID); KT = SK.T[lang]
        std = SK.demo(lang, dict(details[SAMPLE_ID], id=SAMPLE_ID), _sn, f"{_a[5]:g}", _a[8], recipe_url.get(SAMPLE_ID, "/recipes/"))
        S = dict(S, faq=S["faq"] + [K["faq"]])
        page(px + "/services/", K["title"], S["desc"],
             f"""{SK.CSS}<p class="kick">{K["kick"]}</p><h1>{K["h1"]}</h1><p class="lead">{S["lead"]}</p><div class="acts"><a class="btn p" href="?k=0#enq">{KT["send"]}</a><a class="btn" href="#prices">{KT["price"]}</a></div>{std}<h2 id="prices">{KT["ph"]}</h2><ol class="menu">{pk}</ol>{bq}
<h2>{S["how_h"]}</h2><div class="how"><span class="fgo" data-mood="0" role="img" aria-label="Fuego, the Toquebook kitchen flame"><img src="/fuego/fuego.webp" alt="" width="180" height="180" loading="lazy" decoding="async"></span><ol>{"".join(f'<li data-cue="{c}"><b>{h}</b><span>{x}</span></li>' for (h, x), c in zip(S["how"], ("heard", "hot", "behind", "celebrate")))}</ol></div>
<h2>{S["faq_h"]}</h2><div class="faq">{"".join(f"<details><summary>{q}</summary><p>{a}</p></details>" for q, a in S["faq"])}</div>
<div class="cta" id="enq"><h2>{S["cta_h"]}</h2><p>{S["cta_p"]}</p>{enquiry(lang, S["btn"])}{msg}</div><p class="note">{S["note"]}</p><script src="/s.js" defer></script><script src="/fuego/f.js" defer></script><script src="/fuego/ui.js" defer></script>""",
             None, lang, {k: PFX[k] + "/services/" for k in SERV})
        A = ABOUT[lang]; ap = X.sp("about", lang)
        page(ap, A["title"], A["desc"],
             f"""{SK.ABOUT_CSS}<div class="abt"><div class="abx"><h1>{X.sn("about", lang)}</h1>{"".join(f'<p class="lead">{x}</p>' if i == 0 else f"<p>{x}</p>" for i, x in enumerate(A["p"]))}</div>{SK.about(lang, details[SAMPLE_ID], _sn)}</div>
<h2>{A["std_h"]}</h2><ul class="abr">{"".join(f"<li>{LK.small_pic(k, 84)}<span>{x}</span></li>" for k, x in zip(SK.ABOUT_PIC, A["std"]))}</ul>
<div class="acts"><a class="btn p" href="{px}/services/">{L[lang]["serv"]}</a><a class="btn" href="{CONTACT}?subject=Toquebook">{A["btn"]}</a></div>""",
             None, lang, X.alts_of("about"))
        urls.append(ap)
        if lang != "en": urls += [px + "/", px + "/services/"]

    names = {a[0]: short(a[1]) for a in rows}
    gctx = dict(rows=rows, recipe_url=recipe_url, details=details, folders=folders, CGROUP=CGROUP, page=page, e=e, split_name=split_name, short=short, two_lines=two_lines, n_rec=n_rec, out=OUT,
                sample_url=recipe_url.get(SAMPLE_ID, "/recipes/"), plan_case="/plan/wedding-banquet-300-guests/", PACKS=PACKS, kit_url="/services/", idx=idx, pic_of=pic_of)
    urls += G.search_page(gctx) + G.standard_page(gctx) + G.planners(gctx)
    urls += GR.build(dict(gctx, products=idx["products"], root=ROOT))  # PR plan items 2-5: per-person quantities, templates, FAQ, ingredient and technique hubs
    home_ctx = dict(hot=PS.hot, page=page, e=e, recipe_url=recipe_url, base=BASE, author=AUTHOR_LD, alg=list(ALG.values()), buttons=get_app_buttons, root=ROOT, slug=slug, out=OUT, poster=poster)
    home_ctx.update(uses=EX["h"], du=du); SV.build(page, get_app_buttons, NOINDEX)
    urls += SE.build(home_ctx) + PS.Y.build(home_ctx, hsets)  # ready sets for a week at home, and one for every week of the year
    urls += PR.build(dict(gctx, root=ROOT, learn=learn, n_sets=len(hsets), n_home=sum(u.startswith("/meal-prep/recipes/") for u in urls) - 1))  # PR plan item 14: press kit
    urls += X.build(dict(base=BASE, app=APP3, page=page, e=e, buttons=get_app_buttons, play_ref=play_ref if PLAY_LIVE else None, contact=CONTACT, learn=learn, recipe_url=recipe_url, names=names, coll={a[0]: folders[a[2]][0] for a in rows}, out=OUT, root=ROOT, countdown=countdown, pic=lambda i: pic_of(BYID[i]), desc=lambda i: html.unescape(what(BYID[i], "en", ())).removesuffix(", ")))

    # monthly content drop (global plan item 17): /new/ with the newest drop's cards by collection, older drops below, and an RSS feed
    dp = os.path.join(ROOT, "drops.json")
    if os.path.exists(dp):
        drops, rowmap = json.load(open(dp, encoding="utf-8")), {a[0]: a for a in rows}
        def drop_html(d, full):
            got = [rowmap[i] for i in d["ids"] if i in rowmap and i in recipe_url]
            hi = "".join(f"<li><b>{e(h)}:</b> {e(x)}</li>" for h, x in d.get("hi", []))
            out = f'<h2 id="{e(d["m"])}">{e(d["t"])}: {len(got):,} new tech cards</h2><p class="lead">{e(d.get("intro", ""))}</p>{"<ul class=std>" + hi + "</ul>" if hi else ""}'
            if full:
                byf = {}
                for a in got: byf.setdefault(a[2], []).append(a)
                for fi in sorted(byf, key=lambda k: -len(byf[k])):
                    out += f'<details><summary>{e(folders[fi][0])} ({len(byf[fi])})</summary><ul class="nl">{"".join(f"<li><a href={chr(34)}{recipe_url[a[0]]}{chr(34)}>{two_lines(a[1])}</a></li>" for a in byf[fi])}</ul></details>'
            return out, len(got)
        body = "".join(drop_html(d, i == 0)[0] for i, d in enumerate(drops))
        first = drops[0]; n_first = drop_html(first, False)[1]
        page("/new/", f"New tech cards · {first['t']} | Toquebook", f"{n_first:,} new professional tech cards in {first['t']}. A new drop every month.",
             f"""<h1>New this month</h1><p class="note">A new drop of tech cards every month. Follow it with the <a href="/new/feed.xml">RSS feed</a> or in the app: Recipes → New this month.</p>{body}
<style>.nl{{columns:2 260px;padding-left:18px}}.nl li{{margin:0;break-inside:avoid}}.nl li a{{display:inline-block;padding:7px 0}}details{{border-top:1px solid #e5e7eb;padding:10px 0}}summary{{cursor:pointer;font-weight:600}}</style>""", None, "en")
        urls.append("/new/")
        import datetime, email.utils
        rfc = lambda m: email.utils.format_datetime(datetime.datetime(int(m[:4]), int(m[5:7]), 1, 9, tzinfo=datetime.timezone.utc))
        items = "".join(f"<item><title>{e(d['t'])}: {len([i for i in d['ids'] if i in recipe_url]):,} new tech cards</title><link>{BASE}/new/#{e(d['m'])}</link><guid isPermaLink=\"false\">toquebook-drop-{e(d['m'])}</guid><pubDate>{rfc(d['m'])}</pubDate><description>{e(d.get('intro', ''))}</description></item>" for d in drops)
        with open(os.path.join(OUT, "new", "feed.xml"), "w", encoding="utf-8") as f:
            f.write(f'<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>Toquebook · new tech cards</title><link>{BASE}/new/</link><description>A monthly drop of professional tech cards.</description>{items}</channel></rss>\n')

    yr, wk = PS.Y.load(ROOT, hsets)["north"], {}
    for i_, sid in enumerate(yr):
        for lg in ("en", "es"): wk.setdefault(SE.PATH[lg] + sid + "/", []).append(i_ + 1)
    cards_ = {}
    for a in rows:
        if a[0] not in recipe_url: continue
        at_ = (pic_of(a), (a[0] in NI_, fame(a)))
        cards_[recipe_url[a[0]]] = at_
        if a[0] in es_url: cards_[es_url[a[0]]] = at_
    site_find.build(OUT, wk, X.LESSONS, cards_)

    # 301s from addresses that changed on 04.12.2026 (letters like œ, æ, ß, â used to be dropped)
    redir = []
    for a in rows:
        if a[0] in recipe_url:
            old = f"/r/{old_slug(a[1].split(' · ')[0])}-{a[0]}/"
            if old != recipe_url[a[0]]: redir.append((old, recipe_url[a[0]]))
            old2 = f"/r/{slug(a[1].split(' · ')[0])}-{a[0]}/"  # before 09.12.2026 "Canapé · X" lived at /r/canape-<id>/
            if old2 != recipe_url[a[0]] and old2 != old: redir.append((old2, recipe_url[a[0]]))
        if a[0] in ES:
            old = f"/es/r/{old_slug(ES[a[0]]['n'].split(' · ')[0])}-{a[0]}/"
            if old != es_url[a[0]]: redir.append((old, es_url[a[0]]))
    renamed = json.load(open(os.path.join(ROOT, "tools", "site-data", "renamed-04-12-2026.json"), encoding="utf-8"))
    for rid, oldn in renamed.items():
        if rid in recipe_url:
            for fn in (slug, old_slug):
                old = f"/r/{fn(oldn.split(' · ')[0])}-{rid}/"
                if old != recipe_url[rid]: redir.append((old, recipe_url[rid]))
    # 301s for duplicate cards merged on 04.12.2026 (old id -> the card that was kept)
    merged = json.load(open(os.path.join(ROOT, "tools", "site-data", "merged-04-12-2026.json"), encoding="utf-8"))
    for rid, (keep, oldn) in merged.items():
        if keep in recipe_url:
            for fn in (slug, old_slug):
                redir.append((f"/r/{fn(oldn.split(' · ')[0])}-{rid}/", recipe_url[keep]))
    redir += [("/es/52-weeks/", "/es/52-semanas/"), ("/52-semanas/", "/es/52-semanas/")]
    redir += X.REF_REDIR  # 21.12: lesson reference pages -> their module guide
    for fslug_, clean in csl.items():
        if clean != fslug_: redir += [(f"/c/{fslug_}/", f"/c/{clean}/"), (f"/es/c/{fslug_}/", f"/es/c/{clean}/")]
    with open(os.path.join(OUT, "_redirects"), "w") as f:
        # link posters moved: site ones to /og-site/, tech card ones to the app project (see CARD_OG_DIR)
        f.write("".join(f"{a} /og-site/p/{b}.jpg 301\n" for a, b in (("/og/home.jpg", "home"), ("/og/tools.jpg", "tools"), ("/og-site/home.jpg", "home"), ("/og-site/tools.jpg", "tools"))))
        # short links for posts and outreach: Google Play with a UTM tag per channel (Play Console > acquisition > UTM)
        play = "https://play.google.com/store/apps/details?id=app.chefsheet&referrer=utm_source%3D{}%26utm_medium%3D{}%26utm_campaign%3Dfree_dec26"
        for path, src, med in (("reddit", "reddit", "post"), ("li", "linkedin", "post"), ("fb", "facebook", "group"),
                               ("tg", "telegram", "group"), ("wa", "whatsapp", "group"), ("school", "schools", "email")):
            f.write(f"/{path} {play.format(src, med)} 302\n")
        f.write("".join(f"{o} {n} 301\n{o.rstrip('/')} {n} 301\n" for o, n in sorted(set(redir))))
        # The splat rule must stay LAST: Cloudflare Pages counts every rule after the first
        # dynamic one as dynamic (limit 100) and silently drops the rest.
        f.write("/og/* " + OG_HOST + "/og/:splat 301\n")
    print(f"_redirects: {len(set(redir))} old addresses")

    # sitemap, robots, 404
    # 14.12 item 11: a sitemap index with one file per kind of page, so Search Console shows indexing per group
    # (pages and collections / English cards / Spanish cards) instead of one number for 10,000 addresses
    lm = lambda u: f"<lastmod>{LASTMOD[u]}</lastmod>" if u in LASTMOD else ""
    groups = {"pages": [], "cards-en": [], "cards-es": []}
    for u in dict.fromkeys(urls):
        if u in NOINDEX: continue
        groups["cards-en" if u.startswith("/r/") else "cards-es" if u.startswith("/es/r/") else "pages"].append(u)
    page_dates(groups["pages"])
    for g, us in groups.items():
        with open(os.path.join(OUT, f"sitemap-{g}.xml"), "w") as f:
            f.write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + "".join(f"<url><loc>{BASE}{u}</loc>{lm(u)}</url>\n" for u in us) + "</urlset>\n")
    with open(os.path.join(OUT, "sitemap.xml"), "w") as f:
        newest = lambda us: max((LASTMOD[u] for u in us if u in LASTMOD), default="")
        f.write('<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + "".join(f"<sitemap><loc>{BASE}/sitemap-{g}.xml</loc>{f'<lastmod>{newest(us)}</lastmod>' if newest(us) else ''}</sitemap>\n" for g, us in groups.items()) + "</sitemapindex>\n")
    with open(os.path.join(OUT, "_headers"), "w") as f:
        f.write(HEADERS)
    open(os.path.join(OUT, "robots.txt"), "w").write(G.robots(BASE))
    sample = [(short(a[1]), recipe_url[a[0]]) for a in rows if a[0] in (SAMPLE_ID, "0c385889", "c4fb9d7e", "a6f447b8", "c1de4cb5") and a[0] in recipe_url]
    open(os.path.join(OUT, "llms.txt"), "w", encoding="utf-8").write(G.llms(BASE, n_rec, len(cards), len(ES), sample))
    # legal pages: the text of the app's own files (privacy.html, terms.html in the root) in the frame of the site
    for f in ("privacy.html", "terms.html"):
        src = open(os.path.join(ROOT, f), encoding="utf-8").read()
        meta = lambda rx: html.unescape(re.search(rx, src).group(1))
        body = re.search(r"<main>(.*)</main>", src, re.S).group(1).replace('<p class="muted">', '<p class="sm">')
        page("/" + f, meta(r"<title>(.*?)</title>"), meta(r'<meta name="description" content="(.*?)"'), f'<article class="art legal">{body}</article>')
        fn = os.path.join(OUT, f); out = open(fn, encoding="utf-8").read().replace(f"{BASE}/{f}", f"{BASE}/{f[:-5]}")  # Pages serves /privacy, .html redirects there
        open(fn, "w", encoding="utf-8").write(out)
    page("/404.html", "Page not found | Toquebook", "This page does not exist.", '<section class="nf"><span class="fgo" data-mood="1" role="img" aria-label="Fuego, unimpressed"><img src="/fuego/fuego.webp" alt="" width="180" height="180"></span><h1>86\'d. Not on the menu.</h1><p class="lead">The page you opened does not exist. Try the <a href="/recipes/">tech cards</a>, the <a href="/tools/">calculators</a> or the <a href="/">home page</a>.</p><div class="nfs so" hidden></div><p><button class="btn" type="button" data-search="">Search the site</button></p></section><script src="/fuego/f.js" defer></script>')
    for f in os.listdir(os.path.join(OUT, "img/rich")):
        if f not in RICH: os.remove(os.path.join(OUT, "img/rich", f))
    lost = sorted(u for u in SHOWN if not os.path.exists(OUT + u) and (len(os.listdir(os.path.join(OUT, "img/big"))) > 300 or "/big/" not in u))
    if lost: sys.exit(f"{len(lost)} drawings are named by pages and do not exist: {lost[:8]}")
    n_files = sum(len(fs) for _, _, fs in os.walk(OUT))
    print(f"site/: {len(urls)} pages, {n_rec} tech cards, {len(cards)} collections, {n_files} files")
    if n_files > 19500: sys.exit("too many files for Cloudflare Pages (20,000)")


if __name__ == "__main__":
    main()
