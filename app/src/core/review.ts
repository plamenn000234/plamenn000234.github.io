// "Rate Toquebook" in the Android app: Google Play's own rating sheet (In-App Review).
// A real piece of work (a saved PDF/CSV, a finished cook mode) counts as a win. After 3 wins the next app
// start asks Play to show the sheet, at most once in 90 days. Play itself may still show nothing.
// Kept outside bb-*, so it never lands in a backup file.
import { track } from "./cloud.svelte";
import { lifeHit } from "./life";

const K = "cs-review";
const DAY = 86_400_000;
interface R { n: number; at: number }
function read(): R { try { return { n: 0, at: 0, ...JSON.parse(localStorage.getItem(K) || "{}") }; } catch { return { n: 0, at: 0 }; } }
function write(r: R) { try { localStorage.setItem(K, JSON.stringify(r)); } catch {} }

/** One finished piece of real work; its kind ("file:pdf", "cook:done") also goes to the anonymous weekly counts. */
export function win(kind = "") { const r = read(); r.n++; write(r); if (kind) track(kind); lifeHit("work"); }

/** On app start: ask Play for the rating sheet when the cook has had 3 wins and was not asked for 90 days. */
export function maybeAskReview() {
  const A = (window as any).ChefsheetApp;
  if (!A?.requestReview) return;
  const r = read();
  if (r.n < 3 || Date.now() - r.at < 90 * DAY) return;
  setTimeout(() => { if (document.visibilityState !== "visible") return; try { A.requestReview(); write({ n: 0, at: Date.now() }); } catch {} }, 8000);
}
