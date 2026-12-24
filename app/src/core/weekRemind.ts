// Reminders for My week: buy the day before, cook, and move tomorrow's box from the freezer to the fridge.
// Pure (the week comes in as arguments), so it is unit-tested; remind.ts plans the list on the phone or sends it as push.
import { t as tx } from "./i18n.svelte";
import { minText } from "./cardinfo";
import { session } from "./home";
import { dayOf, iso, plainName, weekTasks, type WeekDish, type WeekPlan } from "./week";

export interface WeekReminder { k: string; t: string; d: string; title: string; body: string; url: string }
/** `left` = products not ticked off on the shopping list. Jobs already ticked off and times that have passed are left out. */
export function weekReminders(w: WeekPlan, L: WeekDish[], left: number, now = new Date()): WeekReminder[] {
  const got = new Set(w.done), T = weekTasks(L, w.people).filter((t) => !got.has(t.k)), out: WeekReminder[] = [];
  const names = (a: typeof T) => [...new Set(a.map((t) => plainName(t.r)[0]))].join(", ");
  const at = (day: number, t: string) => { const d = dayOf(w.start, day), [h, m] = t.split(":").map(Number); d.setHours(h, m, 0, 0); return +d > +now; };
  const add = (k: string, day: number, t: string, title: string, body: string, url: string) => { if (at(day, t)) out.push({ k: "week-" + k, t, d: iso(dayOf(w.start, day)), title, body, url }); };
  const buy = left ? left + " " + tx("left to buy") : "", cook = T.filter((t) => t.day === 0 && (t.kind === "cook" || t.kind === "ahead"));
  if (cook.length) {
    if (buy) add("buy", -1, "10:00", tx("Buy the food today"), tx("You cook tomorrow") + ". " + buy + ".", "#week?v=2");
    const H = cook.flatMap((t) => (t.r.home ? [t.r.home] : [])), all = H.length > 1 && H.length === cook.length;
    add("cook", 0, "10:00", tx("Cooking day"), names(cook) + (all ? ". " + minText(session(H).total) : "") + (buy ? ". " + buy : "") + ".", all ? "#session" : "#week");
  }
  for (const day of [-2, -1, 0, 1, 2, 3, 4, 5]) {
    const early = T.filter((t) => t.day === day && t.kind === "start"), thaw = T.filter((t) => t.day === day && t.kind === "thaw");
    if (early.length) add("start" + day, day, "18:00", tx("Start today for later"), names(early), "#week");
    if (thaw.length) add("thaw" + day, day, "20:00", tx("Move to the fridge for tomorrow"), names(thaw) + ". " + tx("It thaws overnight."), "#week");
  }
  return out;
}
