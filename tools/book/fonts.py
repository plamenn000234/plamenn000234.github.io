"""Static cuts of the app's variable fonts for the PDF book (tools/book/fonts). Run once from the repo root after a font changes:
pip install fonttools brotli && python3 tools/book/fonts.py"""
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
S, O = 'app/public/fonts/', 'tools/book/fonts/'
for wd, wg in [(100, 400), (100, 600), (100, 700), (75, 600), (75, 700), (85, 400)]:
    for f, tail in ('latin', ''), ('latin-ext', '-ext'):
        t = instancer.instantiateVariableFont(TTFont(S + f'ibm-plex-sans-{f}-wdth.woff2'), {'wdth': wd, 'wght': wg})
        for n in t['name'].names:
            if n.nameID in (1, 4, 6, 16): n.string = f'PlexBook-{wd}-{wg}' + tail  # one name per cut, or the PDF mixes them up
        for c in t['cmap'].tables:
            if c.isUnicode() and 0x2D in c.cmap: c.cmap[0x2011] = c.cmap[0x2D]  # the non-breaking hyphen is not in the web subset
        t.flavor = 'woff2'; t.save(O + f'plex-{wd}-{wg}{tail}.woff2')
t = instancer.instantiateVariableFont(TTFont(S + 'archivo-cond-latin-wght.woff2'), {'wght': 800})
t.flavor = 'woff2'; t.save(O + 'archivo-cond-800.woff2')
