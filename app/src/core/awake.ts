// Keeps the screen on while cooking: the Android bridge, else the Wake Lock API (browsers).
let lock: any = null;
export const awakeHeld = () => !!lock;
export async function wake(on: boolean) {
  const A = window.ChefsheetApp;
  if (A?.keepScreenOn) { try { A.keepScreenOn(on); return true; } catch {} }
  try {
    const n: any = navigator;
    if (on) { if (!n.wakeLock) return false; lock = await n.wakeLock.request("screen"); lock.addEventListener("release", () => (lock = null)); return true; }
    if (lock) { await lock.release(); lock = null; }
  } catch { return false; }
  return true;
}
/** Screen on until the returned function runs, also after the app comes back to the front. */
export function keepAwake() {
  wake(true);
  const vis = () => { if (document.visibilityState === "visible" && !lock && !window.ChefsheetApp) wake(true); };
  document.addEventListener("visibilitychange", vis);
  return () => { wake(false); document.removeEventListener("visibilitychange", vis); };
}
