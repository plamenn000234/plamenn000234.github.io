// The screens of the app, for the search at the top: who types "allergens", "fridge temperature" or "backup" wants a screen,
// not a dish. Names and lines are the ones the screens use themselves, so they are in Spanish already.
import { fold } from "./util";
import { ES } from "./es";
export interface Place { href: string; name: string; desc: string; icon: string; /** home, work or both */ who: "h" | "w" | ""; kw: string }
export const PLACES: Place[] = [
  { href: "#week", name: "My week", desc: "Dinners for the week, one shopping list, one cooking plan", icon: "week", who: "h", kw: "shopping list groceries supermarket meal plan planner lista compra super plan semanal menu" },
  { href: "#sets", name: "Ready sets", desc: "Three dinners cooked in one go", icon: "week", who: "h", kw: "meal prep batch cooking sets packs menus cocinar lotes" },
  { href: "#dinners", name: "All home dishes", desc: "Pick your own three. The shopping list and the cooking plan follow.", icon: "book", who: "h", kw: "dinner ideas list platos casa cenas" },
  { href: "#year", name: "52 weeks of dinners", desc: "A dinner set for every week of the year", icon: "week", who: "h", kw: "year calendar season ano calendario temporada" },
  { href: "#diary", name: "Cooking diary", desc: "What you cooked and how it came out", icon: "book", who: "h", kw: "diary history cooked notes stars historial cocinado notas" },
  { href: "#recipes-have", name: "What can I cook?", desc: "Dishes from what is in the fridge", icon: "search", who: "", kw: "fridge pantry leftovers use up ingredients nevera despensa sobras ingredientes" },
  { href: "#recipes-fav", name: "Favourites", desc: "Saved recipes and your folders", icon: "star", who: "", kw: "favorites saved folders bookmarks guardados favoritas carpetas" },
  { href: "#kitchen", name: "Kitchen", desc: "Order list, allergen sheet and guest menu of an event", icon: "kitchen", who: "w", kw: "orders purchase shopping list allergens allergies guests qr menu event banquet pedido compra alergenos invitados evento banquete" },
  { href: "#prep", name: "Prep plan", desc: "Who does what and when, from the order", icon: "tool-prep", who: "w", kw: "mise en place preparation tasks schedule timeline tareas preparacion" },
  { href: "#menu-idea", name: "Suggest a menu", desc: "A menu for an event, by guests and course", icon: "buffet", who: "w", kw: "menu ideas event wedding banquet generator evento boda sugerir" },
  { href: "#haccp", name: "Logs", desc: "Fridge temperatures, cooling, deliveries", icon: "thermo", who: "w", kw: "haccp appcc food safety fridge freezer temperatures cooling delivery inspection log checks temperatura enfriamiento inspeccion registro" },
  { href: "#stock", name: "Stock on hand", desc: "What is on the shelf and what was written off", icon: "stock", who: "w", kw: "stock inventory count waste write off stocktake inventario existencias merma" },
  { href: "#suppliers", name: "Suppliers", desc: "Who delivers what, phone numbers", icon: "stock", who: "w", kw: "vendors delivery phone contact proveedor telefono" },
  { href: "#prices", name: "Product prices", desc: "Your prices, for food cost", icon: "tool-price", who: "w", kw: "price cost price list precios coste" },
  { href: "#import", name: "Import recipes", desc: "From a web page, Excel or CSV", icon: "share", who: "", kw: "import link url website excel csv paste importar enlace web" },
  { href: "#new", name: "New recipe", desc: "Write your own card", icon: "plus", who: "", kw: "add create own recipe write anadir crear propia" },
  { href: "#settings-look", name: "Look", desc: "Theme, language, currency, Fuego", icon: "theme", who: "", kw: "settings dark light mode theme language spanish english currency euro dollar font text size ajustes oscuro claro tema idioma moneda" },
  { href: "#settings-sections", name: "Extra sections", desc: "Home or work, region, HACCP, stock, holiday packs, team", icon: "gear", who: "", kw: "settings role region units metric cups home work diet ajustes rol unidades" },
  { href: "#settings-reminders", name: "Reminders", desc: "Prep days, cooling and temperature checks", icon: "timer", who: "", kw: "settings notifications alerts ajustes notificaciones avisos recordatorios" },
  { href: "#settings-offline", name: "Without internet", desc: "Keep every recipe on this device", icon: "tab-orders", who: "", kw: "settings offline download internet ajustes descargar" },
  { href: "#settings-data", name: "Your data", desc: "Back up everything to a file, restore", icon: "share", who: "", kw: "settings backup back up restore export transfer new phone ajustes copia seguridad restaurar" },
  { href: "#settings-account", name: "Account", desc: "Optional sign-in, usage counts and error reports", icon: "gear", who: "", kw: "settings account sign in login google delete account privacy ajustes cuenta iniciar sesion" },
  { href: "#settings-help", name: "Help", desc: "What's new, the welcome tour, feedback, privacy", icon: "book", who: "", kw: "settings help support feedback bug problem contact tour news ajustes ayuda soporte problema contacto" },
];
const words = (s: string) => fold(s).split(/[^a-z0-9]+/).filter(Boolean);
const SKIP = /^(a|the|my|to|of|for|and|in|how|el|la|los|las|de|del|mi|mis|para|y|en|como)$/;
const bag = new Map<Place, [string[], string[]]>();
/** The screens that have every word of the search, the ones named so first. */
export function places(q: string, home: boolean): Place[] {
  const ws = words(q).filter((w) => !SKIP.test(w)); if (!ws.some((w) => w.length > 2)) return [];
  const score = (p: Place) => { let b = bag.get(p); if (!b) bag.set(p, (b = [words(p.name + " " + (ES[p.name] || "")), words(p.kw)]));
    const [name, kw] = b, in1 = (a: string[], w: string) => a.some((x) => x.startsWith(w)); return ws.every((w) => in1(name, w) || in1(kw, w)) ? 1 + ws.filter((w) => in1(name, w)).length : 0; };
  return PLACES.filter((p) => p.who !== (home ? "w" : "h")).map((p) => [p, score(p)] as const).filter((x) => x[1]).sort((a, b) => b[1] - a[1]).slice(0, 3).map((x) => x[0]);
}
