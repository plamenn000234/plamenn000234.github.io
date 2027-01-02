// The "Add to my week" button of every screen: one tap puts a dish in, one more takes it out, and that can be taken back.
import { home, inWeek, setHome, toggleExtra, toggleWeek, wk } from "./weekState.svelte";
import { toast } from "./ui.svelte";
import { undoable } from "./undo";

/** plain: as its home version, where the dish has one. */
export function weekTap(id: string, plain = true) {
  if (inWeek(id)) { undoable("Removed from my week", [wk], () => toggleWeek(id)); return; }
  if (plain && home.d?.r[id]?.c) toggleExtra(id); else if (toggleWeek(id) && plain && home.d?.r[id]) setHome(id, true);
  if (inWeek(id)) toast.show("Added to my week");
}
