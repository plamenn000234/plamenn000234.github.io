// Holiday packs. Each pack has a date window: inside it, Today shows the pack card and Recipes a chip.
// Packs ship with the site, so a new one needs no Android update. #season-<id> opens a pack at any time (preview).
import { read, write, KEYS } from "./store.svelte";
const dayKey = (t = Date.now()) => { const d = new Date(t); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };

export interface Season {
  id: string; name: string; eyebrow: string;
  from: string; to: string;               // YYYY-MM-DD, both days included
  count: [label: string, date: string][]; // countdown chips
  title: string; blurb: string;
  look: "xmas" | "newyear" | "spring" | "warm";
  secs: [title: string, ids: string[]][];
  links?: [title: string, sub: string, href: string][];
  /** A ready banquet menu: loads into the current order for any number of guests. */
  menu?: { name: string; pax: number; date: string; lines: [course: string, id: string][] };
  /** Prep timeline backwards from service. */
  plan?: [when: string, what: string][];
  /** A short lesson and a test; passing it gives the season badge. */
  lesson?: { title: string; text: string[]; quiz: [q: string, options: string[], right: number][] };
}

export const SEASONS: Season[] = [
  {
    id: "christmas-2026", name: "Christmas 2026", eyebrow: "Christmas · until 26 December",
    from: "2026-11-29", to: "2026-12-26",
    count: [["days to 24.12", "2026-12-24"], ["to Christmas Day", "2026-12-25"]],
    title: "Christmas tech cards for the banquet season",
    blurb: "Roasts, festive canapés, sides and sauces, Christmas baking and mulled drinks from kitchens across Europe and America.",
    look: "xmas",
    secs: [
      ["Canapés & cold starters", ["ce48d753", "a6f447b8", "7cd5b179", "3497fbb5", "48134f7a", "c17b5ee1", "4d339609", "808ddb5c", "2a4c0e96", "5c40013c", "a5d4ec05"]],
      ["Soup", ["735f8294"]],
      ["Roasts & mains", ["e70966d9", "b7e2e45b", "ca2884fa", "c2504aeb", "161295cf", "59d4eb61", "ba966d23", "f3de0d05", "b4fb0d68", "554966bb", "21a146ae", "4556eb30"]],
      ["Vegetarian & vegan mains", ["c8a1a5c8", "c3e53024"]],
      ["Sides, gravy & sauces", ["5e2553e3", "b5bdec88", "3e1c7eca", "d07d3d45", "4cc12d52", "dab7b817", "2cb1dc4a", "b16bcbc1", "d4b5b170", "f4aaba0f"]],
      ["Desserts", ["13d7e08c", "44d2c8ef", "4f97fcfc", "253a7992", "49532b10", "4bd3a621", "4ad05f21"]],
      ["Christmas baking", ["e10495f3", "96cd2e5a", "aff51909", "9c17212d", "51192df1", "379ca4ad", "9a70db16", "7dcab937", "983fbdee", "60c596c3"]],
      ["Hanukkah", ["9b64b5fd"]],
      ["Mulled & festive drinks", ["79a46bcb", "97ac9e45", "1d535b7d", "ca5e8df6", "9f09ef68"]],
    ],
    links: [["Festive & Holidays collection", "All holiday recipes in one collection", "#c-festive-holidays"], ["Plated banquet & wedding", "Plated starters, mains and desserts", "#c-plated-banquet-wedding"]],
  },
  {
    id: "new-year-2027", name: "New Year's Eve", eyebrow: "New Year's Eve · until 6 January",
    from: "2026-12-05", to: "2027-01-06",
    count: [["days to 31.12", "2026-12-31"]],
    title: "A gala dinner for New Year's Eve",
    blurb: "Caviar, oysters and canapés, plated gala courses, the midnight dishes of the world, petits fours and champagne drinks. With a gala menu, a prep timeline and a short test.",
    look: "newyear",
    secs: [
      ["Canapés & caviar", ["2ca5dd42", "a6f447b8", "564c7967", "1522fbf5", "a66e129e", "81f1c59a", "3497fbb5", "84dc9887", "f972990c", "f16f06a4"]],
      ["Raw bar & cold starters", ["2a4c0e96", "33a30530", "764a4b6f", "5d933f40", "a5d4ec05", "4d339609", "999a53ca", "ecc62cf3"]],
      ["Hot starters", ["98d250a2", "7a3303b8", "f359b744", "7bca77be"]],
      ["Gala mains", ["a216bc28", "9908bd65", "fd8ac00f", "1b85ac42", "ba966d23", "0c42fa37"]],
      ["Sharing at the table", ["85a61c3a", "3f2abd46", "e1657502", "16e372cc"]],
      ["Midnight around the world", ["94a33797", "bc02a065", "1371ea55", "a89e1ee2", "681fde53", "13d204c8", "d348dc00", "a09627d8", "50f314db", "9e5df77c", "0590fef7", "ecc00c75", "be845991", "393adeff"]],
      ["Desserts & petits fours", ["4ad05f21", "2909e8db", "55aebf71", "1a0d385f", "96342c16"]],
      ["Champagne & drinks", ["c355fb6c", "94cd9b41", "448d5fcf", "9f09ef68"]],
    ],
    menu: { name: "New Year's Eve gala", pax: 80, date: "2026-12-31", lines: [
      ["Canapés", "a6f447b8"], ["Canapés", "1522fbf5"], ["Cold starter", "4d339609"], ["Fish", "1b85ac42"],
      ["Intermezzo", "96342c16"], ["Main", "a216bc28"], ["Dessert", "4ad05f21"], ["Midnight", "94a33797"],
    ] },
    plan: [
      ["26–27 Dec", "Close the menu and the guest count. Order caviar, oysters, foie gras, lobster and beef fillet now: many suppliers close until 2 January."],
      ["28 Dec", "Brown stocks, jus and sauce bases. Cure the foie gras torchon (it needs 2–3 days)."],
      ["29 Dec", "Start the gravlax cure (48 h). Bake and freeze choux shells and gougères."],
      ["30 Dec", "Mise en place: purées, garnishes, churn the sorbet. Portion and tie the beef. Label everything with date and allergens."],
      ["31 Dec, 10:00", "Check deliveries: chilled ≤ 5 °C, frozen ≤ −15 °C, oysters alive and closed. Prepare canapé bases."],
      ["31 Dec, 15:00", "Assemble the croquembouche in a dry room, away from steam. Set the pass and plate counts."],
      ["31 Dec, 17:30", "Brigade briefing: menu, timings, the allergen matrix, who calls the courses."],
      ["31 Dec, 19:00", "Canapés and drinks. 20:00 first course. Keep 25–30 min between courses."],
      ["31 Dec, 23:30", "Midnight dishes and champagne on the pass. Lentils and cotechino hot by 23:45."],
      ["1 Jan", "Cool and label what is left, count stock, deep clean, close the HACCP logs."],
    ],
    lesson: {
      title: "Running a New Year's Eve gala",
      text: [
        "A gala dinner is a banquet with a fixed start and a fixed peak at midnight. Everything is planned backwards from service time.",
        "Order the expensive and rare products first: caviar, oysters, foie gras, lobster and beef fillet. Many suppliers close from 31 December to 2 January, so there is no second delivery.",
        "Plan more cold courses than usual. Canapés, a cold starter and an intermezzo can be plated ahead and free the stove for the fish and the main.",
        "Live oysters are stored at 2–6 °C, cup side down, under a damp cloth, never in water or a sealed bag. Discard any that stay open when tapped.",
        "Caramel and choux soften in humid air. Assemble the croquembouche as late as possible, in a dry room, away from the dishwasher and the combi oven.",
        "At midnight the guests leave their tables. Have the midnight food and drinks ready on the pass at 23:30 and keep service running until the toast.",
      ],
      quiz: [
        ["What do you order first for a New Year's Eve gala?", ["Bread and butter", "Caviar, oysters, foie gras and beef fillet", "Herbs for garnish", "Cleaning products"], 1],
        ["How do you store live oysters?", ["In fresh water", "In a sealed vacuum bag", "At 2–6 °C, cup side down, under a damp cloth", "Frozen"], 2],
        ["Why assemble the croquembouche late, in a dry room?", ["Caramel and choux go soft in humid air", "It is easier to carry", "Guests like to watch", "Sugar melts in the cold"], 0],
        ["Why plan several cold courses?", ["They are cheaper", "They can be plated ahead and free the stove", "Guests eat less", "They need no allergen check"], 1],
        ["When should the midnight dishes be ready on the pass?", ["At 22:00", "At 23:30", "At 00:15", "After the toast"], 1],
      ],
    },
  },
];

export const seasonById = (id: string) => SEASONS.find((s) => s.id === id);
export const seasonIds = (s: Season) => s.secs.flatMap((x) => x[1]);

const pref = () => read<{ off?: boolean; hide?: string[] }>(KEYS.season, {});
export const seasonsOn = () => !pref().off;
export function setSeasonsOn(on: boolean) { const p = pref(); p.off = !on; write(KEYS.season, p); }
/** "Hide this pack" on Today: only that pack, until the next one. */
export function hideSeason(id: string) { const p = pref(); p.hide = [...new Set([...(p.hide || []), id])]; write(KEYS.season, p); }

/** Packs open today, the nearest holiday first (packs can overlap, e.g. in February). */
export function activeSeasons(today = dayKey()): Season[] {
  if (!seasonsOn()) return [];
  const next = (s: Season) => Math.min(...s.count.map((c) => daysTo(c[1], today)).filter((d) => d >= 0), 999);
  return SEASONS.filter((s) => s.from <= today && today <= s.to).sort((a, b) => next(a) - next(b));
}
/** The pack Today shows: the nearest one the cook has not hidden. */
export const activeSeason = (today = dayKey()) => activeSeasons(today).find((s) => !seasonHidden(s.id)) || null;
export const seasonHidden = (id: string) => (pref().hide || []).includes(id);
export function daysTo(date: string, today = dayKey()) {
  return Math.round((Date.parse(date + "T12:00:00") - Date.parse(today + "T12:00:00")) / 864e5);
}

/** Season test results, kept with the other season settings. */
export function seasonQuiz(id: string): number | null { const q = (read<any>(KEYS.season, {}).quiz || {})[id]; return typeof q === "number" ? q : null; }
export function saveSeasonQuiz(id: string, pct: number) { const p = read<any>(KEYS.season, {}); p.quiz = { ...(p.quiz || {}), [id]: Math.max(pct, p.quiz?.[id] || 0) }; write(KEYS.season, p); }
