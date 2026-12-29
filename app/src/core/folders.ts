// The cook's own folders of recipes ("Christmas menu", "Staff meal"): a recipe can lie in several of them.
// Pure (no stores), so it is unit-tested; kept in bb-folders (folders.svelte.ts).
export interface Folder { id: string; n: string; ids: string[] }
const LONG = 40, MAX = 60;
const tidy = (n: string) => n.replace(/\s+/g, " ").trim().slice(0, LONG).trim(), low = (n: string) => tidy(n).toLowerCase();

export const cleanFolders = (x: unknown): Folder[] => (Array.isArray(x) ? x : []).flatMap((f: any) =>
  typeof f?.id === "string" && typeof f.n === "string" ? [{ id: f.id, n: f.n, ids: [...new Set((Array.isArray(f.ids) ? f.ids : []).filter((i: unknown) => typeof i === "string"))] as string[] }] : []);
/** A new folder, first in the list. A name that is there already opens that folder instead of making a second one. */
export function create(l: Folder[], name: string, id = ""): Folder[] {
  const n = tidy(name); if (!n) return l;
  const same = l.find((f) => low(f.n) === low(n));
  if (same) return id && !same.ids.includes(id) ? put(l, same.id, id) : l;
  if (l.length >= MAX) return l;
  let k = Date.now().toString(36); while (l.some((f) => f.id === k)) k += "a";
  return [{ id: k, n, ids: id ? [id] : [] }, ...l];
}
/** In, or out when it is in already. */
export const put = (l: Folder[], folder: string, id: string): Folder[] => l.map((f) => (f.id !== folder ? f : { ...f, ids: f.ids.includes(id) ? f.ids.filter((x) => x !== id) : [id, ...f.ids] }));
export const inFolder = (l: Folder[], id: string) => l.filter((f) => f.ids.includes(id));
export function rename(l: Folder[], folder: string, name: string): Folder[] {
  const n = tidy(name); if (!n || l.some((f) => f.id !== folder && low(f.n) === low(n))) return l;
  return l.map((f) => (f.id === folder ? { ...f, n } : f));
}
export const remove = (l: Folder[], folder: string) => l.filter((f) => f.id !== folder);
