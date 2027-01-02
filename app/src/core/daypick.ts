// The recipe of the day: the same card for everyone on a given day, from collections a cook would plate (no bases,
// marinades, drinks or décor). Shown on Today, and opened at 50 portions right after the welcome tour, so a new cook
// sees the point of the app (grams for the batch they cook) in the first seconds. It is a dish people know by name:
// the first card a new cook opens should be one they can judge.
import { COURSES } from "./constants";
import { R, D, known, type Recipe } from "./catalog";
import { localDay } from "./util";

const SKIP = ["Prep & Mise en Place", "Marinades", "Sauces", "Staff Canteen", "Fermentation & Pickling", "Drinks", "Classic Cocktails & Bar Spec", "Batch Cocktails & Event Punches", "Texture-Modified Meals (IDDSI)", "Sugar & Chocolate Décor"];
const NOT = ["sauces", "drinks"].map((s) => COURSES.findIndex((c) => c[1] === s));
const plated = (r: Recipe) => !r.mine && !NOT.includes(r.tg[0]) && !!r.kcal && !SKIP.includes(D.folders[r.f][0]) && r.lines.length > 4 && r.N >= 4 && r.kcal < 900;
export function recipeOfDay(day = localDay()) {
  const all = R.filter(plated), best = all.filter((r) => known(r) >= 3), pool = best.length ? best : all;
  return pool.length ? pool[(day * 7919) % pool.length] : null;
}
