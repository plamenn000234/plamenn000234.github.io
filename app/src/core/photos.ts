// Photos of the cook's own work for station practice. Kept in IndexedDB on this device only:
// they are too big for localStorage and are not sent to the cloud copy.
const DB = "tq-photos", ST = "p";
let dbp: Promise<IDBDatabase> | null = null;
function db() {
  if (!dbp) dbp = new Promise((ok, no) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(ST); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  return dbp;
}
async function tx<T>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>) {
  const d = await db();
  return new Promise<T>((ok, no) => { const r = f(d.transaction(ST, mode).objectStore(ST)); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
}
export const photoGet = (k: string) => tx<string | undefined>("readonly", (s) => s.get(k)).catch(() => undefined);
export const photoPut = (k: string, url: string) => tx("readwrite", (s) => s.put(url, k));
export const photoDel = (k: string) => tx("readwrite", (s) => s.delete(k));
/** A picked image file as a JPEG data URL, longest side at most `max` px. */
export function shrink(f: File, max = 900): Promise<string> {
  return new Promise((ok, no) => {
    const img = new Image(), url = URL.createObjectURL(f);
    img.onload = () => {
      const s = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement("canvas"); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      const g = c.getContext("2d")!; g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); ok(c.toDataURL("image/jpeg", 0.82));
    };
    img.onerror = () => { URL.revokeObjectURL(url); no(new Error("image")); };
    img.src = url;
  });
}
