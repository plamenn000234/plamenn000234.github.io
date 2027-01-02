// Hash routes. 2.x links (#r-…, #quiz-…, #tool-…, #order, #fav …) keep working.
export type Tab = "today" | "tools" | "kitchen" | "recipes" | "learn" | "app";
export interface Route { tab: Tab; view: string; arg: string; q: URLSearchParams }

const REDIRECT: Record<string, string> = { "#order": "#kitchen", "#orders": "#kitchen-saved", "#fav": "#recipes-fav", "#home": "#today", "#browse": "#recipes", "#c-bulgarian-classics": "#c-adriatic-balkan" };


export function parse(h: string): Route {
  h = REDIRECT[h] || h;
  const qi = h.indexOf("?"); const q = new URLSearchParams(qi >= 0 ? h.slice(qi + 1) : ""); if (qi >= 0) h = h.slice(0, qi);
  const m = (p: string) => h.startsWith(p) ? h.slice(p.length) : null;
  let a: string | null;
  if (!h || h === "#" || h === "#today") return { tab: "today", view: "today", arg: "", q };
  if (h === "#tools") return { tab: "tools", view: "tools", arg: "", q };
  if ((a = m("#tool-")) != null) return { tab: "tools", view: "tool", arg: a, q };
  if (h === "#kitchen") return { tab: "kitchen", view: "kitchen", arg: "", q };
  if ((a = m("#kitchen-")) != null) return { tab: "kitchen", view: "kitchen", arg: a, q };
  if (h === "#prep") return { tab: "kitchen", view: "prep", arg: "", q };
  // cooking at home: ready sets, a set, a home recipe, cooking several dishes by the minute
  if (h === "#sets") return { tab: "kitchen", view: "sets", arg: "", q };
  if (h === "#year") return { tab: "kitchen", view: "year", arg: "", q };
  if (h === "#diary") return { tab: "today", view: "diary", arg: "", q };
  if (h === "#dinners") return { tab: "kitchen", view: "dinners", arg: "", q };
  if ((a = m("#set-")) != null) return { tab: "kitchen", view: "set", arg: a, q };
  if ((a = m("#h-")) != null) return { tab: "kitchen", view: "homedish", arg: a, q };
  if (h === "#session") return { tab: "kitchen", view: "session", arg: "", q };
  if ((a = m("#session-")) != null) return { tab: "kitchen", view: "session", arg: a, q };
  if ((a = m("#list-")) != null) return { tab: "kitchen", view: "slist", arg: a, q };
  if (h === "#week") return { tab: "kitchen", view: "week", arg: "", q };
  if (h === "#menu-idea") return { tab: "kitchen", view: "menuidea", arg: "", q };
  if (h === "#stock") return { tab: "kitchen", view: "stock", arg: "", q };
  if ((a = m("#book-")) != null) return { tab: "recipes", view: "book", arg: a, q };
  if (h === "#station") return { tab: "kitchen", view: "station", arg: "", q };
  if (h === "#haccp") return { tab: "kitchen", view: "haccp", arg: "", q };
  if (h === "#suppliers") return { tab: "kitchen", view: "suppliers", arg: "", q };
  if (h === "#prices") return { tab: "kitchen", view: "prices", arg: "", q };
  if ((a = m("#prices-")) != null) return { tab: "recipes", view: "prices", arg: a, q };
  if ((a = m("#compare-")) != null) return { tab: "recipes", view: "compare", arg: a, q };
  if (h === "#import") return { tab: "recipes", view: "import", arg: "", q };
  if (h === "#new" || h === "#new-semi") return { tab: "recipes", view: "editor", arg: h === "#new-semi" ? "+semi" : "+", q };
  if ((a = m("#edit-")) != null) return { tab: "recipes", view: "editor", arg: a, q };
  if (h === "#recipes") return { tab: "recipes", view: "recipes", arg: "", q };
  if (h === "#recipes-fav") return { tab: "recipes", view: "recipes", arg: "fav", q };
  if ((a = m("#folder-")) != null) return { tab: "recipes", view: "recipes", arg: "f:" + a, q };
  if (h === "#recipes-new") return { tab: "recipes", view: "recipes", arg: "new", q };
  if (h === "#recipes-have") return { tab: "recipes", view: "recipes", arg: "have", q };
  if ((a = m("#c-")) != null) return { tab: "recipes", view: "recipes", arg: "c:" + a, q };
  if ((a = m("#d-")) != null) return { tab: "recipes", view: "recipes", arg: "d:" + a, q };
  if ((a = m("#season-")) != null) return { tab: "recipes", view: "season", arg: a, q };
  if ((a = m("#cook-")) != null) return { tab: "recipes", view: "cook", arg: a, q };
  if ((a = m("#r-")) != null) return { tab: "recipes", view: "recipe", arg: a, q };
  if (h === "#guest") return { tab: "app", view: "guest", arg: "", q };
  if ((a = m("#class-")) != null) return { tab: "learn", view: "class", arg: a, q };
  if (h === "#chefpage") return { tab: "app", view: "chefpage", arg: "", q };
  if (h === "#account") return { tab: "app", view: "account", arg: "", q };
  if ((a = m("#team-")) != null) return { tab: "kitchen", view: "team", arg: a, q };
  if ((a = m("#board-")) != null) return { tab: "kitchen", view: "board", arg: a, q };
  // community recipes and the leaderboard were taken out (05.12.2026): old links land on Recipes and Learn
  if (h === "#community" || h.startsWith("#community-")) return { tab: "recipes", view: "recipes", arg: "", q };
  if (h === "#settings") return { tab: "app", view: "settings", arg: "", q };
  if ((a = m("#settings-")) != null) return { tab: "app", view: "settings", arg: a, q };
  if (h === "#learn") return { tab: "learn", view: "learn", arg: "", q };
  if (h === "#onboard-new") return { tab: "learn", view: "onboard", arg: "", q };
  if (h === "#welcome") return { tab: "learn", view: "welcome", arg: "", q };
  if (h === "#challenge" || h === "#blitz" || h === "#badges") return { tab: "learn", view: "game", arg: h.slice(1), q };
  if (h === "#leaders") return { tab: "learn", view: "learn", arg: "", q };
  if (h === "#admin") return { tab: "app", view: "admin", arg: "", q };
  if ((a = m("#shared-")) != null) return { tab: "recipes", view: "shared", arg: a, q };
  if (h === "#review") return { tab: "learn", view: "review", arg: "", q };
  if ((a = m("#m-")) != null) return { tab: "learn", view: "module", arg: a, q };
  if ((a = m("#l-")) != null) return { tab: "learn", view: "lesson", arg: a, q };
  if ((a = m("#quiz-")) != null) return { tab: "learn", view: "quiz", arg: a, q };
  if (h === "#syllabus") return { tab: "learn", view: "syllabus", arg: "", q };
  if ((a = m("#exam-")) != null) return { tab: "learn", view: "exam", arg: a, q };
  return { tab: "today", view: "today", arg: "", q };
}

import { flushSync } from "svelte";
import { hero } from "./hero";
import { arrived } from "./arrive";

// How deep a screen sits: a tab (0), a page inside it (1), a lesson, test or cook mode (2).
// Going deeper slides the new screen in from the right, going back from the left, like a native app (deep analysis 10.12 item 21).
export function depth(r: Route): number {
  if (["lesson", "quiz", "cook", "session", "homedish"].includes(r.view)) return 2;
  if (["today", "tools", "kitchen", "recipes", "learn", "week"].includes(r.view) && !r.arg) return 0;
  if (r.view === "settings" && !r.arg) return 0;
  return 1;
}

/** Height of the graphite band at the top of the screen without its rail: it stays dark behind the two screens while one fades into the other (app.css). */
const band = () => { const m = document.querySelector("main"); if (!m) return 0; const b = [...m.querySelectorAll(".mast, .page > .back, .page > .back + :is(.head, .hd, .sub-h)")].map((e) => e.getBoundingClientRect().bottom); return b.length ? Math.max(0, Math.round(Math.max(...b) - m.getBoundingClientRect().top) - 9) : 0; };

/** One place in the history: its address, how far down it was read, and what the screen wants to find again on Back (a search, open rows). */
interface Place { k: string; h: string; y: number; keep: Record<string, any> }
let seq = 0;
const place = (h: string): Place => ({ k: Date.now().toString(36) + "-" + ++seq, h, y: 0, keep: {} });
const jump = (y: number) => scrollTo({ top: y, behavior: "instant" });

class Router {
  hash = $state(location.hash);
  route = $derived(parse(this.hash));
  #trail: Place[] = [];
  #at = 0;
  #want = location.hash; // the last address asked for: the screen follows a moment later, when its transition starts
  #shown = location.hash; // the address that belongs to the screen on show: another one in the address bar means the reader is already on the way there
  #hold = 0; // the last request to hold a scroll place, so an older one stops
  constructor() {
    // The page scrolls as a whole, so without this every screen would open as far down as the last one was left.
    // The app does it by itself: a new screen starts at its top, Back and Forward return to the same line.
    try { history.scrollRestoration = "manual"; } catch {}
    addEventListener("scroll", () => { const t = this.#trail[this.#at]; if (t && t.h === location.hash) t.y = scrollY; }, { passive: true });
    const fix = (anim: boolean) => {
      const h = location.hash, qi = h.indexOf("?"), base = qi >= 0 ? h.slice(0, qi) : h;
      if (REDIRECT[base]) history.replaceState(null, "", REDIRECT[base] + (qi >= 0 ? h.slice(qi) : ""));
      const next = location.hash, same = next === this.#want; if (anim && same) { this.#shown = next; return; } this.#want = next;
      const at = this.#at, left = this.#trail[at]?.h, y = this.#arrive(next), from = this.#at < at ? left : undefined, hello = () => arrived({ home: parse(next).view === "today", from }); if (same) return;
      const d: any = document, show = () => { this.#shown = next; flushSync(() => (this.hash = next)); this.#scroll(y); hello(); };
      if (anim && d.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) { const a = depth(parse(this.hash)), b = depth(parse(next)); document.documentElement.dataset.vt = b > a ? "fwd" : b < a ? "back" : ""; const old = band(), pic = hero(this.hash, next); const t = d.startViewTransition(() => { show(); const now = band(); d.documentElement.style.setProperty("--vt-h", (old && now ? Math.min(old, now) : old || now) + "px"); return pic.land(); }); t.ready?.catch(() => {}); t.finished?.then(pic.done, pic.done); t.updateCallbackDone?.catch(() => {}); }
      else if (anim) show(); else { this.#shown = next; this.hash = next; }
    };
    fix(false);
    addEventListener("hashchange", () => fix(true));
    // "Back" at the top of a screen, when it leads where the reader came from: the real Back, so the place is kept
    document.addEventListener("click", (e) => {
      const a = (e.target as Element | null)?.closest?.("a.bk") as HTMLAnchorElement | null, prev = this.#trail[this.#at - 1];
      if (a && prev && !e.defaultPrevented && !e.metaKey && !e.ctrlKey && a.hash === prev.h.split("?")[0]) { e.preventDefault(); history.back(); }
    });
  }
  /** Notes the new address in the trail; returns the place to scroll to. */
  #arrive(h: string): number {
    const k = history.state?.tqK, i = k ? this.#trail.findIndex((t) => t.k === k) : -1;
    if (i >= 0) { this.#at = i; this.#trail[i].h = h; return this.#trail[i].y; }
    const p = place(h);
    if (k) { p.k = k; this.#trail = [p]; this.#at = 0; return 0; } // an entry from before a reload
    this.#trail = [...this.#trail.slice(0, this.#at + 1), p]; this.#at = this.#trail.length - 1;
    history.replaceState({ ...(history.state || {}), tqK: p.k }, "");
    return 0;
  }
  /** Scrolls the new screen; a place further down waits until the screen has grown that long, unless the reader scrolls first. */
  #scroll(y: number) {
    const id = ++this.#hold; jump(y); if (!y) return;
    let until = performance.now() + 2500, there = false; const stop = () => { if (this.#hold === id) this.#hold++; };
    for (const ev of ["wheel", "touchstart", "keydown", "pointerdown"]) addEventListener(ev, stop, { once: true, passive: true });
    const p = this.#trail[this.#at], step = () => {
      if (this.#hold !== id) return;
      if (Math.abs(scrollY - y) > 1) { jump(y); p.y = y; }
      // Reached: hold it a moment longer, a bar that folds once it sticks to the top moves the page under the reader
      if (!there && Math.abs(scrollY - y) <= 1) { there = true; until = Math.min(until, performance.now() + 400); }
      if (performance.now() < until) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  /** What this screen keeps for the way back to it: lives as long as its place in the history. */
  get keep(): Record<string, any> { return this.#trail[this.#at]?.keep ?? {}; }
  /** Changes the address of the open screen without a new entry in the history. A screen that is being left does not: the address is the next one's by then. */
  swap(h: string) { if (location.hash !== this.#shown) return; history.replaceState(history.state, "", h); this.#shown = location.hash; const t = this.#trail[this.#at]; if (t) t.h = h; this.#want = h; this.hash = h; }
  /** Shortens the address of a link that has been used, `from` it, to `h`. A cook who has already gone to another screen keeps that address. */
  tidy(from: string, h: string) { if (location.hash === from) { history.replaceState(history.state, "", h); this.#shown = location.hash; } }
  /** Counts the times a list was asked for again under the address it already has. */
  again = $state(0);
  /** A link to a list with a search: also when the address is the same, the list starts over from it and not from what was typed there since. */
  ask(h: string) { if (location.hash !== h) { location.hash = h; return; } const t = this.#trail[this.#at]; if (t) t.keep = {}; this.again++; jump(0); }
  go(h: string) { if (location.hash === h) { this.#want = h; this.hash = h; } else location.hash = h; }
}
export const router = new Router();
