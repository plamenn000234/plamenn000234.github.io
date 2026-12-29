// What the cook does in the kitchen, asked once at the end of the welcome tour (and in Settings).
// For the kitchen roles it only sets starting points: the tools on Today, where the first tap leads, learning games for students.
// "home" (23.12.2026) also changes the menu: Home, My week, Recipes, Tools. Kitchen and Learn stay one tap away on Home and in Settings.
import { read, write, KEYS } from "./store.svelte";
import { who } from "./who.svelte";

export type Role = "home" | "chef" | "cook" | "pastry" | "student";
/** The jobs at work; "home" is asked before them. */
export const ROLES: [Role, string, string][] = [
  ["chef", "Chef or sous-chef", "Events, orders, costs and the team"],
  ["cook", "Line cook", "Tech cards, temperatures and timers on the line"],
  ["pastry", "Pastry", "Doughs, sugar, chocolate and desserts"],
  ["student", "Student or apprentice", "Lessons, tests and certificates"],
];
export const TOOLS_FOR: Record<Role, string[]> = {
  chef: ["cost", "yield", "doneness", "salt"],
  cook: ["doneness", "salt", "sousvide", "yield"],
  pastry: ["bakers", "pastry", "gel", "convert"],
  student: ["convert", "doneness", "ratios", "yield"],
  home: ["doneness", "convert", "pans", "oven"],
};
export const START_AT: Record<Role, string> = { chef: "#kitchen", cook: "#today", pastry: "#d-desserts", student: "#learn", home: "#sets" };

export const role = (): Role | "" => { const r = read<string>(KEYS.role, ""); return (r === "home" || ROLES.some((x) => x[0] === r) ? r : "") as Role | ""; };
/** Saves the role; for students the learning games come on. Returns where to go first. */
export async function setRole(r: Role) {
  write(KEYS.role, r); who.home = r === "home";
  if (r === "student") { const { setGames } = await import("./game.svelte"); setGames(true); }
  return START_AT[r];
}
