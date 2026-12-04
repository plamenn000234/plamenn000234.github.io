"""Storage text (st) starts with the real shelf life, in one format.
- The first clause that gives a cold storage temperature and a time ("0–4 °C 72 h", "−18 °C 2 months") moves to the front
  when the text began with hot holding, reheating, blast chilling or cooling.
- Times: up to 72 h in hours (1 day = 24 h, 2 days = 48 h, 3 days = 72 h), longer in days; "0–4 °C, 72 h" -> "0–4 °C 72 h"."""
import re, sys, os
sys.path.insert(0, os.path.dirname(__file__))
import cardfix as cf

SHELF = re.compile(r"(?:−|-)?\d+(?:–\d+)? ?°C,? (?:for )?\d+(?:–\d+)? ?(?:h|hours?|days?|weeks?|months?)\b")
BAD_FIRST = re.compile(r"^\s*(?:hot[- ]hold|hold\b|keep hot|reheat|regenerat|blast[- ]chill|chill\b|cool|cooled|serve)", re.I)
WORD = {"1": "24", "2": "48", "3": "72"}

def norm(st):
    st = re.sub(r"(°C), (\d)", r"\1 \2", st)
    st = re.sub(r"\b([123]) days?\b", lambda m: WORD[m.group(1)] + " h", st)
    st = re.sub(r"\b1 day\b", "24 h", st)
    st = re.sub(r"\b(\d{2,3}) h\b", lambda m: (f"{int(m.group(1)) // 24} days" if int(m.group(1)) > 72 and int(m.group(1)) % 24 == 0 else m.group(0)), st)
    return st

def clauses(st):
    # split into sentences, keep the full stop
    return [s.strip() for s in re.split(r"(?<=[.])\s+", st) if s.strip()]

FILLER = re.compile(r"(?i)(then|chilled|chill|cooked|store|stored|keep|kept|refrigerate|refrigerated|fridge|in the fridge|covered|and|after blast chilling)")
PROCESS = re.compile(r"(?i)within|cool|chill|blast|portion|label|vacuum|cover")
AMB = re.compile(r"(?i)\bambient\b[^;.]*?\d+ ?(?:h|days?|weeks?)\b")

def reorder(st):
    if not BAD_FIRST.match(st):
        return st
    sents = clauses(st)
    for i, s in enumerate(sents):
        parts = [p.strip() for p in s.rstrip(".").split(";")]
        for j, p in enumerate(parts):
            m = SHELF.search(p) or AMB.search(p)
            if not m or re.search(r"hot|≥ ?6\d|above 6\d", p[:m.end()], re.I):
                continue
            if i == 0 and j == 0 and m.start() == 0:
                return st
            lead = p[:m.start()].strip().rstrip(",;: ")
            tail = p[m.end():].strip().lstrip(",; ")
            if not lead or FILLER.fullmatch(lead):
                shelf, keep = p[m.start():m.end()], ""
            elif PROCESS.search(lead):
                shelf, keep = p[m.start():m.end()], lead
            else:  # shelf life of a side item ("Cracklings 0–4 °C 7 days"): not the dish's own
                continue
            keep = ", ".join(x for x in (keep, tail) if x)
            rest_parts = parts[:j] + ([keep] if keep else []) + parts[j + 1:]
            rest_s = "; ".join(x for x in rest_parts if x)
            new_sents = sents[:i] + ([rest_s[:1].upper() + rest_s[1:] + "."] if rest_s else []) + sents[i + 1:]
            return shelf[:1].upper() + shelf[1:] + ". " + " ".join(new_sents)
    return st

n = 0
for rid, (f, c) in cf.CARDS.items():
    st = c.get("st")
    if not st:
        continue
    new = norm(reorder(st))
    if new != st:
        c["st"] = new; cf.DIRTY.add(f); n += 1
print(n)
if "--dry" not in sys.argv:
    cf.save()
