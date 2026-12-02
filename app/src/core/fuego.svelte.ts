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
