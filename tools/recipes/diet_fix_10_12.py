#!/usr/bin/env python3
"""Diet marks that did not match the ingredients (collection check 10.12.2026).

- 7 cards marked vegetarian or vegan with jamón, prawn crackers or shrimp paste -> not vegetarian (0).
  (jamón: the row was fixed earlier, these cards kept the old mark; prawn crackers and shrimp paste rows were vegan.)
- 12 cards in Vegetarian Mains marked not vegetarian although every ingredient is vegetarian
  (vegetarian hard cheese, vegetable stock) -> vegetarian (1).
Idempotent.  Usage: python3 tools/recipes/diet_fix_10_12.py
"""
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
import jsonio

ROOT = os.path.join(os.path.dirname(__file__), "..", "..")
SET = {
    "62b94f9a": 0, "9e6d1093": 0, "27cc2c76": 0, "21c7ce9d": 0, "53f96671": 0, "1cf45160": 0, "b20f5c7c": 0,
    "3a4a49ac": 1, "7c087b32": 1, "1f46adcb": 1, "9e076382": 1, "9915e57f": 1, "dfc4b821": 1, "1061ffd8": 1,
    "8e75a371": 1, "ceee631e": 1, "482623ae": 1, "b2eaa195": 1, "2f3eb595": 1,
}
D = jsonio.load(os.path.join(ROOT, "index.json"))
n = 0
for r in D["r"]:
    if r[0] in SET and r[11] != SET[r[0]]:
        print(r[0], r[11], "->", SET[r[0]], r[1][:60]); r[11] = SET[r[0]]; n += 1
jsonio.save(os.path.join(ROOT, "index.json"), D)
print(n, "cards changed")
