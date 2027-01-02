"""Kitchen words of the tech cards in plain words, under the method of a recipe page (EN, ES).

The list and the meanings come from the app (app/src/core/plain.ts, exported to tools/site-data/plain.json).
Spanish pages have their own search patterns here, because the steps there are in Spanish.
"""
import html, json, re
from pathlib import Path

W = json.loads((Path(__file__).parent / "site-data/plain.json").read_text(encoding="utf-8"))
ES = {
    "GN": ("GN", r"\bGN\b"),
    "Combi": ("Horno mixto", r"\bhornos? mixtos?\b|\bcombi\b"),
    "Convection": ("Convección", r"\bconvección\b"),
    "Core": ("Corazón", r"\bcorazón\b[^.;]{0,24}\d"),
    "(record)": ("(registrar)", r"\(registr\w+\)"),
    "Hold hot": ("Mantener caliente", r"\bmant\w+[^.;]{0,24}(≥|a|de) ?6[035]\b|\bmantener en caliente\b"),
    "Blast-chill": ("Abatir", r"\babat\w+|\benfri\w+[^.;]{0,30} 10 °C"),
    "Regenerate": ("Regenerar", r"\bregener\w+"),
    "Sweat": ("Pochar, rehogar", r"\b(poch|rehog)\w+[^.;]{0,40}(ceboll|chalot|puerro|verdur|ajo|apio|zanahoria)"),
    "Deglaze": ("Desglasar", r"\bdesglas\w+"),
    "Refresh": ("Refrescar", r"\brefresc\w+"),
    "Pass, chinois": ("Chino, tamiz", r"\bpor (un|el) (chino|tamiz|colador)\b"),
    "Mount with butter": ("Montar con mantequilla", r"\bmont\w+ con (la )?mantequilla"),
    "Nappe": ("Napar", r"\bnap(ar|e|ado|ante)\b"),
    "Roux": ("Roux", r"\broux\b"),
    "Liaison": ("Liaison", r"\bliaison\b"),
    "Temper": ("Templar", r"\btempl(ar|e)\b[^.]{0,50}(yema|huevo|yogur|nata|sopa|salsa)|\byemas?\b[^.]{0,60}\btemplar\b"),
    "Bain-marie": ("Baño maría", r"\bbaño (de )?maría\b"),
    "Salamander": ("Salamandra", r"\bsalamandra\b"),
    "Cartouche": ("Cartouche", r"\bcartouche\b"),
    "Mirepoix": ("Mirepoix", r"\bmirepoix\b"),
    "Brunoise": ("Brunoise", r"\bbrunoise\b"),
    "Julienne": ("Juliana", r"\bjuliana\b"),
    "Concassé": ("Concassé", r"\bconcass"),
    "Blind-bake": ("Hornear en blanco", r"\bhorne\w+[^.;]{0,20} (en blanco|a ciegas)\b"),
    "Quenelle": ("Quenelle", r"\bquenelle"),
}
TXT = dict(en="Kitchen words here", es="Palabras de cocina aquí")
RX = {"en": [(x["w"], re.compile(x["re"], re.I if x["i"] else 0), x["en"]) for x in W],
      "es": [(ES[x["w"]][0], re.compile(ES[x["w"]][1], re.I), x["es"]) for x in W if x["w"] in ES]}


def words(steps, lang):
    """The kitchen words in these steps, in the order the cook meets them."""
    text = " \n".join(steps)
    hits = [(m.start(), w, t) for w, r, t in RX[lang] for m in [r.search(text)] if m]
    return [(w, t) for _, w, t in sorted(hits, key=lambda x: x[0])]


def _n(w):  # "(record)" stands in brackets in a step; as a word of the list it stands alone
    return w.strip("()").capitalize() if w.startswith("(") else w
def block(steps, lang):
    ws = words(steps, lang)
    if not ws: return ""
    e = html.escape
    return (f'<details class="kw"><summary><span><b>{TXT[lang]}:</b> {e(", ".join(_n(w) for w, _ in ws))}</span></summary><dl>'
            + "".join(f"<dt>{e(_n(w))}</dt><dd>{e(t)}</dd>" for w, t in ws) + "</dl></details>")


CSS = ".kw{margin:0 0 14px;border-radius:8px;background:var(--bg);font-size:15px}.kw summary{padding:8px 14px;cursor:pointer;line-height:1.4}.kw dl{margin:0;padding:2px 14px 10px}.kw dt{font-weight:700}.kw dd{margin:0 0 8px;color:var(--ink2)}"
