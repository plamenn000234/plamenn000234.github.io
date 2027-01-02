// "Save all recipes for offline": asks the service worker to cache every collection file, and for a home cook the drawings of the home dishes.
import { D, MINE_SLUG } from "./catalog";
import { toast } from "./ui.svelte";
import { tf } from "./i18n.svelte";
import { who } from "./who.svelte";
import { loadHome } from "./home";

const cards = () => D.folders.filter((f) => f[1] !== MINE_SLUG).map((f) => "../r/" + f[1] + ".json");
/** The worker saves the files one by one and answers once, with how many it has. */
const keep = (sw: ServiceWorker, urls: string[]) => new Promise<{ ok: number; n: number }>((done) => {
  const f = (e: MessageEvent) => { if (e.data?.type !== "cached" || e.data.n !== urls.length) return; navigator.serviceWorker.removeEventListener("message", f); done(e.data); };
  navigator.serviceWorker.addEventListener("message", f); sw.postMessage({ type: "cacheAll", urls });
});
/** Home dishes stand on every home screen: without their drawings My week is empty cards on a train. */
async function pictures(sw: ServiceWorker): Promise<boolean> {
  if (!who.home) return true;
  const H = await loadHome(), art = new Set([...Object.values(H.r), ...Object.values(H.sd)].map((h) => h.art));
  const x = await keep(sw, [...art].map((a) => `../img/dish/${a}.webp`)); return x.ok === x.n;
}

export function saveOffline() {
  const sw = navigator.serviceWorker?.controller;
  if (!sw) { toast.show("Offline mode starts after the next reload. Open the app again, then tap this once more."); return; }
  const urls = cards();
  keep(sw, urls).then((x) => { toast.show(tf("Saved {0} of {1} collections for offline use", x.ok, x.n)); return pictures(sw); }).catch(() => {});
  toast.show(tf("Saving {0} collections for offline use…", urls.length));
}

// Every recipe offline without a tap: once per library version, quietly, on Wi-Fi only (not on mobile data or Data Saver).
// Off in Settings → Without internet. ~1.5 MB compressed, at home 3.5 MB of drawings more.
export const autoKey = "bb-offline-auto", doneKey = "bb-offline-v";
export const autoOn = () => { try { return localStorage.getItem(autoKey) !== "0"; } catch { return true; } };
export async function autoOffline() {
  try {
    const sw = navigator.serviceWorker?.controller, c: any = (navigator as any).connection, mark = D.v + (who.home ? " home" : "");
    if (!sw || !autoOn() || !navigator.onLine || c?.saveData || c?.type === "cellular" || /2g|3g/.test(c?.effectiveType || "")) return;
    const had = localStorage.getItem(doneKey) || ""; if (had === mark || had === D.v + " home") return;
    if (had !== D.v) { const x = await keep(sw, cards()); if (x.ok !== x.n) return; localStorage.setItem(doneKey, D.v); }
    if (await pictures(sw)) localStorage.setItem(doneKey, mark);
  } catch {}
}
