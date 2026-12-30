// A card that was merged into another one lives on under the new id: stars, folders and the diary move over at the start, so the lists
// show it and the count is right. byId still knows the old id for links and plans.
import { byId } from "./catalog";
import { cleanDiary } from "./diary";
import { diary } from "./diary.svelte";
import { folders } from "./folders.svelte";
import { favs } from "./kitchen.svelte";

const now = (ids: string[]) => [...new Set(ids.map((id) => byId.get(id)?.id ?? id))];
const same = (a: string[], b: string[]) => a.length === b.length && a.every((x, i) => x === b[i]);
export function moveMerged() {
  const f = now(favs.v); if (!same(f, favs.v)) favs.set(f);
  const l = folders.v.map((x) => ({ ...x, ids: now(x.ids) })); if (l.some((x, i) => !same(x.ids, folders.v[i].ids))) folders.set(l);
  const d = diary.v.map((e) => ({ ...e, k: byId.get(e.k)?.id ?? e.k })); if (d.some((e, i) => e.k !== diary.v[i].k)) diary.set(cleanDiary(d));
}
