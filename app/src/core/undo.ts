// "Undo" after something was removed: one tap does it, one more takes it back. Nobody has to answer "are you sure?" first.
// The saved parts that the change touches are kept as they were. Once one of them changes again the offer is gone, so an
// undo never throws away what was done in between.
import { write, type Key, type Persisted } from "./store.svelte";
import { toast } from "./ui.svelte";
import type { Cue } from "./fuego.svelte";

type Part = Persisted<any> | Key;
const text = (p: Part) => (typeof p === "string" ? localStorage.getItem(p) || "null" : JSON.stringify(p.v));
export function undoable(msg: string, parts: Part[], go: () => void, { cue, back }: { cue?: Cue; back?: () => void } = {}) {
  const was = parts.map(text); go(); const now = parts.map(text);
  toast.undo(msg, () => { parts.forEach((p, i) => { if (was[i] === now[i]) return; const v = JSON.parse(was[i]); if (typeof p === "string") write(p, v); else p.set(v); }); back?.(); }, () => parts.every((p, i) => text(p) === now[i]), cue);
}
