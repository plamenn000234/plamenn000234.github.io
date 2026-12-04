"""Load a JSON file and save it back in the same layout it was written in (so diffs stay small)."""
import json

STYLES = {
    "spaced": lambda o: json.dumps(o, ensure_ascii=False),
    "compact": lambda o: json.dumps(o, ensure_ascii=False, separators=(",", ":")),
    "compact-nl": lambda o: json.dumps(o, ensure_ascii=False, separators=(",", ":")).replace('},"', '},\n"') + "\n",
    "spaced-nl": lambda o: json.dumps(o, ensure_ascii=False) + "\n",
    "compact-eol": lambda o: json.dumps(o, ensure_ascii=False, separators=(",", ":")) + "\n",
}
_style = {}


def load(p):
    raw = open(p, encoding="utf-8").read()
    o = json.loads(raw)
    _style[p] = next((k for k, f in STYLES.items() if f(o) == raw), "spaced")
    return o


def save(p, o):
    open(p, "w", encoding="utf-8").write(STYLES[_style.get(p, "spaced")](o))
