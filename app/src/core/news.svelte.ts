// "What's new": one short card on Today after an update, until the cook taps "Got it". The full list is in Settings.
// Keep each release to 3 short items (the Today card shows only the first 3). Add new entries at the top; the first entry's id is what the card compares with bb-news3.
import { Persisted, KEYS, read } from "./store.svelte";
export interface News { id: string; date: string; items: [title: string, text: string, href: string][] }
// the iPhone app has no place in the share sheet of Safari yet
const IOS = typeof document !== "undefined" && document.documentElement.classList.contains("ios-app");
export const NEWS: News[] = [
  { id: "2027-01-3.7", date: "January 2027", items: [
    ["A drawing for every dish", "Each kind of dish, every collection, lesson and holiday now has its own engraving, large on the recipe page.", "#recipes"],
    ["Search the way you speak", "Type goulash for 12 or soup 30 minutes. The search also opens tools, settings and other screens.", "#recipes"],
    ["Undo instead of questions", "Removed a dish, a list or a folder by mistake? Tap Undo in the message at the bottom.", "#today"],
  ] },
  { id: "2027-01-3.6", date: "January 2027", items: [
    ["Put recipes in folders", "Christmas menu, staff meal, Sundays: open a recipe, tap More, then Put in a folder. A folder prints as one card book.", "#recipes-fav"],
    ["Recipes from the web", IOS ? "Paste the address of a recipe page. Ingredients come in with their amounts, ready to scale." : "Paste the address of a recipe page, or share the page to Toquebook. Ingredients come in with their amounts, ready to scale.", "#import"],
    ["Hands full? Listen", "In cook mode tap the speaker: every step is read aloud with its amounts, and each one can be ticked off.", "#recipes"],
  ] },
  { id: "2026-12-year", date: "December 2026", items: [
    ["Shop together", "My week, Shopping: send a link and tick the list from two phones. The other person needs no account.", "#week?v=2"],
    ["52 weeks of dinners", "Every week of the year has its own set of three dinners. One tap puts it into your week, and the app counts the weeks you have cooked.", "#year"],
    ["What is in the fridge?", "Type a product, such as chicken or leek, and see every home dish that uses it. One tap puts it into your week.", "#dinners"],
  ] },
  { id: "2026-12-3.4", date: "December 2026", items: [
    ["Ready sets for the week", "Ready sets of three dishes in plain words: a shopping list, one cooking session planned minute by minute, dinner for five evenings.", "#sets"],
    ["What don't you eat?", "Mark allergens, meat or fish once and the sets change to fit. Any dish can be swapped, and the shopping list follows.", "#sets"],
    ["Cooking at home?", "Settings, Where you cook: My week and the whole recipe library come to the front.", "#settings-sections"],
  ] },
  { id: "2026-12-3.3", date: "December 2026", items: [
    ["Write to the chef", "A problem, an idea or a missing dish: write from the card at the foot of Today or from Settings, Help. Your email is optional.", "#today"],
    ["Menu ideas for events", "Kitchen, Suggest a menu: pick the format, courses and guests, and get a menu from the library to start from.", "#menu-idea"],
    ["Made with Toquebook", "Order lists, prep lists, stock counts and HACCP logs you print or send carry a small Toquebook line at the foot of each page.", "#kitchen"],
  ] },
  { id: "2026-12-17", date: "17 December 2026", items: [
    ["Easier on the battery", "Fuego and the animated icons stop drawing when nobody has touched the phone for a short while. The next touch wakes them.", "#today"],
    ["Missing a dish? Ask the chef", "When a search finds nothing, one tap writes to the chef with your search already in the mail.", "#recipes"],
  ] },
  { id: "2026-12-05", date: "5 December 2026", items: [
    ["Your tech cards from Excel", "Import your own recipes from an .xlsx or .csv file, or paste the rows from a spreadsheet. Allergens are suggested from the ingredient names for you to check.", "#import"],
    ["Events in five steps", "Kitchen now walks you through an event: the date and guests, the dishes (add them right there), the shopping list, a prep plan by day and the files to print.", "#kitchen"],
    ["Simpler screens", "Two tools up front on a recipe and the rest under More tools; yield and trim are one tool; holiday packs take one line on Today.", "#tools"],
    ["Learn without the noise", "Lessons, tests and certificates first. Ranks, XP and badges: Settings → Extra sections → Learning games.", "#learn"],
    ["Cook mode stays clean", "Only the step, the grams and the timer.", "#recipes"],
  ] },
  { id: "2026-11-30", date: "30 November 2026", items: [
    ["Holiday packs", "Christmas, New Year, Lunar New Year, Valentine's, Mardi Gras, St Patrick's, Holi, Ramadan & Eid, Easter, Passover, Mother's Day, Eid al-Adha, summer grill, Mid-Autumn, Oktoberfest, Diwali, Halloween, Thanksgiving and Hanukkah: tech cards, a menu for your order, a prep timeline and a short test.", "#season-new-year-2027"],
    ["Leaderboard and games", "Ranks, badges, a weekly challenge and blitz. Signed in: your kitchen's table and a public board under a nickname.", "#learn"],
    ["Sync and reminders", "Signed in, your phone and tablet stay in sync. Reminders for the card of the day and temperature checks are in Settings.", "#settings-reminders"],
    ["A new look", "Today shows your shift at a glance, tools show their last result, recipes show allergen icons.", "#today"],
  ] },
  { id: "2026-11-29", date: "29 November 2026", items: [
    ["6 new Learn modules", "Butchery, garde manger & charcuterie, bread, kitchen equipment, banquets, modern techniques.", "#learn"],
    ["10 new lessons in the first modules", "Hygiene, reading a tech card, sharpening, vegetable prep, cleaning, fridge order, pickles, cultured dairy, free-from, nutrition.", "#learn"],
    ["Simpler recipe page", "Allergens under the title; PDF, service card and share are under More.", "#recipes"],
  ] },
  { id: "2026-11-28", date: "28 November 2026", items: [
    ["2,000 new professional tech cards", "Now 6,945 in total: Bulgaria and the Balkans, France, Italy, Spain, Turkey, the Middle East, Asia, the Americas and hotel buffet classics.", "#recipes"],
    ["Recipes by dish", "Recipes → What dish: soups, mains, desserts… then pick what it is made of and the cuisine.", "#recipes"],
    ["Bulgaria is in Adriatic & Balkan", "Kapama, shkembe, kavarma, banitsa and the rest, together with Serbia, Croatia, Romania and more.", "#c-adriatic-balkan"],
  ] },
  { id: "2026-11-27", date: "27 November 2026", items: [
    ["Make it mine", "Copy any library recipe and change grams, steps and serving.", "#recipes"],
    ["My notes", "Add your kitchen's notes to any recipe. They show in cook mode and in the PDF.", "#recipes"],
    ["Gels & thickeners", "Gelatin sheets or powder by bloom, agar, starch, roux and xanthan.", "#tool-gel"],
    ["Food safety logs", "Fridge temperatures, cooling and deliveries with a monthly PDF. Turn on in Settings.", "#settings-sections"],
    ["Allergens for guests", "Kitchen → Allergen matrix → QR for guests: table cards with a QR code.", "#kitchen"],
    ["Onboard a new cook", "Learn → For chefs: one link with tests, recipes and a first-week checklist.", "#onboard-new"],
    ["Stock and write-offs", "What you have, write-offs with a reason and value, what to buy for an order. Turn on in Settings.", "#settings-sections"],
    ["Menu engineering", "Tools → Menu engineering: which dishes are stars and which to rework, from your sales.", "#tool-menu"],
    ["Account, if you want one", "Sign in with Google for a cloud copy, a shared kitchen with roles and a live prep board.", "#account"],
    ["Community recipes", "Recipes → Community: find recipes other cooks shared, share your own.", "#recipes"],
    ["Recipes without…", "Filters → Without: hide recipes with mushrooms, pork or anything else.", "#recipes"],
  ] },
];
const seen = new Persisted<string>(KEYS.news, "");
// A first start gets the welcome tour instead, so it starts with everything marked as seen.
if (!seen.v && !read<number>(KEYS.tour, 0)) seen.set(NEWS[0].id);
class NewsState {
  show = $state(seen.v !== NEWS[0].id);
  done() { this.show = false; seen.set(NEWS[0].id); }
}
export const news = new NewsState();
