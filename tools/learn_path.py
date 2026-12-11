#!/usr/bin/env python3
"""Keeps learn.json's course order in one place: the levels ("lv").

Each level lists its module ids in learning order. This script
- orders the modules array the same way and numbers them 1..N (the number is only shown, progress is kept by id),
- rewrites the "Learning path" table of the first lesson (first-month) from the levels,
- checks that every module is in exactly one level, that lesson ids are unique and that station practice cards exist.
Run it after adding a module or a lesson:  python3 tools/learn_path.py
"""
import json
import os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PATH = os.path.join(ROOT, "learn.json")

# The first weeks of Level 1, by module id; the rest of each level follows as one block.
# Modules not added yet are skipped: m21 cooking methods, m22 soups, m23 eggs, rice & grains, m24 potatoes & sides,
# m25 pastry foundations.
WEEKS = [("Day 1", ["m1", "m2", "m3"]), ("Week 1", ["m21", "m7", "m24"]), ("Week 2", ["m4", "m5", "m23"]),
         ("Week 3", ["m6", "m22"]), ("Week 4", ["m9", "m18", "m25"])]


def main():
    d = json.load(open(PATH, encoding="utf-8"))
    mods = {m["id"]: m for m in d["mods"]}
    order = [mid for lv in d["lv"] for mid in lv["m"]]
    missing = [m for m in mods if m not in order]
    extra = [m for m in order if m not in mods]
    dup = sorted({m for m in order if order.count(m) > 1})
    if missing or extra or dup:
        sys.exit(f"levels: missing {missing}, unknown {extra}, twice {dup}")
    d["mods"] = [mods[mid] for mid in order]
    for i, m in enumerate(d["mods"], 1):
        m["n"] = i; m["t"] = m["t"].strip()
    ids = [l["id"] for m in d["mods"] for l in m["L"]]
    dl = sorted({i for i in ids if ids.count(i) > 1})
    if dl:
        sys.exit(f"lesson ids used twice: {dl}")
    # station practice ("pr") points at tech cards by id: they must exist in the library
    idx = json.load(open(os.path.join(ROOT, "index.json"), encoding="utf-8"))
    have = {r[0] for r in idx["r"]} | set((idx.get("gone") or {}).keys())
    bad = [(l["id"], r) for m in d["mods"] for l in m["L"] for r in (l.get("pr") or {}).get("r", []) if r not in have]
    if bad:
        sys.exit(f"station practice cards not in index.json: {bad}")

    def name(mid):
        m = mods[mid]
        return f'{m["n"]} {m["t"]}'
    rows, used = [], set()
    for when, lst in WEEKS:
        lst = sorted((x for x in lst if x in mods), key=lambda x: mods[x]["n"])
        if lst:
            rows.append([when, " · ".join(name(x) for x in lst)]); used.update(lst)
    for lv in d["lv"]:
        rest = [x for x in lv["m"] if x not in used]
        if not rest:
            continue
        a, b = mods[rest[0]]["n"], mods[rest[-1]]["n"]
        rows.append([lv["t"], (f"modules {a}–{b}" if a != b else f"module {a}") + ": " + lv["k"]])
    fm = next(l for l in mods["m1"]["L"] if l["id"] == "first-month")
    fm["tb"] = [{"c": "Learning path", "h": ["When", "Modules"], "r": rows}]
    with open(PATH, "w", encoding="utf-8") as f:
        json.dump(d, f, ensure_ascii=False, separators=(",", ":"))
    # the counts Today shows without loading learn.json
    with open(os.path.join(os.path.dirname(PATH), "app/src/core/learnCount.ts"), "w", encoding="utf-8") as f:
        f.write("// Written by tools/learn_path.py from learn.json: do not edit by hand.\n"
                f"export const LEARN_N = {{ mods: {len(d['mods'])}, lessons: {len(ids)} }};\n")
    print(f"learn.json: {len(d['lv'])} levels, {len(d['mods'])} modules, {len(ids)} lessons, "
          f"{sum(len(m['quiz']) for m in d['mods'])} test questions, "
          f"{sum(len(l.get('lq') or []) for m in d['mods'] for l in m['L'])} lesson questions, "
          f"{sum(1 for m in d['mods'] for l in m['L'] if l.get('pr'))} station tasks")


if __name__ == "__main__":
    main()
