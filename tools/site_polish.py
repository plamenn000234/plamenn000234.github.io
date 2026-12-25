"""Site polish from the 09.12 design check (skills toquebook-taste + toquebook-motion-polish).

POLISH_CSS goes last in s.css, so it settles: focus rings, 44 px tap targets, one button system, chips that are
not buttons, press feedback, touch fixes, reduced motion. gate_hover() moves every top-level :hover rule into
@media (hover:hover) and (pointer:fine), so a tap on a phone never leaves a hover look stuck. units_nbsp() keeps a
number and its unit on one line ("4 °C", "12 h") in method steps and storage lines.
"""
import re

POLISH_CSS = r"""
.ingapp{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:18px 0 0;padding-top:14px;border-top:1px dashed var(--line)}.ingapp small{flex-basis:100%;color:var(--muted);font-size:13px}.ingapp .pc{font-variant-numeric:tabular-nums}@media print{.ingapp{display:none}}
/* ---- polish 09.12: one system ---- */
button,input,select,textarea{font-family:inherit}
html{-webkit-tap-highlight-color:transparent}
a,button,input,select,label,[role=button]{touch-action:manipulation}
button,.btn{-webkit-user-select:none;user-select:none}
.skip{position:absolute;left:12px;top:-60px;z-index:60;background:var(--surface);color:var(--ink);border:2px solid var(--acc);border-radius:10px;padding:10px 14px;font-weight:700}.skip:focus{top:10px;text-decoration:none}
main{scroll-margin-top:12px}
h2{font-size:24px}h3{font-size:16px}
/* focus you can see on every ground: light pages, the dark hero, the dark calls to action */
:focus-visible{outline:3px solid var(--acc);outline-offset:3px;border-radius:6px}
.btn:focus-visible{border-radius:999px}
.hero,.cta,.hcd,.tkt label{--acc:#FF7A33}
.hero :focus-visible,.cta :focus-visible,.hcd :focus-visible{outline-color:#fff}
input[type=range]:focus-visible{outline:3px solid #fff;outline-offset:4px}
.cta a:not(.btn){color:#FF8A4C}
.tkt .sr{color:#666}
@media (prefers-color-scheme:dark){.cta{--acc:#B23A0A}.cta a:not(.btn){color:#B23A0A}.cta :focus-visible{outline-color:#14171B}}
/* tap targets: 44 px or more on a phone */
header.top .logo{min-height:44px}
nav.m a{display:inline-flex;align-items:center;min-height:44px}@media (max-width:760px){nav.m a.mp{display:none}}
.hs{width:44px;height:44px}
.btn.sh{min-height:44px}
@media (max-width:360px){nav.m{gap:6px;font-size:12.5px}nav.m a:last-of-type{display:none}header.top .w{gap:4px}.logo{font-size:15px;gap:6px}.hs{width:40px;margin:0}html[lang=de] nav.m{font-size:12px;gap:5px}}
.lng a{display:inline-flex;align-items:center;min-height:44px;padding:0 4px;font-size:15px}
.fl{gap:10px}.fl a{display:inline-flex;align-items:center;min-height:44px;min-width:48px;justify-content:center;padding:0 12px;border-radius:999px}
.soc a{min-height:44px}
.btn,.cact .btn,.calcs .btn{min-height:44px}
.scale input,.pm{min-height:44px}
.rj a,.jump a{display:inline-flex;align-items:center;min-height:44px}
a.chip{display:inline-flex;align-items:center;min-height:44px}
a.mlink{display:inline-block;padding:11px 0}a.mlink,a.ios{color:#B23A0A}@media (prefers-color-scheme:dark){a.mlink,a.ios{color:var(--acc)}}
.cta .ios,.acts .ios{display:inline-flex;align-items:center;min-height:44px}
.fg div>a{padding:11px 0}
.tkt h2 a{display:inline-block;padding:7px 0}
@media (max-width:700px){.tkt input[type=range],.bq input[type=range]{height:44px}}
.hcd>a:focus-visible{outline:3px solid #B23A0A;outline-offset:3px;border-radius:18px}
@media (prefers-color-scheme:dark){.hcd>a:focus-visible{outline-color:#FF7A33}}
/* chips that are only facts (portions, kcal, allergens) do not look like buttons */
span.chip{background:transparent;border-color:transparent;border-radius:6px;padding:4px 2px;color:var(--muted)}
span.chip+span.chip::before{content:"·";margin-right:8px;color:var(--line)}
span.chip.a{background:var(--accs);color:var(--acc);padding:4px 10px}
span.chip.al{background:var(--bg);color:var(--ink2);padding:4px 10px}span.chip.al::before{content:none}
/* tiles (collections, calculators) are cards, not buttons */
.calcs .btn{border-radius:14px;font-weight:600;max-width:100%;min-width:0;overflow-wrap:anywhere;-webkit-hyphens:auto;hyphens:auto}
/* press feedback: the interface heard the tap */
.btn,.card a,a.card,ul.list a,a.coll,a.chip,.pm,.hs,.soc a,.fl a{transition:transform 140ms cubic-bezier(.23,1,.32,1)}
.btn:active,a.card:active,ul.list a:active,a.coll:active,a.chip:active,.pm:active,.hs:active,.soc a:active,.fl a:active{transform:scale(.97)}
/* the search overlay follows the phone's real height */
.hsb{max-height:calc(100dvh - 90px)}
/* the enquiry form: 16 px, so iPhone does not zoom into the field */
.enq input,.enq select,.enq textarea,label.f input,label.f select{font-size:16px}
/* "reduce motion": things appear, nothing travels or bounces */
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:.01ms!important;animation-iteration-count:1!important;animation-delay:0s!important;transition-duration:.01ms!important;scroll-behavior:auto!important}.btn:active,a.card:active,ul.list a:active,a.coll:active,a.chip:active,.pm:active{transform:none}}
"""


def gate_hover(css):
    """Wrap every top-level rule with :hover in @media (hover:hover) and (pointer:fine). Rules already inside an
    at-rule stay where they are (an @media (hover:hover) block is already gated; others nest fine in modern CSS)."""
    out, i, n, depth, start = [], 0, len(css), 0, 0
    hov = []
    while i < n:
        c = css[i]
        if c == "{":
            depth += 1
        elif c == "}":
            depth -= 1
            if depth == 0:
                rule = css[start:i + 1]
                sel = rule.split("{", 1)[0]
                if ":hover" in sel and not sel.strip().startswith("@"):
                    parts = [s for s in sel.split(",")]
                    hv = [s for s in parts if ":hover" in s]
                    rest = [s for s in parts if ":hover" not in s]
                    body = rule[len(sel):]
                    hov.append(",".join(hv) + body)
                    if rest: out.append(",".join(rest) + body)
                else:
                    out.append(rule)
                start = i + 1
        i += 1
    out.append(css[start:])
    if hov:
        out.append("@media (hover:hover) and (pointer:fine){" + "".join(h.strip() for h in hov) + "}")
    return "".join(out)


_UNIT = re.compile(r"(\d)[ ](°C|°F|°|h|min|sec|s|g|kg|ml|l|cl|dl|cm|mm|%|pcs|portions?)(?![\w])")


def units_nbsp(text):
    """'4 °C' -> '4 °C': the number and its unit never break across lines."""
    return _UNIT.sub(lambda m: m.group(1) + " " + m.group(2), text)


_MLINK = re.compile(r'<a href="([^"]+)">([^<]{1,80}?→)</a>')


def mark_arrow_links(html):
    """Bare text links that end in an arrow ("All 102 collections →") get a 44 px tall tap area."""
    return _MLINK.sub(lambda m: f'<a class="mlink" href="{m.group(1)}">{m.group(2)}</a>', html)


# frontend-design review 09.12.2026: services as a menu card (9), one dark block per page: the hero (10),
# the lower home page as one row of three columns under a rule instead of three stacked boxes (12)
FD_CSS = """
ol.menu{list-style:none;margin:22px 0 8px;padding:6px 22px;background:#FFFFFF;border:1px solid var(--line);border-radius:6px}
ol.menu>li{padding:20px 0;border-bottom:1px dashed var(--line)}ol.menu>li:last-child{border-bottom:0}
ol.menu .mh{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}
ol.menu h2{margin:0;font-size:21px;letter-spacing:-.015em}
ol.menu .ld{flex:1 1 40px;min-width:40px;border-bottom:2px dotted #B9C0C8;transform:translateY(-5px)}
ol.menu .mp{font:700 17px var(--num);letter-spacing:-.03em;white-space:nowrap}
ol.menu li.free .mp{color:var(--acc)}
ol.menu .md{margin:8px 0 0;color:var(--ink2);max-width:62ch}ol.menu .note{margin:6px 0 0}
ol.menu .btn{margin-top:14px}
@media(max-width:560px){ol.menu{padding:4px 16px}ol.menu .ld{display:none}ol.menu .mp{flex-basis:100%}}
@media (prefers-color-scheme:dark){ol.menu{background:var(--surface)}ol.menu .ld{border-color:#4A515A}}
.hcd a{background:var(--surface);color:var(--ink);border:1px solid var(--line)}
.hcd a::before{background:radial-gradient(closest-side,rgba(255,122,51,.10),transparent)}
.hcd .hk{color:var(--muted)}.hcd .he{color:var(--ink2)}.hcd .hl{color:#B23A0A}
@media (prefers-color-scheme:dark){.hcd .hl{color:#FF7A33}}
.hcd>a:focus-visible{outline-color:var(--acc)}
.trio{display:grid;gap:28px;margin:44px 0 12px;grid-template-columns:1fr}
@media(min-width:860px){.trio{grid-template-columns:repeat(3,1fr)}}
.trio>div{border-top:2px solid var(--ink);padding-top:16px;display:flex;flex-direction:column}
.trio h2{margin:0 0 8px;font-size:20px}.trio p{margin:0 0 4px;color:var(--ink2)}.trio .acts{margin:14px 0 0}
"""
