// The phone's Back button (and the browser's) closes an open overlay first, instead of leaving the screen under it
// or, on the first screen, closing the app. While an overlay is open it owns one extra history entry at the same
// address; Back pops that entry and the overlay closes. Closing the overlay any other way removes the entry again,
// unless the overlay navigated somewhere (then its entry is simply left behind, as a link would leave it).
const open: { id: number; close: () => void }[] = [];
let seq = 0, skip = 0;

if (typeof window !== "undefined") addEventListener("popstate", () => {
  if (skip) { skip--; return; }
  const top = open.pop();
  if (top) top.close();
});

/** Call when an overlay opens; returns the cleanup to call when it closes (works as an $effect return value). */
export function backClose(close: () => void): () => void {
  const id = ++seq;
  open.push({ id, close });
  history.pushState({ ...(history.state || {}), tqOverlay: id }, "");
  return () => {
    const i = open.findIndex((o) => o.id === id);
    if (i < 0) return; // closed by Back: its entry is already gone
    open.splice(i, 1);
    if (history.state?.tqOverlay === id) { skip++; history.back(); }
  };
}
/** Waits until a closed overlay's history entry is gone: only then may the screen under it change its address. */
export const settled = () => new Promise<void>((ok) => { const see = (n: number) => (skip && n ? setTimeout(see, 15, n - 1) : ok()); setTimeout(see, 0, 60); });
