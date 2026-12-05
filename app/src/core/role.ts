// What the cook does in the kitchen, asked once at the end of the welcome tour (and in Settings).
// It only sets starting points: the tools on Today, where the first tap leads, learning games for students. Nothing is hidden.
import { read, write, KEYS } from "./store.svelte";

export type Role = "chef" | "cook" | "pastry" | "student";
export const ROLES: [Role, string, string][] = [
  ["chef", "Chef or sous-chef", "Events, orders, costs and the team"],
  ["cook", "Cook", "Tech cards, temperatures and timers on the line"],
  ["pastry", "Pastry", "Doughs, sugar, chocolate and desserts"],
  ["student", "Student or apprentice", "Lessons, tests and certificates"],
];
export const TOOLS_FOR: Record<Role, string[]> = {
  chef: ["cost", "yield", "doneness", "salt"],
  cook: ["doneness", "salt", "sousvide", "yield"],
  pastry: ["bakers", "pastry", "gel", "convert"],
  student: ["convert", "doneness", "ratios", "yield"],
};
export const START_AT: Record<Role, string> = { chef: "#kitchen", cook: "#today", pastry: "#d-desserts", student: "#learn" };

export const role = (): Role | "" => { const r = read<string>(KEYS.role, ""); return (ROLES.some((x) => x[0] === r) ? r : "") as Role | ""; };
/** Saves the role; for students the learning games come on. Returns where to go first. */
export async function setRole(r: Role) {
  write(KEYS.role, r);
  if (r === "student") { const { setGames } = await import("./game.svelte"); setGames(true); }
  return START_AT[r];
}
