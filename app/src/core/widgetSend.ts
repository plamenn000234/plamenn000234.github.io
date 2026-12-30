// Tells the Android widget about the week: on the start of the app, a moment after a change of the week, and when the app is
// left, so a line ticked off in the shop is gone from the first screen too. Older Android versions and browsers have no widget.
import { weekLines } from "./slist.svelte";
import { home, loadWeek, onWeek, wk } from "./weekState.svelte";
import { widgetData } from "./widget";

const A = () => window.ChefsheetApp;
let wait: ReturnType<typeof setTimeout> | undefined, on = false;

async function send() {
  clearTimeout(wait); wait = undefined;
  try {
    if (wk.v.items.length && !home.d) await home.load().catch(() => null);
    const got = new Set(wk.v.done), list = [...weekLines().map(([k, , n, q]) => ({ k, n: [n, q].filter(Boolean).join(" ") })), ...(wk.v.own || []).map((n) => ({ k: "o:" + n, n }))];
    A()?.widget?.(JSON.stringify(widgetData(wk.v, await loadWeek(), list.map(({ k, n }) => ({ n, done: got.has(k) })))));
  } catch { /* the widget keeps what it had */ }
}
const soon = (ms = 1500) => { clearTimeout(wait); wait = setTimeout(send, ms); };

export function startWidget() {
  if (!A()?.widget) return;
  soon(3000);
  if (on) return;
  on = true; onWeek(() => soon());
  if (typeof document !== "undefined") document.addEventListener("visibilitychange", () => { if (document.hidden && wait) send(); });
}
