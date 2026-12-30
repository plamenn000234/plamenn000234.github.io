// Put Toquebook on the home screen. iPhone and iPad: Safari's Share → Add to Home Screen (no prompt exists there).
// Android and desktop Chrome: the browser's own install prompt, kept from the moment it is offered.
let ev: any = null;
const subs = new Set<() => void>();
if (typeof window !== "undefined") addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); ev = e; subs.forEach((f) => f()); });
export const onInstallable = (f: () => void) => { subs.add(f); return () => subs.delete(f); };

export const standalone = () => matchMedia("(display-mode: standalone)").matches || (navigator as any).standalone === true || document.documentElement.classList.contains("native") || !!(window as any).Capacitor?.isNativePlatform?.();
export const isIos = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
/** "ios": show the Share steps; "prompt": a button can open the browser's install prompt; "": nothing to offer here. */
export function installWay(): "ios" | "prompt" | "" {
  if (standalone()) return "";
  if (isIos()) return "ios";
  return ev ? "prompt" : "";
}
export async function install() { if (!ev) return false; ev.prompt(); const r = await ev.userChoice.catch(() => null); ev = null; return r?.outcome === "accepted"; }

const K = "cs-inst";
export const installAsked = () => { try { return !!localStorage.getItem(K); } catch { return true; } };
export const installDone = () => { try { localStorage.setItem(K, "1"); } catch {} };
