// The last searches that led somewhere, on this device only (cs-finds: not in the backup, not in the cloud copy).
import { fold } from "./util";
const K = "cs-finds", N = 6;
export function addFind(l: string[], q: string): string[] {
  const t = q.trim().replace(/\s+/g, " ").slice(0, 60), f = fold(t); if (f.length < 2) return l;
  return [t, ...l.filter((x, i) => fold(x) !== f && !(i === 0 && f.startsWith(fold(x))))].slice(0, N);
}
function read(): string[] { try { const v = JSON.parse(localStorage.getItem(K) || "[]"); return Array.isArray(v) ? v.filter((x) => typeof x === "string").slice(0, N) : []; } catch { return []; } }
class Finds {
  v = $state.raw<string[]>(read());
  #set(l: string[]) { this.v = l; try { if (l.length) localStorage.setItem(K, JSON.stringify(l)); else localStorage.removeItem(K); } catch {} }
  add(q: string) { this.#set(addFind(this.v, q)); }
  clear() { this.#set([]); }
}
export const finds = new Finds();
