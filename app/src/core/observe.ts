// Error tracking (Sentry) and product analytics (PostHog), both in the EU.
// - Sentry loads only while Settings → "Send error reports" is on (on by default), PostHog only while
//   "Send anonymous usage counts" is on (off until the cook says yes). Each is a separate file, loaded after start.
// - Everything goes through our own server (api.toquebook.app /st and /ph/), so the phone never talks to either
//   service and neither sees the phone's IP address.
// - No account, person or device id: Sentry gets no user, PostHog keeps its id in memory only (a new one each start),
//   no session replay, no autocapture of taps or text, no feature flags. Query strings are cut from every address.
import { API, cloud } from "./cloud.svelte";
import { lifeAge } from "./life";

const DSN = "https://e6277bfff4620a8a435db1bdc4b6e3a9@o4512571812937728.ingest.de.sentry.io/4512571847540816";
const PH_KEY = "phc_kMQyD9siPVTtFWvyBbdLMRCyeozxnzYDjDsFP94j8KMX";
const ENV = location.hostname === "app.toquebook.app" ? "production" : location.hostname.endsWith("pages.dev") ? "preview" : "dev";
const FORCE = (() => { try { return localStorage.getItem("cs-observe") === "1"; } catch { return false; } })(); // tests and local checks
const LIVE = ENV !== "dev" || FORCE; // local builds send nothing unless asked

/** "https://app.toquebook.app/v3/?x=1#recipe/abc?p=4" -> "https://app.toquebook.app/v3/#recipe/abc" */
export const cleanUrl = (u: string) => { const [a, h = ""] = String(u).split("#"); return a.split("?")[0] + (h ? "#" + h.split("?")[0] : ""); };
const screen = () => location.hash.split("?")[0].replace(/^#/, "").split("/")[0] || "today";

/* ---------- Sentry ---------- */
export const obs = { sentry: false, posthog: false };
let S: typeof import("./sentry") | null = null;
async function startSentry() {
  if (S) return;
  S = await import("./sentry");
  S.init({
    dsn: DSN, tunnel: API + "/st", environment: ENV, release: "toquebook-app@" + __APP_VERSION__, dist: __BUILD__,
    dataCollection: { userInfo: false, cookies: false, httpHeaders: false, httpBodies: [], urlQueryParams: false },
    // Rive draws every frame in requestAnimationFrame: wrapping each callback costs time on every frame (and puts the
    // drawing under Sentry's name in performance tools). Errors there still reach Sentry through the global handler.
    // Started only to send a "Report a problem" while error reports are off: no session pings either.
    integrations: (defs) => [...defs.filter((i) => cloud.a.errs || i.name !== "BrowserSession"),
      S!.browserTracingIntegration({ enableInp: true }), S!.browserApiErrorsIntegration({ requestAnimationFrame: false }), S!.consoleLoggingIntegration({ levels: ["warn", "error"] })],
    // Transactions, not streamed spans (the default since Sentry 11): with streamed spans beforeSendTransaction below is
    // never called, so "Send diagnostics" off and the URL cleaning did not apply to performance data.
    traceLifecycle: "static",
    tracesSampler: () => (cloud.a.errs ? 0.1 : 0), tracePropagationTargets: [], // no trace headers on calls to our API (its CORS allows none)
    ignoreErrors: [/ResizeObserver loop/, /^Script error\.?$/, /Failed to fetch|NetworkError|Load failed/, /AbortError/],
    beforeSend(e) {
      if (!cloud.a.errs) return null;
      delete e.user; delete e.server_name;
      if (e.request) e.request = { url: e.request.url && cleanUrl(e.request.url) };
      e.tags = { ...e.tags, screen: screen() };
      return e;
    },
    beforeSendTransaction(e) {
      if (!cloud.a.errs) return null;
      delete e.user; if (e.request) e.request = { url: e.request.url && cleanUrl(e.request.url) };
      if (e.transaction) e.transaction = cleanUrl(e.transaction);
      return e;
    },
    beforeSendLog(l) { return cloud.a.errs ? { ...l, message: String(l.message).replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "<email>").slice(0, 500) } : null; },
    beforeBreadcrumb(b) {
      if (b.category === "ui.input") return null; // nothing about what is typed
      if (b.category === "ui.click" && b.message) b.message = b.message.replace(/\[(?:value|placeholder|title|aria-label)=[^\]]*\]/g, "");
      if (b.data?.url) b.data.url = cleanUrl(b.data.url);
      if (b.data?.from) b.data.from = cleanUrl(b.data.from);
      if (b.data?.to) b.data.to = cleanUrl(b.data.to);
      return b;
    },
  });
  obs.sentry = true;
}

/** "Report a problem" in Settings → Help. The cook writes it and presses Send, so it goes even with
 *  "Send error reports" off (that switch is about automatic reports; error events stay blocked by beforeSend).
 *  Feedback events skip beforeSend, so the same cleaning is done here: no user, the address without query. */
export async function sendProblem(p: { text: string; email?: string; kind: string; screen?: string }) {
  if (!navigator.onLine) throw Object.assign(new Error("offline"), { code: "offline" });
  if (!LIVE) return; // local builds: pretend, send nothing
  await startSentry();
  S!.captureFeedback({
    message: p.text.slice(0, 2000), email: p.email?.trim() || undefined, source: p.screen || "settings", url: cleanUrl(location.href),
    tags: { kind: p.kind, screen: p.screen || "settings", native: document.documentElement.classList.contains("native") },
  });
  if (!(await S!.flush(6000))) throw Object.assign(new Error("not sent"), { code: "offline" });
}

/* ---------- PostHog ---------- */
type PH = typeof import("posthog-js/dist/module.slim.no-external").default;
let P: PH | null = null, pq: [string, Record<string, unknown>?][] = [];
async function startPostHog() {
  if (P || !LIVE) return;
  const ph = (await import("posthog-js/dist/module.slim.no-external")).default;
  ph.init(PH_KEY, {
    api_host: API + "/ph", ui_host: "https://eu.posthog.com",
    persistence: "memory", disable_persistence: true, // no id kept between starts: nothing to declare as a device id
    person_profiles: "never", autocapture: false, capture_pageview: false, capture_pageleave: false, capture_dead_clicks: false,
    disable_session_recording: true, disable_surveys: true, advanced_disable_flags: true, disable_external_dependency_loading: true,
    capture_exceptions: false, opt_out_useragent_filter: FORCE, capture_performance: false, enable_heatmaps: false, rageclick: false,
    before_send(e) {
      if (!e || !cloud.a.stats) return null;
      for (const k of ["$current_url", "$referrer", "$initial_referrer"]) if (typeof e.properties[k] === "string") e.properties[k] = cleanUrl(e.properties[k]);
      e.properties.app_version = __APP_VERSION__;
      e.properties.native = document.documentElement.classList.contains("native");
      Object.assign(e.properties, lifeAge()); // days since first open + start number: return visits without an id
      return e;
    },
  });
  P = ph; obs.posthog = true;
  for (const [ev, p] of pq.splice(0)) P.capture(ev, p);
  view();
}
function view() { if (P && cloud.a.stats) P.capture("$pageview", { screen: screen() }); }

/** an event for PostHog (only while usage counts are on) */
export function phCapture(ev: string, props?: Record<string, unknown>) {
  if (!cloud.a.stats) return;
  if (P) P.capture(ev, props); else if (pq.length < 40) pq.push([ev, props]);
}

/** Call after a toggle in Settings or the "Help make Toquebook better?" answer. */
export function observeSync() {
  if (cloud.a.errs && LIVE) startSentry().catch(() => {});
  if (cloud.a.stats) startPostHog().catch(() => {}); else { pq = []; P?.opt_out_capturing(); }
  if (cloud.a.stats && P?.has_opted_out_capturing()) P.opt_in_capturing();
}

/** On app start, when the browser is idle: never in the way of the first screen. */
export function startObserve() {
  const go = () => observeSync();
  if ("requestIdleCallback" in window) requestIdleCallback(go, { timeout: 4000 }); else setTimeout(go, 2000);
  addEventListener("hashchange", view);
}
