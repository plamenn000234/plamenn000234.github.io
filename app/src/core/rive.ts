// The Rive runtime, loaded on first use. The WASM file and the .riv files ship with the app (no CDN), so everything works offline.
// Two files: fuego.riv = Fuego himself (watercolour, holiday outfits, empty-page scenes, the station pick, the burner knob toy);
// ui.riv = small vector animations without the mascot (timer burner, loader, tab and tool icons, recipe marks, mini Fuego,
// Service!, HACCP thermometer, holiday countdown, rank-up backdrop). The editor files are "Fuego" and "toquebook-ui" in Rive.
import WASM from "@rive-app/webgl2/rive.wasm?url";
import RIV_URL from "../assets/fuego.riv?url";
import UI_URL from "../assets/ui.riv?url";

export const RIV = RIV_URL;
export type RivFile = "fuego" | "ui";
let p: Promise<typeof import("@rive-app/webgl2")> | null = null;
// Started 2.5 s after the page has loaded, when the phone is idle: the first screen draws and answers taps with its plain
// pictures first, then the animations fade in over them (09.12: starting Rive at once kept a mid phone busy 3.6 s at start).
// Later screens start theirs in the first idle moment, so the text of a recipe is on the screen before its star moves (29.12).
const START = 2500;
const ric = (f: () => void, timeout: number) => ("requestIdleCallback" in window ? (window as any).requestIdleCallback(f, { timeout }) : setTimeout(f, 300));
const idle = () => new Promise<void>((ok) => {
  const go = () => setTimeout(() => ric(ok, 2000), Math.max(0, START - performance.now()));
  if (document.readyState === "complete") go(); else addEventListener("load", go, { once: true });
});
// Each .riv is fetched once per app session and shared by every animation on screen.
const files: Partial<Record<RivFile, Promise<ArrayBuffer>>> = {};
export function rivFile(f: RivFile) {
  return (files[f] ??= fetch(f === "ui" ? UI_URL : RIV_URL).then((r) => { if (!r.ok) throw new Error("riv " + r.status); return r.arrayBuffer(); })
    .catch((e) => { delete files[f]; throw e; }));
}
export const rivBytes = () => rivFile("fuego");
/** The quiet moment after the start. Whoever is off screen again by then (the loading page, most of the time) asks for
 *  nothing: no 3.7 MB of runtime and drawings, and no second of work on a mid phone, for a picture nobody sees. */
let quiet: Promise<void> | null = null;
const wanted = (alive: () => boolean) => (quiet ??= idle()).then(() => new Promise<void>((ok) => ric(ok, 800))).then(() => { if (!alive()) throw new Error("gone"); });

/** The small UI file is read into Rive once per app session and shared by every small animation (earlier each one
 *  copied and parsed the whole file: 32 copies on a recipe with 20 steps). They all draw through Rive's one
 *  offscreen WebGL context. The app keeps its own reference, so the file stays when the last icon on screen goes. */
const shared: Partial<Record<RivFile, Promise<{ m: typeof import("@rive-app/webgl2"); rf: any }>>> = {};
// `alive`: is the animation still on screen when the quiet moment comes
export function rivShared(f: RivFile, alive = () => true) {
  return wanted(alive).then(() => shared[f] ??= Promise.all([rive(), rivFile(f)]).then(async ([m, buf]) => {
    const rf = new m.RiveFile({ buffer: buf.slice(0), deferDecoding: true, enableRiveAssetCDN: false });
    await rf.init();
    rf.getInstance();
    return { m, rf };
  }).catch((e) => { delete shared[f]; throw e; }));
}
/** Fuego's watercolour file for one big animation (Fuego, a painted scene, the knob toy): it runs all the time, so it
 *  keeps its own WebGL context (drawing through the shared offscreen one would copy every frame), and its pictures
 *  live in that context, so it gets its own copy of the file. Only the artboards it shows are decoded.
 *  The file goes with the animation (Rive releases it on cleanup). */
export function rivOwn(f: RivFile, alive = () => true) {
  return wanted(alive).then(() => Promise.all([rive(), rivFile(f)]).then(async ([m, buf]) => {
    const rf = new m.RiveFile({ buffer: buf.slice(0), deferDecoding: true, enableRiveAssetCDN: false });
    await rf.init();
    return { m, rf };
  }));
}

export function rive() {
  return (p ??= (quiet ??= idle()).then(() => import("@rive-app/webgl2")).then((m) => {
    m.RuntimeLoader.setWasmUrl(WASM);
    // Fuego's legacy state machine still uses inputs, and Service! sends its "ding" as a Rive event. Both need a change in
    // the Rive files (view model properties) before the runtime can be upgraded past 2.51: see docs/rive-runtime.md.
    m.Rive.suppressDeprecationWarnings = ["state-machine-inputs", "rive-events"];
    return m;
  }).catch((e) => { p = null; throw e; }));
}

/** Remote switch: /v3/ok.json {"rive": false} turns every Rive animation off from the next start (plain icons and
 *  pictures instead), without a new version, if one ever misbehaves on real phones. {"rive": true} or no key = on.
 *  Read in the background at each start; the answer is kept for the next one. */
const OFF = "cs-rive-off";
let remoteOff = false;
try { remoteOff = localStorage.getItem(OFF) === "1"; } catch {}
export function checkRemoteSwitch() {
  fetch(new URL("ok.json", document.baseURI).href + "?t=" + Date.now(), { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).then((j) => {
    if (!j) return;
    try { if (j.rive === false) localStorage.setItem(OFF, "1"); else localStorage.removeItem(OFF); } catch {}
  }).catch(() => {});
}

/** Rest: a playing Rive canvas draws every frame even when nothing moves, which kept a mid phone's CPU busy the whole
 *  time a screen with Fuego was open (14.12: Today 100% CPU with Rive, 0% without). So an animation stops drawing when
 *  nobody has touched the phone for a while (a phone on the pass, a tablet in cook mode) and keeps its last frame;
 *  the next touch, key or scroll wakes it at once. `nudge` wakes one animation when the app itself changes it (a cue for
 *  Fuego, a flip of the countdown). Animations that only play while something runs (a timer, the loader) do not rest. */
export const REST_ICON = 8000, REST_FUEGO = 20000;
type Rester = { ms: number; sleep: () => void; wake: () => void; t: any; asleep: boolean };
const resters = new Set<Rester>();
let listening = false, lastPoke = 0;
const arm = (x: Rester) => { clearTimeout(x.t); x.t = setTimeout(() => { x.asleep = true; x.sleep(); }, x.ms); };
const rouse = (x: Rester) => { if (x.asleep) { x.asleep = false; x.wake(); } arm(x); };
function poke() {
  const now = performance.now();
  // a moving finger fires many events: re-arm the timers at most a few times a second, but wake a sleeper at once
  if (now - lastPoke < 400) { for (const x of resters) if (x.asleep) rouse(x); return; }
  lastPoke = now;
  for (const x of resters) rouse(x);
}
export function rest(ms: number, sleep: () => void, wake: () => void) {
  if (!listening) {
    listening = true;
    // capture: scrolls inside a list do not bubble up to the window
    for (const ev of ["pointerdown", "pointermove", "keydown", "scroll", "wheel"]) addEventListener(ev, poke, { passive: true, capture: true });
  }
  const x: Rester = { ms, sleep, wake, t: 0, asleep: false };
  resters.add(x); arm(x);
  return { stop: () => { clearTimeout(x.t); resters.delete(x); }, nudge: () => rouse(x), asleep: () => x.asleep };
}

/** No WebGL2 (very old phones, some locked-down browsers): the plain icons and pictures stay. */
let gl: boolean | null = null;
export function canRive() {
  if (remoteOff) return false;
  if (gl === null) {
    try {
      const c = document.createElement("canvas").getContext("webgl2"); gl = !!c;
      // phones allow only a few WebGL contexts at once: give the test one back at once
      (c?.getExtension("WEBGL_lose_context") as any)?.loseContext();
    } catch { gl = false; }
  }
  return gl;
}
/** Animations off in the phone settings. */
export const calm = () => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { return false; } };

/** A CSS colour (a theme variable or any colour) as the 0xAARRGGBB number Rive's view models take. */
let probe: CanvasRenderingContext2D | null = null;
export function argb(css: string, el: Element = document.documentElement): number {
  let c = css.trim();
  if (c.startsWith("--")) c = getComputedStyle(el).getPropertyValue(c).trim() || "#000";
  probe ??= document.createElement("canvas").getContext("2d");
  if (!probe) return 0xff000000 | 0;
  probe.fillStyle = "#000"; probe.fillStyle = c;   // the canvas turns any CSS colour into #rrggbb or rgba(...)
  const s = String(probe.fillStyle);
  if (s.startsWith("#")) return (0xff000000 | parseInt(s.slice(1, 7), 16)) | 0;
  const m = s.match(/[\d.]+/g) || ["0", "0", "0", "1"];
  const a = Math.round(+(m[3] ?? 1) * 255);
  return ((a << 24) | (+m[0] << 16) | (+m[1] << 8) | +m[2]) | 0;
}
/** Calls f now and again whenever the theme changes (light, dark, like the phone). Returns the function that stops it. */
export function onTheme(f: () => void) {
  f();
  const mo = new MutationObserver(f); mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  const mq = matchMedia("(prefers-color-scheme: dark)"); mq.addEventListener?.("change", f);
  return () => { mo.disconnect(); mq.removeEventListener?.("change", f); };
}
