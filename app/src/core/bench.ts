// The cards open during a shift: portions, ticked products and steps. A phone closes the app while the pan is on, and the card must
// open the way it was left. Kept on this device only (cs-bench), for twelve hours. The rules are pure, so they are unit-tested.
export interface Open { id: string; t: number; /** portions */ p: number; /** ticked products and steps, "part:line" */ g: string[]; d: string[] }
const K = "cs-bench", LIFE = 12 * 3600e3, MAX = 12;
const good = (x: any): x is Open => typeof x?.id === "string" && x.p > 0 && Array.isArray(x.g) && Array.isArray(x.d);
export const onBench = (l: Open[], id: string, now: number) => (Array.isArray(l) ? l.find((x) => good(x) && x.id === id && now - x.t < LIFE) : undefined);
export const toBench = (l: Open[], o: Open): Open[] => [o, ...(Array.isArray(l) ? l.filter((x) => good(x) && x.id !== o.id && o.t - x.t < LIFE) : [])].slice(0, MAX);
const read = (): Open[] => { try { return JSON.parse(localStorage.getItem(K) || "[]"); } catch { return []; } };
export const bench = (id: string) => onBench(read(), id, Date.now());
export const keepBench = (o: Omit<Open, "t">) => { try { localStorage.setItem(K, JSON.stringify(toBench(read(), { ...o, t: Date.now() }))); } catch {} };
