import "./app.css";
import { mount } from "svelte";
import { migrate } from "./core/store.svelte";
import { applyTheme } from "./core/ui.svelte";
import { startStats, autoCopy, refresh, cloud, bootSync } from "./core/cloud.svelte";
import { startReminders } from "./core/remind";

migrate();
applyTheme();
startStats(); autoCopy();
if (cloud.a.token) refresh().catch(() => {});
// The screens load after the other devices' changes are in (at most 2.5 s), so they show the newest data.
bootSync().then(() => import("./App.svelte")).then(({ default: App }) => { mount(App as any, { target: document.getElementById("app")! } as any); startReminders(); });

// Offline: the service worker for /v3/ only. The 2.x app keeps its own sw.js at the site root.
if ("serviceWorker" in navigator && import.meta.env.PROD) {
  addEventListener("load", () => { navigator.serviceWorker.register(import.meta.env.BASE_URL + "sw.js", { scope: import.meta.env.BASE_URL }).catch(() => {}); });
}
