// The cook's own folders as the screens see them (bb-folders): on the device, in the backup and in the cloud copy.
import { Persisted, KEYS } from "./store.svelte";
import { cleanFolders, create, inFolder, put, remove, rename, type Folder } from "./folders";

export const folders = new Persisted<Folder[]>(KEYS.folders, []);
folders.v = cleanFolders(folders.v);
export const foldersOf = (id: string) => inFolder(folders.v, id);
export const putIn = (folder: string, id: string) => folders.set(put(folders.v, folder, id));
export const newFolder = (n: string, id = "") => folders.set(create(folders.v, n, id));
export const nameFolder = (folder: string, n: string) => folders.set(rename(folders.v, folder, n));
export const dropFolder = (folder: string) => folders.set(remove(folders.v, folder));
