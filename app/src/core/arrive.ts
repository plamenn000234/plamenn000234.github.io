// What a cook who listens to the screen, or works with the keys, needs when the screen changes: the focus must not fall out of
// the page with the button that was pressed. It goes to the heading of the new screen, and on Back to the link it came from.
// The browser tab and its history get the name of the screen too.
const lost = () => !document.activeElement || document.activeElement === document.body;
/** Puts the focus on `e`, without moving the page, when nothing else has it. */
function take(e: HTMLElement | null | undefined) {
  if (!e || !lost()) return;
  if (e.tabIndex < 0) e.tabIndex = -1;
  e.focus({ preventScroll: true });
}
/** For a step or a question that replaced the one before it together with the button that was pressed. */
export const holdFocus = (sel: string) => requestAnimationFrame(() => take(document.querySelector<HTMLElement>(sel)));

const head = () => document.querySelector<HTMLElement>("main h1, [role=dialog][aria-modal=true]");
const nameOf = (e: HTMLElement) => (e.tagName === "H1" ? e.textContent : e.getAttribute("aria-label") || "")!.replace(/\s+/g, " ").trim();
let turn = 0;
/** After a change of the address: waits for the heading of the new screen (its code or its card may still be loading). `from` = the screen that "Back" left. */
export function arrived(opts: { first?: boolean; home?: boolean; from?: string } = {}) {
  const mine = ++turn, t0 = Date.now();
  const look = () => {
    if (mine !== turn) return;
    const h = head(), n = h ? nameOf(h) : ""; if (!h || !n) { if (Date.now() - t0 < 8000) setTimeout(look, 60); return; }
    document.title = opts.home ? "Toquebook" : n + " · Toquebook";
    if (opts.first) return;
    const back = opts.from ? [...document.querySelectorAll<HTMLElement>("main a[href^='#']")].find((a) => a.getAttribute("href") === opts.from) : null;
    take(back || h);
  };
  setTimeout(look, 0);
}
