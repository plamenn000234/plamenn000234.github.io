// The drawing that was tapped flies to its place on the rail of the page it opens, and back into its row. Only the browser's own
// view transition does the work: both pictures get the same name for the moment of the change. Where a picture is missing on one
// side (another network, a list without drawings) the two screens simply change as before.
const NAME = "hero";
const seen = (e: Element) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.bottom > 64 && r.top < innerHeight - 40; };
/** The large drawing of the open page. */
const big = () => document.querySelector<HTMLImageElement>("main [data-hero] img");
/** The small one in the row that leads to `h`. */
function small(h: string): HTMLImageElement | null {
  const base = h.split("?")[0];
  for (const a of document.querySelectorAll<HTMLAnchorElement>("main a[href^='#']")) {
    if (a.hash.split("?")[0] !== base) continue;
    const box = a.querySelector("img") ? a : a.closest(".lt, li"), im = box?.querySelectorAll("img");
    if (im?.length === 1 && seen(im[0])) return im[0];
  }
  return null;
}
let tagged: HTMLElement | null = null, turn = 0;
const tag = (e: HTMLElement | null) => { if (tagged) tagged.style.viewTransitionName = ""; tagged = e; if (e) e.style.viewTransitionName = NAME; };
const ready = (i: HTMLImageElement | null) => !!i && i.complete && i.naturalWidth > 0;

/** Called before the change: marks the picture that will move. Returns what to do once the new screen is there. */
export function hero(from: string, to: string): { land: () => Promise<void> | void; done: () => void } {
  const mine = ++turn, page = big(), row = page && seen(page) ? null : small(to), src = page && seen(page) ? page : row;
  tag(src && ready(src as HTMLImageElement) ? src : null);
  const moving = !!tagged;
  return {
    land() {
      tag(null); if (!moving) return;
      const find = () => (row ? big() : small(from) || big()), t0 = performance.now();
      const set = (late = false) => {
        const e = find(); if (!e) return false;
        // nothing is painted now: a lazy picture would never start to load, and a row of a long list (content-visibility) counts as not there
        e.loading = "eager"; const li = e.closest("li"); if (li) li.style.contentVisibility = "visible";
        if (!late && !ready(e)) return false;
        e.style.animation = "none"; tag(e); return true; // its own entrance would fade it in once more
      };
      if (set()) return;
      // the page or its picture is a moment away: the old screen stays that long, never longer than a blink
      return new Promise((ok) => { const go = () => (set(performance.now() - t0 > 150) || performance.now() - t0 > 180 ? ok() : setTimeout(go, 12)); go(); });
    },
    done() { if (mine === turn) tag(null); }, // a quick Back starts the next flight before this one has ended
  };
}
