// Fuego, the kitchen flame: the setting, and app events that make him react.
// The Rive file's state machine "Fuego" has inputs: mood 0-6, follow, lookX/lookY -100..100, heat 0-3, rank 0-4,
// season 0-6 (holiday outfit), particles 0-9 (holiday snow, confetti...), triggers tap/nod/scare/wink, the kitchen calls
// heard/eightysix/behind/hot/celebrate and rankUp. The flame always burns on its own.
import { Persisted, KEYS } from "./store.svelte";
import { activeSeason } from "./seasons";

// bell: the bell on the pass for Service! and a new rank (unset = on; timers keep their own alarm).
// on: Fuego himself; anim: the small animations without him (timer burner, tab and tool icons, marks, loader...).
// Unset = on, except on a weak phone (2 GB of memory or less, or data saver on): there they start off; Fuego stays.
export const fuegoSet = new Persisted<{ on: boolean; anim?: boolean; bell?: boolean }>(KEYS.fuego, { on: true });
export const weak = (() => { try { const n = navigator as any; return (n.deviceMemory && n.deviceMemory <= 2) || n.connection?.saveData === true; } catch { return false; } })();
export const animOn = () => fuegoSet.v.anim ?? !weak;

/** What happened in the app, as Fuego sees it. */
export type Cue = "nod" | "alarm" | "proud" | "tap" | "angry" | "heard" | "eightysix" | "behind" | "hot" | "celebrate";

type Fn = (c: Cue) => void;
const ears = new Set<Fn>();

export const fuego = {
  /** Every Fuego on screen listens; returns the function that stops listening. */
  listen(f: Fn) { ears.add(f); return () => { ears.delete(f); }; },
  /** How many Fuegos are on screen now (the toast shows a small one only when no other is visible). */
  get count() { return ears.size; },
  cue(c: Cue) { if (fuegoSet.v.on) for (const f of ears) f(c); },
};

/** His holiday outfit and the holiday particles around him, on the dates of the holiday pack Today shows
 *  (the same outfits as on toquebook.app). Outfits: 1 Santa hat, 2 party hat, 3 red knot, 4 bunny ears, 5 witch hat, 6 lantern.
 *  Particles: 1 snow, 2 confetti, 3 hearts, 4 shamrocks, 5 colours, 6 gold, 7 blue and white, 8 leaves, 9 petals. */
const OUTFIT: Record<string, number> = { christmas: 1, "new-year": 2, "lunar-new-year": 3, easter: 4, halloween: 5, ramadan: 6, "eid-al-adha": 6 };
const SPARKS: Record<string, number> = { xmas: 1, newyear: 2, carnival: 2, love: 3, shamrock: 4, holi: 5, lunar: 6, ramadan: 6, diwali: 6, okto: 7, hanukkah: 7, harvest: 8, spooky: 8, spring: 9 };
export function holiday(): { season: number; particles: number } {
  try {
    const s = activeSeason(); if (!s) return { season: 0, particles: 0 };
    // until the holiday itself (the last countdown day), like the site
    const t = new Date(), day = t.getFullYear() + "-" + String(t.getMonth() + 1).padStart(2, "0") + "-" + String(t.getDate()).padStart(2, "0");
    if (s.count.length && day > s.count.map((c) => c[1]).sort().slice(-1)[0]) return { season: 0, particles: 0 };
    return { season: OUTFIT[s.id.replace(/-\d{4}$/, "")] || 0, particles: SPARKS[s.look] || 0 };
  } catch { return { season: 0, particles: 0 }; }
}

/** Animations off in the phone settings: Fuego stands still. */
export const still = () => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { return false; } };

/** Kitchen slang, one line at a time (a long press on Fuego). */
const SLANG = [
  "Heard! = I got the order, chef", "86'd = that dish is off the menu tonight", "Behind! = I'm walking behind you, don't step back",
  "Hands! = plates are ready, take them to the guests", "All day = the total count across all tickets", "Fire table 4 = start cooking their next course",
  "In the weeds = buried in orders", "On the fly = I need it right now", "Mise en place = everything in its place before service",
  "Walk-in = the walk-in fridge", "Corner! = coming round the corner, careful", "Family meal = the staff meal before service",
  "Sharp! = I'm carrying a knife", "Hot behind! = hot pan coming through", "Dead plate = a plate that waited too long on the pass",
];
let si = Math.floor(Math.random() * SLANG.length);
export const slang = () => SLANG[si++ % SLANG.length];

/** Days since the app was last opened on this phone (local key, not synced). Call once per app start. */
export function awayDays(): number {
  const now = Date.now();
  try { const last = +(localStorage.getItem("bb-seen") || 0); localStorage.setItem("bb-seen", String(now)); return last ? (now - last) / 864e5 : 0; } catch { return 0; }
}
