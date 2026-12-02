// The Rive runtime, loaded on first use. The WASM file and the .riv ship with the app (no CDN), so Fuego works offline.
import WASM from "@rive-app/webgl2/rive.wasm?url";
import RIV_URL from "../assets/fuego.riv?url";

export const RIV = RIV_URL;
let p: Promise<typeof import("@rive-app/webgl2")> | null = null;
export function rive() {
  return (p ??= import("@rive-app/webgl2").then((m) => {
    m.RuntimeLoader.setWasmUrl(WASM);
    m.Rive.suppressDeprecationWarnings = ["state-machine-inputs"]; // the file uses state machine inputs, not data binding
    return m;
  }));
}
