"""The one way to write index.json: whole amounts as 100, not 100.0 (every phone downloads this file first)."""
import json


def short(x):
    if isinstance(x, float) and x.is_integer():
        return int(x)
    return [short(y) for y in x] if isinstance(x, list) else x


def write_index(data, path="index.json"):
    data = {**data, "r": [short(row) for row in data["r"]]}
    with open(path, "w", encoding="utf-8") as f:
        f.write(json.dumps(data, ensure_ascii=False, separators=(",", ":")))
