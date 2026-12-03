// Fuego, the kitchen flame: the setting, and app events that make him react.
// The Rive file has one state machine "Fuego" with inputs: mood 0-6, follow, lookX/lookY -100..100,
// triggers tap/nod/scare/wink. The flame always burns on its own; inputs move only the eyes.
import { Persisted, KEYS } from "./store.svelte";

export const fuegoSet = new Persisted<{ on: boolean }>(KEYS.fuego, { on: true });

/** What happened in the app, as Fuego sees it. */
export type Cue = "nod" | "alarm" | "proud" | "tap" | "angry";

type Fn = (c: Cue) => void;
const ears = new Set<Fn>();

export const fuego = {
  /** Every Fuego on screen listens; returns the function that stops listening. */
  listen(f: Fn) { ears.add(f); return () => { ears.delete(f); }; },
  /** How many Fuegos are on screen now (the toast shows a small one only when no other is visible). */
  get count() { return ears.size; },
  cue(c: Cue) { if (fuegoSet.v.on) for (const f of ears) f(c); },
};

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
