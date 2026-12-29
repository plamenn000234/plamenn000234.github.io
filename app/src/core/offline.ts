// "Save all recipes for offline": asks the service worker to cache every collection file.
import { D, MINE_SLUG } from "./catalog";
import { toast } from "./ui.svelte";
import { tf } from "./i18n.svelte";
export function saveOffline() {
  const sw = navigator.serviceWorker?.controller;
  if (!sw) { toast.show("Offline mode starts after the next reload. Open the app again, then tap this once more."); return; }
  const urls = D.folders.filter((f) => f[1] !== MINE_SLUG).map((f) => "../r/" + f[1] + ".json");
  navigator.serviceWorker.addEventListener("message", (e) => { if (e.data?.type === "cached") toast.show(tf("Saved {0} of {1} collections for offline use", e.data.ok, e.data.n)); }, { once: true });
  sw.postMessage({ type: "cacheAll", urls }); toast.show(tf("Saving {0} collections for offline use…", urls.length));
}

// Every recipe offline without a tap: once per library version, quietly, on Wi-Fi only (not on mobile data or Data Saver).
// Off in Settings → Without internet. ~1.5 MB compressed.
export const autoKey = "bb-offline-auto", doneKey = "bb-offline-v";
export const autoOn = () => { try { return localStorage.getItem(autoKey) !== "0"; } catch { return true; } };
export function autoOffline() {
  try {
    const sw = navigator.serviceWorker?.controller, c: any = (navigator as any).connection;
    if (!sw || !autoOn() || !navigator.onLine || c?.saveData || c?.type === "cellular" || /2g|3g/.test(c?.effectiveType || "")) return;
    if (localStorage.getItem(doneKey) === D.v) return;
    const urls = D.folders.filter((f) => f[1] !== MINE_SLUG).map((f) => "../r/" + f[1] + ".json");
    navigator.serviceWorker.addEventListener("message", (e) => { if (e.data?.type === "cached" && e.data.ok === e.data.n) try { localStorage.setItem(doneKey, D.v); } catch {} }, { once: true });
    sw.postMessage({ type: "cacheAll", urls });
  } catch {}
}
