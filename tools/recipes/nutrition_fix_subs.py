"""Nutrition of 4 cards put back, 25.12.2026. The "sub" lines of review/portions.txt took a sub-recipe out of them once,
but it had never been counted twice (101482cb and e0c96b47 even went below zero). Values per portion [protein, fat, carbs, kcal].
Usage from the repo root: python3 tools/recipes/nutrition_fix_subs.py (sets fixed values, safe to run again)."""
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
import cardfix as cf

V = {
    "101482cb": [55.6, 25.6, 4.6, 471], "e0c96b47": [39.1, 75.3, 14.1, 887],
    "debf914b": [19.5, 17.3, 6.8, 261], "a86a0c31": [8.7, 25.7, 20.6, 337],
}
for i, p in V.items():
    f, c = cf.CARDS[i]; a = cf.IDX[i]; print(i, a[1][:50], c["nu"]["p"], "->", p)
    c["nu"] = {"p": p, "h": [round(x * 100 / a[5], 1) for x in p[:3]] + [round(p[3] * 100 / a[5])]}
    a[8] = p[3]; cf.DIRTY.add(f)
cf.save()
