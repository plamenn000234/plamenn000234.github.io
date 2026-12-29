// The recipe of the day: the same card for everyone on a given day, from collections a cook would plate (no bases,
// marinades, drinks or décor). Shown on Today, and opened at 50 portions right after the welcome tour, so a new cook
// sees the point of the app (grams for the batch they cook) in the first seconds.
import { R, D } from "./catalog";

const SKIP = ["Prep & Mise en Place", "Marinades", "Sauces", "Staff Canteen", "Fermentation & Pickling", "Drinks", "Classic Cocktails & Bar Spec", "Batch Cocktails & Event Punches", "Texture-Modified Meals (IDDSI)", "Sugar & Chocolate Décor"];
export function recipeOfDay() {
  const pool = R.filter((r) => !r.mine && r.kcal && !SKIP.includes(D.folders[r.f][0]) && r.lines.length > 4 && r.N >= 4 && r.kcal < 900);
  return pool.length ? pool[(Math.floor(Date.now() / 864e5) * 7919) % pool.length] : null;
}
