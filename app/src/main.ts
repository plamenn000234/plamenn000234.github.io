import "./app.css";
import { mount } from "svelte";
import { migrate } from "./core/store.svelte";
import { applyTheme } from "./core/ui.svelte";
import { startStats, autoCopy, refresh, cloud, bootSync } from "./core/cloud.svelte";
import { applyTextSize } from "./core/textSize";
import { startReminders } from "./core/remind";
import { moveHome } from "./core/move";
import { lifeStart } from "./core/life";
import "./core/install"; // keeps the browser's install prompt for later
import { checkRemoteSwitch } from "./core/rive";

// A screen's file from an older version is gone after an update ("Unable to preload CSS", "Failed to fetch dynamically
// imported module"): reload once into the new version instead of showing a broken screen. Once per 30 s, so a real
// network problem never loops.
addEventListener("vite:preloadError", (e) => {
  try {
    const last = +(sessionStorage.getItem("cs-reloaded") || 0);
    if (Date.now() - last < 30000) return;
    sessionStorage.setItem("cs-reloaded", String(Date.now()));
  } catch { return; }
  e.preventDefault(); location.reload();
});

// The app now lives at app.toquebook.app; the old address hands over the saved data once and then forwards.
// The iPhone app: its native bridge first, so every screen finds it like the Android one.
const iosReady = (window as any).Capacitor?.getPlatform?.() === "ios" ? import("./core/ios").then((m) => m.installIOS()).catch(() => {}) : Promise.resolve();
iosReady.then(moveHome).then((away) => {
  if (away) return;
  migrate();
  applyTheme();
  applyTextSize(); document.addEventListener("visibilitychange", () => { if (!document.hidden) applyTextSize(); }); // changed in the phone's settings meanwhile
  startStats(); lifeStart(); autoCopy(); setTimeout(checkRemoteSwitch, 3000);
  if (cloud.a.token) refresh().catch(() => {});
  // The screens load after the other devices' changes are in (at most 1.2 s; never when offline), so they show the newest data.
  bootSync().then(() => import("./App.svelte")).then((m) => { const App = m?.default; if (!App) return; /* the page is reloading into the new version */ document.getElementById("boot")?.remove(); mount(App as any, { target: document.getElementById("app")! } as any); startReminders(); });

  // Offline: the service worker for /v3/ only. The 2.x app keeps its own sw.js at the site root.
  if ("serviceWorker" in navigator && import.meta.env.PROD && !(window as any).Capacitor?.isNativePlatform?.()) {
    addEventListener("load", () => { navigator.serviceWorker.register(import.meta.env.BASE_URL + "sw.js", { scope: import.meta.env.BASE_URL }).catch(() => {}); });
    // The app opens from its saved copy at once; when a new version has installed in the background,
    // the next tap on a link reloads into it (the page and its files always come from one version).
    if (navigator.serviceWorker.controller) navigator.serviceWorker.addEventListener("controllerchange", () => addEventListener("hashchange", () => location.reload(), { once: true }), { once: true });
  }
});
