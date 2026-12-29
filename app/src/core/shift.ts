// The cook's shift for Today and the work reminders: today's prep plan tasks and open cooling logs.
// Kept apart from remind.ts so the app start does not load the stores before the cloud copy is taken in.
import { H, COOL1, COOL2, lim } from "./haccp.svelte";
import { t as tx } from "./i18n.svelte";
import { ord } from "./kitchen.svelte";
import { prepData } from "./pdfs";
import { dayPlan, DAY_NAME, type Day } from "./plan";
import { gamesOn } from "./game.svelte";
export { gamesOn, lim };
const ymd = (t: number) => { const d = new Date(t); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
/** Cooling logs still open: the 90-minute check (≤ 10 °C) or the 6-hour check (≤ 5 °C), with the time it is due. */
export function coolDue() {
  if (!H.v.on) return [];
  return H.v.cool.filter((c) => !c.done && c.t2 == null).map((c) => {
    const first = c.t1 == null, at = c.at + (first ? COOL1.h : COOL2.h) * 3600e3;
    return { id: c.id, food: c.food, at, first, max: first ? COOL1.t : COOL2.t, h: first ? COOL1.h : COOL2.h };
  }).filter((x) => x.at > Date.now() - 6 * 3600e3);
}
/** Today's tasks from the prep plan of the current order, when its event is today or in the next two days. */
export async function shiftTasks() {
  const o = ord.v; if (!o.lines.length || !/^\d{4}-\d\d-\d\d$/.test(o.date || "")) return null;
  const ev = new Date(o.date + "T12:00:00"), now = new Date(); now.setHours(12, 0, 0, 0);
  const off = Math.round((now.getTime() - ev.getTime()) / 864e5);
  if (off > 0 || off < -30) return null;
  const plan = dayPlan(await prepData()), at = plan.filter((x) => x.day > off).sort((a, b) => a.day - b.day)[0]?.day;
  // nothing to do today: when the prep starts, and with how many tasks
  const next = at === undefined ? null : { day: at, in: at - off, n: plan.filter((x) => x.day === at).length };
  return { day: Math.max(-2, off) as Day, tasks: plan.filter((x) => x.day === off), next };
}
export async function prepDays(prep: string | undefined) {
  const o = ord.v; if (prep === "" || !o.lines.length || !/^\d{4}-\d\d-\d\d$/.test(o.date || "")) return [];
  let plan; try { plan = dayPlan(await prepData()); } catch { return []; }
  const out: { k: string; t: string; d: string; title: string; body: string; url: string }[] = [], ev = new Date(o.date + "T12:00:00");
  for (const d of [-2, -1, 0] as Day[]) {
    const T = plan.filter((x) => x.day === d); if (!T.length) continue;
    const day = new Date(ev); day.setDate(day.getDate() + d);
    out.push({ k: "prep" + d, t: prep || "07:30", d: ymd(day.getTime()), title: tx(DAY_NAME[d]) + ": " + (o.name || tx("the event")), body: T.length + " " + tx(T.length > 1 ? "tasks" : "task") + ": " + T.slice(0, 3).map((x) => x.dish).join(", ") + (T.length > 3 ? "…" : ""), url: "#prep" });
  }
  return out;
}

