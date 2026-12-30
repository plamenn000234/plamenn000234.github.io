// What the widget on the phone's first screen shows: a line for every day of the week that is left, so it stays right
// for days when nobody opens the app, and what is still to buy. Android only keeps this text and picks the day.
import { t as tx } from "./i18n.svelte";
import { minText } from "./cardinfo";
import { por, taskHref } from "./weekText";
import { dayOf, iso, isOver, offset, plainName, weekTasks, type WeekDish, type WeekPlan } from "./week";

export interface WidgetLine { h: string; t: string; s: string; u: string }
export interface WidgetData { v: 1; days: (WidgetLine & { d: string })[]; buy: { h: string; items: string[]; u: string } | null; none: WidgetLine }

export function widgetData(w: WeekPlan, L: WeekDish[], list: { n: string; done: boolean }[], now = new Date()): WidgetData {
  const none = { h: tx("My week"), t: tx("Cook once, eat all week"), s: tx("Choose the dishes of the week"), u: "#week" }, out: WidgetData = { v: 1, days: [], buy: null, none };
  if (!w.items.length || isOver(w, now)) return out;
  const T = weekTasks(L, w.people), got = new Set(w.done), last = Math.max(0, ...w.items.flatMap((x) => x.days));
  const names = (a: typeof T) => [...new Set(a.map((t) => plainName(t.r)[0]))].join(", ");
  for (let o = offset(w.start, now); o <= last; o++) {
    const all = T.filter((t) => t.day === o), left = all.filter((t) => !got.has(t.k));
    const thaw = left.filter((t) => t.kind === "thaw" || t.kind === "start"), eat = left.filter((t) => t.kind !== "thaw" && t.kind !== "start"), cook = eat.filter((t) => t.kind !== "warm");
    const later = thaw.length ? (thaw[0].kind === "thaw" ? tx("Move to the fridge for tomorrow") : tx("Start today for later")) + ": " + names(thaw) : "";
    const say = !eat.length ? "" : cook.length ? [tx("Cook"), por(cook[0].n), ...(cook.length === 1 && cook[0].min >= 10 ? ["≈ " + minText(cook[0].min)] : [])].join(" · ") : tx("Ready in the fridge");
    out.days.push({
      d: iso(dayOf(w.start, o)), h: o === 0 && cook.length ? tx("Cooking day") : tx("Today"),
      t: eat.length ? names(eat) : all.some((t) => t.kind !== "thaw" && t.kind !== "start") ? tx("Done for today") : tx("Nothing planned today"),
      s: o === 0 && cook.length > 1 ? later : [say, later].filter(Boolean).join(". "),
      u: eat.length === 1 ? taskHref(eat[0]) : "#week",
    });
  }
  const need = list.filter((x) => !x.done).map((x) => x.n);
  if (list.length) out.buy = { h: need.length ? need.length + " " + tx("left to buy") : tx("Everything is bought"), items: need.slice(0, 8), u: "#week?v=2" };
  return out;
}
