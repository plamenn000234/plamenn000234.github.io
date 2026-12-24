"""52 weeks of dinners: /52-weeks/ and /es/52-semanas/. One ready set for every week of the year, as tickets on twelve rails,
with a calendar file a phone can subscribe to.

The order comes from tools/sets/year.json: {"year": 2027, "north": [52 set ids], "south": [...], "why": {"13": ["Easter week", "Semana de Pascua"]}}.
Position 0 is ISO week 1 (Monday 4 January 2027). Set texts come from tools/site-data/sets.json, like the set pages."""
import datetime, html, json, os

e = html.escape
PATH = {"en": "/52-weeks/", "es": "/es/52-semanas/"}
T = {"en": dict(nav="52 weeks of dinners", wk="Week {w}"), "es": dict(nav="52 semanas de cenas", wk="Semana {w}")}


def now_week(d=None):
    """The ISO week of today; week 53 (it exists in 2026) already shows week 1."""
    w = (d or datetime.date.today()).isocalendar()[1]
    return w if w <= 52 else 1


def load(root, sets):
    """year.json, or a stand-in made of the sets there are (repeats) until it is written."""
    p = os.path.join(root, "tools/sets/year.json"); ids = [s["id"] for s in sets]
    if os.path.exists(p):
        y = json.load(open(p, encoding="utf-8"))
        for k in ("north", "south"):
            bad = [i for i in y[k] if i not in ids]
            if bad or len(y[k]) != 52: raise SystemExit(f"year.json {k}: {len(y[k])} weeks, unknown sets {bad}")
        return y
    print("year.json is missing: the year is filled with the sets there are")
    order = (ids * 2)[:52]
    return {"year": 2027, "north": order, "south": order[26:] + order[:26], "why": {}}
