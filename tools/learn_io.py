"""Learn data on disk: learn.json is the course index, lessons/<module id>.json holds the lesson text.

The app loads learn.json when Learn opens (titles, key lines, tables, questions, practice, glossary, syllabus map)
and one lessons/<module>.json when a lesson of that module opens: the key points ("p"), the common mistakes ("x")
and the "In depth" layer ("d"). Scripts work on the whole course: load() joins the two, save() splits it again.
"""
import glob
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
INDEX = os.path.join(ROOT, "learn.json")
BODY_DIR = os.path.join(ROOT, "lessons")
BODY = ("p", "x", "d")  # lesson fields that live in lessons/<module>.json


def _dump(o, path):
    with open(path, "w", encoding="utf-8") as f:
        json.dump(o, f, ensure_ascii=False, separators=(",", ":"))


def load():
    """The whole course, lesson text included."""
    d = json.load(open(INDEX, encoding="utf-8"))
    for m in d["mods"]:
        p = os.path.join(BODY_DIR, m["id"] + ".json")
        if not os.path.exists(p):
            continue
        body = json.load(open(p, encoding="utf-8"))
        for l in m["L"]:
            for k, v in (body.get(l["id"]) or {}).items():
                l[k] = v
    return d


def save(d):
    """Write learn.json without the lesson text and one lessons/<module>.json per module; drop files of removed modules."""
    os.makedirs(BODY_DIR, exist_ok=True)
    keep = set()
    for m in d["mods"]:
        body = {}
        for l in m["L"]:
            body[l["id"]] = {k: l.pop(k) for k in BODY if k in l}  # every lesson has an entry, even an empty one
        _dump(body, os.path.join(BODY_DIR, m["id"] + ".json"))
        keep.add(m["id"] + ".json")
        # put the text back so the caller can keep using d
        for l in m["L"]:
            l.update(body.get(l["id"], {}))
    idx = {**d, "mods": [{**m, "L": [{k: v for k, v in l.items() if k not in BODY} for l in m["L"]]} for m in d["mods"]]}
    _dump(idx, INDEX)
    for f in glob.glob(os.path.join(BODY_DIR, "*.json")):
        if os.path.basename(f) not in keep:
            os.remove(f)
