"""Hand corrections of tech cards found by reading them (25.12.2026). Keeps the method, the ingredient rows, the order
lines, nutrition, allergens and the Spanish text (tools/site-data/es) in step.

Edit file: one block per card, starting with "@@ <card id>". Operations:
    r <old> => <new>        replace in the card text (steps, storage, component titles and notes, yield line, allergen note); must be found once
    q <ingredient> <g> => <g>   new amount (order line, nutrition and kcal follow); works for Yield rows too
    a <component> <ingredient> <g>   add an ingredient to component number <component> (0 = first)
    x <ingredient> <g>      remove an ingredient
    d <text>                delete the step that contains the text
    + <component>[.<position>] <text>   add a step (at the end, or before step <position>, 0 = first)
    pg <g>                  portion weight (nutrition per 100 g and the yield line follow)
    al+ <number> <source> / al- <number>    allergen
    e <old> => <new>        replace in the Spanish text; e+ / ed do the same as + / d for the Spanish steps
Numbers that change inside a step are changed in the Spanish step by themselves.
Usage from the repo root: python3 tools/recipes/cardreview.py FILE... [--dry]
"""
import glob, os, re, sys
sys.path.insert(0, os.path.dirname(__file__))
import cardfix as cf, jsonio

ES = {f: jsonio.load(f) for f in sorted(glob.glob("tools/site-data/es/*.json")) if os.path.basename(f) not in ("ing.json", "collections.json")}
ES_OF = {}
for f, d in ES.items():
    for k, v in d.items():
        if isinstance(v, dict) and "c" in v: ES_OF[k] = (f, v)
ES_DIRTY = set()
NUM = re.compile(r"\d+(?:[.,]\d+)?")


def spots(card, es=False):
    """Every text of a card as (container, key)."""
    si = 1 if es else 3
    for c in card["c"]:
        for i in range(len(c[si])): yield c[si], i
    for k in ("st", "yl", "al"):
        if card.get(k): yield card, k
    for c in card["c"]:
        yield c, 0
        if not es:
            for i in range(len(c[1])): yield c[1], i


def replace(card, old, new, es=False):
    hits = [(o, k) for o, k in spots(card, es) if isinstance(o[k], str) and old in o[k]]
    if len(hits) != 1 or hits[0][0][hits[0][1]].count(old) != 1:
        return None
    o, k = hits[0]; o[k] = o[k].replace(old, new); return o, k


def step(card, text, es=False):
    si = 1 if es else 3
    h = [(c[si], i) for c in card["c"] for i, s in enumerate(c[si]) if text in s]
    return h[0] if len(h) == 1 else None


def set_pg(rid, new):
    f, c = cf.CARDS[rid]; a = cf.IDX[rid]; old = a[5]
    a[5] = new
    nu = c.get("nu")
    if nu and nu.get("p") and None not in nu["p"]:
        p = nu["p"]; nu["h"] = [round(x * 100 / new, 1) for x in p[:3]] + [round(p[3] * 100 / new)]
    o, n = f"{old:g}", f"{new:g}"
    pat = re.compile(r"(?<![\d.,])" + re.escape(o) + r"(?= g)")
    done = re.compile(r"(?<![\d.,])" + re.escape(n) + r" g")   # the line already names the new weight: leave it
    if not done.search(c.get("yl", "")): c["yl"] = pat.sub(n, c.get("yl", ""), count=1)
    if rid in ES_OF:
        g, e = ES_OF[rid]; ES_DIRTY.add(g)
        if not done.search(e.get("yl", "")): e["yl"] = pat.sub(n, e.get("yl", ""), count=1)


def ing(card, name, q):
    h = [(ci, ri) for ci, c in enumerate(card["c"]) for ri, r in enumerate(c[2]) if r[0] == name and float(r[1]) == q]
    return h[0] if len(h) == 1 else None


def same_steps(card, es):
    """Has the Spanish text as many steps per component as the English one? (about 100 older cards do not)"""
    return len(es["c"]) == len(card["c"]) and all(len(x[1]) == len(y[3]) for x, y in zip(es["c"], card["c"]))


def main():
    dry = "--dry" in sys.argv; bad = []; todo = []; cur = None; blocks = []
    for p in [x for x in sys.argv[1:] if not x.startswith("--")]:
        for ln in open(p, encoding="utf-8"):
            ln = ln.rstrip("\n")
            if not ln.strip() or ln.startswith("#"): continue
            if ln.startswith("@@"): cur = (ln[2:].split()[0], []); blocks.append(cur)
            else: cur[1].append(ln)
    for rid, ops in blocks:
        if rid not in cf.CARDS: bad.append(f"{rid}: no such card"); continue
        f, card = cf.CARDS[rid]; es = ES_OF.get(rid); cf.DIRTY.add(f); need = False; has_e = False
        if es: ES_DIRTY.add(es[0]); even = same_steps(card, es[1])
        for ln in ops:
            op, _, arg = ln.partition(" "); old, sep, new = arg.partition(" => ")
            err = lambda m="not found once": bad.append(f"{rid}: {ln[:110]} -> {m}")
            if op == "r":
                pos = step(card, old); got = replace(card, old, new) if sep else None
                if not got: err(); continue
                if es:
                    A, B = NUM.findall(old), NUM.findall(new); done = False
                    if NUM.sub("#", old) == NUM.sub("#", new) and pos:
                        ci = next(i for i, c in enumerate(card["c"]) if c[3] is pos[0]); t = es[1]["c"][ci][1]; s = t[pos[1]]; done = True
                        for x, y in zip(A, B):
                            if x == y: continue
                            x, y = x.replace(".", ","), y.replace(".", ",")
                            pat = r"(?<![\d,.])" + re.escape(x) + r"(?![\d]|[,.]\d)"
                            if len(re.findall(pat, s)) != 1: done = False; break
                            s = re.sub(pat, y, s)
                        if done: t[pos[1]] = s
                    need |= not done
            elif op == "q":
                m = re.match(r"(.+) ([\d.]+)$", old); at = m and ing(card, m.group(1), float(m.group(2)))
                if not at: err(); continue
                v = float(new); v = int(v) if v == int(v) else v
                if cf.YIELD.match(m.group(1)): card["c"][at[0]][2][at[1]][1] = v
                else: cf.set_qty(rid, *at, v)
            elif op == "a":
                m = re.match(r"(\d+) (.+) ([\d.]+)$", arg)
                if not m: err("bad line"); continue
                if cf.fold(m.group(2)) not in cf.PN and not re.match(r"(?i)(water|ice)", m.group(2)): err("no such product"); continue
                rows = card["c"][int(m.group(1))][2]; at = next((i for i, r in enumerate(rows) if cf.YIELD.match(r[0])), len(rows))
                v = float(m.group(3)); rows.insert(at, [m.group(2), 0]); cf.set_qty(rid, int(m.group(1)), at, int(v) if v == int(v) else v)
            elif op == "x":
                m = re.match(r"(.+) ([\d.]+)$", arg); at = m and ing(card, m.group(1), float(m.group(2)))
                if not at: err(); continue
                cf.set_qty(rid, *at, 0); del card["c"][at[0]][2][at[1]]
                a = cf.IDX[rid]; a[10] = [l for l in a[10] if l[1] > 0.001]
            elif op in ("d", "ed"):
                t = es[1] if op == "ed" else card; h = step(t, arg, op == "ed")
                if not h: err(); continue
                del h[0][h[1]]; need |= op == "d"; has_e |= op == "ed"
            elif op in ("+", "e+"):
                m = re.match(r"(\d+)(?:\.(\d+))? (.+)$", arg)
                if not m: err("bad line"); continue
                l = (es[1] if op == "e+" else card)["c"][int(m.group(1))][1 if op == "e+" else 3]
                l.insert(int(m.group(2)) if m.group(2) else len(l), m.group(3)); need |= op == "+"; has_e |= op == "e+"
            elif op == "pg": set_pg(rid, float(arg) if "." in arg else int(arg))
            elif op == "al+": n, _, src = arg.partition(" "); cf.add_alg(rid, int(n), src); need = True
            elif op == "al-": cf.remove_alg(rid, int(arg)); need = True
            elif op == "e":
                has_e = True
                if not es or not replace(es[1], old, new, True): err()
            else: err("unknown operation")
        if es:
            if even and not same_steps(card, es[1]): todo.append(rid + " (step count)")
            elif need and not has_e: todo.append(rid)
    print(len(blocks), "cards;", len(bad), "problems"); print("\n".join(bad))
    if todo: print("Spanish text still to change:", " ".join(todo))
    if bad or todo or dry: sys.exit(1 if bad or todo else 0)
    cf.save()
    for f in ES_DIRTY: jsonio.save(f, ES[f])


if __name__ == "__main__": main()
