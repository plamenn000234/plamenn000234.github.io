"""One-off (04.12.2026), Plamen's cooling rule for every card: from 60 °C to below 10 °C within 90 min
(blast chiller), then store at 0–4 °C. Replaces the five older variants (< 5 °C / 90 min, < 4 °C, < 8 °C / 2 h,
10 °C / 2 h, two-stage 21 °C / 2 h then 5 °C / 4 h)."""
import os, re, sys
sys.path.insert(0, os.path.dirname(__file__))
from cardfix import CARDS, DIRTY, save

RX = re.compile(r"(?P<pre>\bto\s+(?:below\s+|under\s+|<\s*|≤\s*)?|(?:below|under)\s+|[<≤]\s*)(?P<t>[3-9]|10|21)\s*°C(?P<core>\s*core)?\s*(?:within|in)\s*(?P<n>\d+)\s*(?:min|minutes|h|hours?)\b"
                r"(?P<then>,?\s*then\s+(?:chill\s+)?(?:to\s+)?(?:below\s+|<\s*|≤\s*)?\d\s*°C\s*(?:within|in)\s*(?:the\s+next\s+|a\s+further\s+)?\d+\s*(?:more\s+)?(?:h|hours?)\b)?")
n = 0


def fix(txt):
    global n
    def rep(m):
        global n
        ctx = txt[max(0, m.start() - 80):m.end()]
        if not re.search(r"cool|chill|blast|ice bath|fridge|refrigerat", ctx, re.I) or re.search(r"freez|−18|-18", txt[max(0, m.start() - 40):m.end() + 10]):
            return m.group(0)
        if m.group("t") == "10" and m.group("n") == "90":
            return m.group(0)
        n += 1
        pre = "to below " if m.group("pre").strip().startswith("to") else "below "
        return f"{pre}10 °C{m.group('core') or ''} within 90 min"
    return RX.sub(rep, txt)


for rid, (f, c) in CARDS.items():
    if c.get("st"):
        s = fix(c["st"])
        if s != c["st"]: c["st"] = s; DIRTY.add(f)
    for comp in c["c"]:
        new = [fix(s) for s in comp[3]]
        if new != comp[3]: comp[3] = new; DIRTY.add(f)
save()
print("cooling phrases", n)
