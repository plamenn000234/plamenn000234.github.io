// The Rive runtime, loaded on first use. The WASM file and the .riv ship with the app (no CDN), so Fuego works offline.
import WASM from "@rive-app/webgl2/rive.wasm?url";
import RIV_URL from "../assets/fuego.riv?url";

export const RIV = RIV_URL;
let p: Promise<typeof import("@rive-app/webgl2")> | null = null;
// Started after the page has loaded and the phone is idle, so the first screen never waits for the mascot.
const idle = () => new Promise<void>((ok) => {
  const go = () => ("requestIdleCallback" in window ? (window as any).requestIdleCallback(() => ok(), { timeout: 1500 }) : setTimeout(ok, 300));
  if (document.readyState === "complete") go(); else addEventListener("load", go, { once: true });
});
// The .riv is fetched once per app session and shared by every Fuego on screen.
let bytes: Promise<ArrayBuffer> | null = null;
export const rivBytes = () => (bytes ??= fetch(RIV_URL).then((r) => { if (!r.ok) throw new Error("riv " + r.status); return r.arrayBuffer(); }).catch((e) => { bytes = null; throw e; }));
export function rive() {
  return (p ??= idle().then(() => import("@rive-app/webgl2")).then((m) => {
    m.RuntimeLoader.setWasmUrl(WASM);
    m.Rive.suppressDeprecationWarnings = ["state-machine-inputs"]; // the file uses state machine inputs, not data binding
    return m;
  }).catch((e) => { p = null; throw e; }));
}
