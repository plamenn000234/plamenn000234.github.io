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
