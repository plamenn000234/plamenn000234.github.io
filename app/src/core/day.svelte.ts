// The date on the screens. A phone keeps the app open overnight: without this the first screen would still show yesterday and its jobs.
import { iso } from "./week";
class Day { v = $state(iso(new Date())); }
export const day = new Day();
const look = () => { const d = iso(new Date()); if (d === day.v) return; import("./weekState.svelte").then((m) => { m.freshStart(); day.v = d; import("./remind").then((r) => r.replan()).catch(() => {}); }).catch(() => { day.v = d; }); };
export function watchDay() {
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") look(); });
  addEventListener("focus", look); addEventListener("pageshow", look); setInterval(look, 30e3);
}
