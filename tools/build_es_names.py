"""Spanish names of products and ingredients for the app: tools/site-data/es/ing.json (names the Spanish cards use) and
tools/es_names.txt ("English name | Nombre en español", a line for each) make app/src/core/esNames.json.
Only names in use go in. The app loads the file only when it speaks Spanish (core/i18n.svelte.ts, pn()).
Run after a change of either file or of the recipes: python3 tools/build_es_names.py. With --check it only compares (CI)."""
import collections, glob, json, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "app/src/core/esNames.json")
ES = os.path.join(ROOT, "tools/site-data/es")


def names():
    """English -> Spanish for every translated name. es_names.txt wins over ing.json."""
    d = json.load(open(os.path.join(ES, "ing.json"), encoding="utf-8"))
    for n, line in enumerate(open(os.path.join(ROOT, "tools/es_names.txt"), encoding="utf-8"), 1):
        if not line.strip() or line.startswith("#"):
            continue
        en, sep, es = line.partition(" | ")
        if not sep or not en.strip() or not es.strip():
            sys.exit(f"tools/es_names.txt:{n}: expected 'English | Español': {line.strip()}")
        d[en.strip()] = es.strip()
    return d


def in_use():
    ix = json.load(open(os.path.join(ROOT, "index.json"), encoding="utf-8"))
    use = collections.Counter(p[0] for p in ix["products"])
    for f in glob.glob(os.path.join(ROOT, "r/*.json")):
        for card in json.load(open(f, encoding="utf-8")).values():
            for part in card["c"]:
                use.update(x[0] for x in part[2])
    return use


def main():
    d, use = names(), in_use()
    # a name that is the same in both languages ("Sriracha") needs no line
    out = {k: d[k] for k in sorted(use) if d.get(k) and d[k] != k}
    text = json.dumps(out, ensure_ascii=False, separators=(",", ":")) + "\n"
    have = sum(n for k, n in use.items() if k in d)
    print(f"{len(out)} Spanish names, {100 * have / sum(use.values()):.1f}% of all lines, {len(text.encode()) / 1e3:.0f} KB")
    if "--check" in sys.argv:
        if not os.path.exists(OUT) or open(OUT, encoding="utf-8").read() != text:
            sys.exit("app/src/core/esNames.json is old: run python3 tools/build_es_names.py")
    else:
        open(OUT, "w", encoding="utf-8").write(text)


if __name__ == "__main__":
    main()
