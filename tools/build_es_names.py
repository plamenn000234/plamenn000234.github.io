"""Spanish names of products and ingredients for the app: tools/site-data/es/ing.json (names the Spanish cards use) and
tools/es_names.txt ("English name | Nombre en español", a line for each) make app/src/core/esNames.json.
The Spanish cards (tools/site-data/es/<collection>.json) also get es/titles.json (their names, for lists and the search) and
es/notes.json (small notes of the parts, from tools/es_notes.txt).
Only names in use go in. The app loads the file only when it speaks Spanish (core/i18n.svelte.ts, pn()).
Run after a change of either file or of the recipes: python3 tools/build_es_names.py. With --check it only compares (CI)."""
import collections, glob, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "app/src/core/esNames.json")
ES = os.path.join(ROOT, "tools/site-data/es")


def names():
    """English -> Spanish for every translated name. es_names.txt wins over ing.json."""
    d = json.load(open(os.path.join(ES, "ing.json"), encoding="utf-8"))
    d.update(pairs("tools/es_names.txt"))
    return d


def in_use():
    ix = json.load(open(os.path.join(ROOT, "index.json"), encoding="utf-8"))
    use = collections.Counter(p[0] for p in ix["products"])
    for f in glob.glob(os.path.join(ROOT, "r/*.json")):
        for card in json.load(open(f, encoding="utf-8")).values():
            for part in card["c"]:
                use.update(x[0] for x in part[2])
    return use


def pairs(path):
    """The lines "English | Español" of a list. Spanish text may not lose or add a number (#)."""
    out = {}
    for n, line in enumerate(open(os.path.join(ROOT, path), encoding="utf-8"), 1):
        if not line.strip() or line.startswith("# Spanish"):
            continue
        en, sep, es = line.rstrip("\n").partition(" | ")
        if not sep or not es.strip() or en.count("#") != es.count("#"):
            sys.exit(f"{path}:{n}: expected 'English | Español' with the same numbers: {line.strip()}")
        out[en] = es
    return out


def cards():
    """The Spanish cards: their names (es/titles.json) and the small notes of their parts (es/notes.json, whole notes, # = a number)."""
    seg, titles, notes, left = pairs("tools/es_notes.txt"), {}, {}, collections.Counter()
    for f in sorted(os.listdir(ES)):
        src = os.path.join(ROOT, "r", f)
        if not f.endswith(".json") or not os.path.exists(src):
            continue
        en = json.load(open(src, encoding="utf-8"))
        for rid, card in json.load(open(os.path.join(ES, f), encoding="utf-8")).items():
            if rid not in en:
                continue
            titles[rid] = card["n"]
            for part in en[rid]["c"]:
                for note in part[1]:
                    k = re.sub(r"\d[\d.,]*\d|\d", "#", note)
                    t = " · ".join(seg.get(x, x) for x in k.split(" · ")).replace("Tanda · ", "")
                    left.update(x for x in k.split(" · ") if x not in seg and re.search(r"[A-Za-z]{3}", x))
                    if t != k:
                        notes[k] = t
    return titles, notes, left


def move(check):
    """A card that went to another collection takes its Spanish text along (the app looks for it in the file of the collection)."""
    home = {rid: os.path.basename(f) for f in glob.glob(os.path.join(ROOT, "r/*.json")) for rid in json.load(open(f, encoding="utf-8"))}
    files = {f: json.load(open(os.path.join(ES, f), encoding="utf-8")) for f in os.listdir(ES) if os.path.exists(os.path.join(ROOT, "r", f))}
    for f, rid in [(f, rid) for f, cards_ in files.items() for rid in cards_ if home.get(rid, f) != f]:
        if check:
            sys.exit(f"{rid} went from {f} to {home[rid]}: run python3 tools/build_es_names.py")
        files.setdefault(home[rid], {}).setdefault(rid, files[f].pop(rid))
        for x in (f, home[rid]):
            open(os.path.join(ES, x), "w", encoding="utf-8").write(json.dumps(files[x], ensure_ascii=False, separators=(",", ":")) + "\n")
        print(f"{rid}: {f} -> {home[rid]}")


def write(path, data, check):
    text = json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n"
    if check:
        if not os.path.exists(path) or open(path, encoding="utf-8").read() != text:
            sys.exit(f"{os.path.relpath(path, ROOT)} is old: run python3 tools/build_es_names.py")
    else:
        open(path, "w", encoding="utf-8").write(text)
    return len(text.encode()) / 1e3


def main():
    check = "--check" in sys.argv
    d, use = names(), in_use()
    # a name that is the same in both languages ("Sriracha") needs no line
    out = {k: d[k] for k in sorted(use) if d.get(k) and d[k] != k}
    have = sum(n for k, n in use.items() if k in d)
    print(f"{len(out)} Spanish names, {100 * have / sum(use.values()):.1f}% of all lines, {write(OUT, out, check):.0f} KB")
    move(check)
    titles, notes, left = cards()
    kb = write(os.path.join(ES, "titles.json"), titles, check) + write(os.path.join(ES, "notes.json"), notes, check)
    print(f"{len(titles)} Spanish cards, {len(notes)} notes, {len(left)} note parts without Spanish, {kb:.0f} KB")
    if "-v" in sys.argv:
        print("\n".join(left))


if __name__ == "__main__":
    main()
