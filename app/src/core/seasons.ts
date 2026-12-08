// Holiday packs. Each pack has a date window: inside it, Today shows the pack card and Recipes a chip.
// Packs ship with the site, so a new one needs no Android update. #season-<id> opens a pack at any time (preview).
import { read, write, KEYS } from "./store.svelte";
import { MARDI, PADDY, HOLI, PESACH, MOTHER, ADHA, GRILL, MOON, OKTO, DIWALI, SPOOKY, HANUKKAH } from "./seasons-more";
const dayKey = (t = Date.now()) => { const d = new Date(t); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };

export interface Season {
  id: string; name: string; eyebrow: string;
  from: string; to: string;               // YYYY-MM-DD, both days included
  count: [label: string, date: string][]; // countdown chips
  title: string; blurb: string;
  look: "xmas" | "newyear" | "lunar" | "love" | "ramadan" | "spring" | "harvest" | "carnival" | "shamrock" | "holi" | "okto" | "diwali" | "spooky" | "hanukkah" | "warm";
  secs: [title: string, ids: string[]][];
  links?: [title: string, sub: string, href: string][];
  /** A ready banquet menu: loads into the current order for any number of guests. */
  menu?: { name: string; pax: number; date: string; lines: [course: string, id: string][] };
  /** Prep timeline backwards from service. */
  plan?: [when: string, what: string][];
  /** A short lesson and a test; passing it gives the season badge. */
  lesson?: { title: string; text: string[]; quiz: [q: string, options: string[], right: number][] };
}

// 2027 packs, written out in full. Later years are made from them below: new dates and the text that names a date.
const BASE: Season[] = [
  {
    id: "christmas-2026", name: "Christmas 2026", eyebrow: "Christmas · until 26 December",
    from: "2026-11-29", to: "2026-12-26",
    count: [["days to 24.12", "2026-12-24"], ["to Christmas Day", "2026-12-25"]],
    title: "Christmas tech cards for the banquet season",
    blurb: "Roasts, festive canapés, sides and sauces, Christmas baking and mulled drinks from kitchens across Europe and America.",
    look: "xmas",
    secs: [
      ["Canapés & cold starters", ["ce48d753", "a6f447b8", "7cd5b179", "3497fbb5", "48134f7a", "c17b5ee1", "4d339609", "808ddb5c", "2a4c0e96", "5c40013c", "a5d4ec05", "23c35c62", "10476c3d", "69703e91", "4c049c20", "6759f829", "21268bd9", "b65b1257", "796ee05e", "c83ca54f", "c810a5ed", "197e29f2", "649f8b87", "44105bd6", "cc36f71f", "e891b9d6"]],
      ["Soup", ["735f8294", "7a3ba856", "60b4166f", "4aedb3ae", "42fec4a6", "9d823916", "bbe37568", "a4711f09", "b024a700", "8fc49b94", "f4a450c0"]],
      ["Roasts & mains", ["e70966d9", "b7e2e45b", "ca2884fa", "c2504aeb", "161295cf", "59d4eb61", "ba966d23", "f3de0d05", "b4fb0d68", "554966bb", "21a146ae", "4556eb30", "533c8bac", "65444d74", "c3162965", "312571c3", "106e78e1", "12c20866", "933a8806", "ef4cbb7e", "93742aa3", "7ab543a6", "69d94cc2", "3fd0fddc", "593bce1b", "6a7c1e61", "7d449e39", "fe564b40", "724447b6", "7bab807e", "2e100356"]],
      ["Vegetarian & vegan mains", ["c8a1a5c8", "c3e53024", "8a999977", "c6cf659f", "00366233", "b2eaa195", "5db14853", "3e77dbe5", "f9849543", "a19c2d30"]],
      ["Sides, gravy & sauces", ["5e2553e3", "b5bdec88", "3e1c7eca", "d07d3d45", "4cc12d52", "dab7b817", "2cb1dc4a", "b16bcbc1", "d4b5b170", "f4aaba0f", "08d745fc", "b969ecc2", "80166c1d", "75f0ecd0", "20c7fc9f", "e29dda0f", "e7cf18e2", "24443547", "08310942", "73511464"]],
      ["Desserts", ["13d7e08c", "44d2c8ef", "4f97fcfc", "253a7992", "49532b10", "4bd3a621", "4ad05f21", "df73a7e3", "c7cfdb79", "67face91", "9bd57002", "c0fb0a5a", "5cb40858", "776f7fdc", "97606efd", "b7215205", "baf51ca4", "cc527952", "d4a4ccab"]],
      ["Christmas baking", ["e10495f3", "96cd2e5a", "aff51909", "9c17212d", "51192df1", "379ca4ad", "9a70db16", "7dcab937", "983fbdee", "60c596c3", "eb5ada6f", "28b00b10", "a3d2846e", "326f87c5", "9462d793", "5aa4c8d7", "be3e0240", "ac3a9035", "1afa3ed1", "31e2d645", "074da866", "e66efab7", "c438c8e3", "cf082558", "a1ce6b94", "cc598ed9", "2424d29b", "09f43bce"]],
      ["Hanukkah", ["9b64b5fd"]],
      ["Mulled & festive drinks", ["79a46bcb", "97ac9e45", "1d535b7d", "ca5e8df6", "9f09ef68", "6c2a0695", "d564198d", "ff109f44", "a86f61ce", "c1170f57", "46b0b22f", "b05c0759", "5d1b3fc5", "344b82ce", "ca4085f6", "83aca34c", "4bf87475", "6147a76e", "b07ad6c8"]],
      ["Christmas Eve & around the world", ["2dea6ce6", "15fc9328", "314beaac", "6bd9f1ca", "2db5b88c", "b07198ed", "fa326acc", "1784fd66"]],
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
      ["Canapés & caviar", ["2ca5dd42", "a6f447b8", "564c7967", "1522fbf5", "a66e129e", "81f1c59a", "3497fbb5", "84dc9887", "f972990c", "f16f06a4", "7cd5b179", "48134f7a", "197e29f2", "0f3164db", "23c35c62", "44cb112b", "a4b973b6", "ed050519"]],
      ["Raw bar & cold starters", ["2a4c0e96", "33a30530", "764a4b6f", "5d933f40", "a5d4ec05", "4d339609", "999a53ca", "ecc62cf3", "535585e5", "c77228f7", "5aeef238", "1374d618", "7dacfd22", "73092329", "5c40013c", "566cf131", "c2df6cd4", "5335d496", "c810a5ed", "bf5dd286"]],
      ["Hot starters", ["98d250a2", "7a3303b8", "f359b744", "7bca77be", "6af1675e", "80de3346", "2cec6c86", "0cfd3752", "bbe37568", "7a3ba856"]],
      ["Gala mains", ["a216bc28", "9908bd65", "fd8ac00f", "1b85ac42", "ba966d23", "0c42fa37", "cb139893", "fafc6136", "27aa392c", "fa95db61", "b4fb0d68", "f3de0d05", "57b6e88f", "638574af", "cb3bd6fe", "533c8bac", "65444d74", "9e0bffbd"]],
      ["Sharing at the table", ["85a61c3a", "3f2abd46", "e1657502", "16e372cc"]],
      ["Midnight around the world", ["94a33797", "bc02a065", "1371ea55", "a89e1ee2", "681fde53", "13d204c8", "d348dc00", "a09627d8", "50f314db", "9e5df77c", "0590fef7", "ecc00c75", "be845991", "393adeff", "b162d3b3", "4277b003", "f2881293", "15027a58", "f64edf3a", "f052bf9e"]],
      ["Desserts & petits fours", ["4ad05f21", "2909e8db", "55aebf71", "1a0d385f", "96342c16", "81297069", "58e69a02", "73e81ac9", "8ac23492", "7716fe74", "74ac054a", "f6f66e47", "95a01de4", "f8b246bb", "8c2d2c6f", "879adf88", "431cb992", "b0fc333e", "58fa80e3", "18237ff1", "6609046d", "9d006cab", "97504f25", "ce511074", "df8e62c9"]],
      ["Champagne & drinks", ["c355fb6c", "94cd9b41", "448d5fcf", "9f09ef68", "08c3f91c", "b77b1ddc", "edec901d", "3a68d10a", "3d20fd83", "55365671", "b1fcbcf9", "fd614a25", "18b93af8", "3a3820e8"]],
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
  {
    id: "lunar-new-year-2027", name: "Lunar New Year", eyebrow: "Lunar New Year · until 20 February",
    from: "2027-01-07", to: "2027-02-20",
    count: [["days to 6.02", "2027-02-06"], ["to Lantern Festival", "2027-02-20"]],
    title: "A reunion banquet for the Year of the Goat",
    blurb: "Dumplings, whole fish, roast duck and crisp pork, long-life noodles, the Korean Seollal table, Vietnamese Tết braises and sweets for luck. With a banquet menu for round tables, a prep timeline and a short test.",
    look: "lunar",
    secs: [
      ["Prosperity salad & cold plates", ["13d204c8", "dc6de005", "beca2fa8", "182b1bf4", "7e9acb1f", "fe702fe1", "b8e59242", "272dd759", "9d32450c", "3c92ada1", "2002b1b4"]],
      ["Dumplings & dim sum", ["681fde53", "e6f4269d", "2305a1e7", "468bc693", "967718a3", "619e2966", "b2f364e5", "60a8a623", "18b70631", "214ac6f0", "a17492ef", "3b2c282f", "491b173e", "f4e61d6e", "07782ea9", "cc8aa4e5", "6fbb8d19", "76c4c203", "9511752f", "d928afd2", "157b9c13", "c7de74d0", "a315d478", "2683a4e4", "6f824643", "744dae5b", "59415447", "0c588777", "0b4a0a97", "0a2508eb", "1e64af22", "873b1b1c", "88d04085"]],
      ["Soups", ["9b0c7ab4", "b44c3200", "03b3cbfa", "4c4bbd52", "58b31422", "250da816", "c845fdf9", "97f5a0cd", "71faae4b"]],
      ["Whole fish & seafood", ["46d2f43a", "865c3f39", "afd2869a", "4c8aec08", "ff921bdf", "4d9f9d74", "7dbcbca4", "aabe6895", "9f12a39b", "d4eea9b6", "394ea9cf", "7b5b1f2a", "161387e2", "35f346ed"]],
      ["Roast duck, pork & chicken", ["d50f7322", "e09f2f1d", "aaeaaaff", "9487ef06", "fb179915", "5cf25035", "dd44ecdb", "9b2e0e83", "8d8eb792", "a531ccf8", "4c1e7bae", "3103d210", "7dbcaa54", "825c5cdd", "24f057eb", "b51c2c6d", "d03258c3", "35aedd15", "cdeadcd1", "d735bccf", "baeaa52c", "ed3cfbf6", "aeda27af", "399e73ae"]],
      ["Long-life noodles, rice & greens", ["5e5f573f", "ffd220b3", "2d9a4d6f", "e459deb4", "1007bdfb", "81ba9baa", "9d8a9f8e", "24b1d2a7", "ea0ee93b", "4af96893", "852c9548", "1558ea3a", "8cacfadc", "7adacdeb", "300cb075", "66d4c9b6"]],
      ["The Seollal table (Korea)", ["5675793e", "b19d3517", "cd19158c", "91eb4afc", "a22a14d2", "fbb88522", "a27d59d3", "99d34c0d", "9956920c", "5a0a8c46", "3682e390", "9be58846", "4f8ca5dd", "e44b5371", "6e4833ae", "34c44273", "a07b9363", "c9fefce4", "16100206", "6028fa79", "fce70b95", "07da51b4", "67a3c5b5", "ab3c5b4f"]],
      ["Sweets for luck", ["501f8e34", "7a5eb3ea", "11e192f7", "ccd1653a", "90fcab56", "a88aa153", "01cf1882", "1c1ec9d4", "f0637301", "78146773", "63f068bd", "09998fac", "1306b31a", "d5a9970d", "8d59ce1d", "6ed6915a", "d46bade4"]],
      ["Master stock & sauces", ["dea2f517", "f674ad25", "84b0a4b6", "d9a1a39d"]],
    ],
    menu: { name: "Lunar New Year reunion banquet", pax: 100, date: "2027-02-05", lines: [
      ["Prosperity salad", "13d204c8"], ["Dim sum", "681fde53"], ["Dim sum", "e6f4269d"], ["Soup", "9b0c7ab4"],
      ["Whole fish", "46d2f43a"], ["Roast", "d50f7322"], ["Reunion", "dd44ecdb"], ["Rice", "5e5f573f"],
      ["Greens", "1007bdfb"], ["Sweet", "501f8e34"],
    ] },
    plan: [
      ["3–4 weeks before", "Close the menu and the guest count by round tables of 10. Book whole fish, ducks, pork belly and crabs; order dried scallop, shiitake and glutinous rice flour."],
      ["1 Feb", "Make the master stock, XO sauce and chilli oil. They keep and get better."],
      ["2 Feb", "Fold jiaozi and wontons, freeze them on trays, then bag. Roll the tang yuan and freeze."],
      ["3 Feb", "Scald and glaze the ducks, air-dry them uncovered in the fridge for 24 h. Marinate the char siu."],
      ["4 Feb", "Steam the turnip cake and the lo mai gai and chill. Score the pork belly skin and dry it overnight."],
      ["5 Feb, 10:00", "Check deliveries: chilled ≤ 5 °C, live crab and fish lively, ice under the fish. Roast the crisp pork belly."],
      ["5 Feb, 15:00", "Roast the ducks. Set the steamers and the ginger-spring-onion garnish. Count the lazy Susans and the plates per table."],
      ["5 Feb, 17:30", "Brigade briefing: dishes go out per table, the fish goes whole with its head to the guest of honour, noodles are never cut. Go through the allergen matrix: peanut, sesame, soy, wheat, shellfish, fish."],
      ["5 Feb, 19:00", "Toss the prosperity salad at the tables, then dim sum. Steam the fish to order: 8–10 min for 600–800 g."],
      ["6 Feb – 20 Feb", "New Year lunches through the 15 days. Tang yuan for the Lantern Festival on 20 February."],
    ],
    lesson: {
      title: "Cooking for Lunar New Year",
      text: [
        "Lunar New Year is the biggest family holiday in China, for Chinese communities around the world, in Vietnam (Tết) and in Korea (Seollal). In 2027 it falls on 6 February, the Year of the Goat, and the celebrations last 15 days until the Lantern Festival on 20 February.",
        "Many dishes are chosen for their meaning. Fish (yú) sounds like 'surplus', so it goes to the table whole, with head and tail, for a good start and end of the year. Dumplings are folded like silver ingots for wealth. Long noodles mean a long life and are never cut. Round tang yuan stand for the family together.",
        "A Chinese banquet is served family-style on round tables of 8–10 with a lazy Susan. Plan the food per table, not per guest, and send each dish to a table at the same time.",
        "Crisp skin needs dry skin. Scald and glaze the duck, then air-dry it uncovered in the fridge for 12–24 hours before roasting. Do the same with scored pork belly.",
        "Steam a whole fish over fiercely boiling water and do not open the lid: about 8–10 minutes for 600–800 g. Pour off the steaming liquid, top with ginger and spring onion, then sizzling oil and seasoned soy.",
        "Watch the hidden allergens: oyster sauce and XO sauce contain shellfish, soy sauce contains wheat, and many sweets contain peanut and sesame. For gluten-free guests use tamari.",
      ],
      quiz: [
        ["Why is the fish served whole, with head and tail?", ["It is cheaper", "It is easier to portion", "It means abundance and a good start and end of the year", "It cooks faster"], 2],
        ["What do long noodles stand for?", ["Long life, so they are never cut", "Wealth", "A good harvest", "Nothing, they are only a side"], 0],
        ["How is a Chinese banquet usually served?", ["Plated for each guest", "Family-style on round tables of 8–10", "As a buffet only", "As canapés"], 1],
        ["Which sauces hide shellfish?", ["Black vinegar and chilli oil", "Sesame oil", "Light soy sauce", "Oyster sauce and XO sauce"], 3],
        ["How do you get crisp skin on a roast duck?", ["Cover it with foil", "Scald, glaze and air-dry it uncovered in the fridge for 12–24 h", "Boil it before roasting", "Brush it with water"], 1],
      ],
    },
  },
  {
    id: "valentines-2027", name: "Valentine's Day", eyebrow: "Valentine's Day · until 14 February",
    from: "2027-01-10", to: "2027-02-14",
    count: [["days to 14.02", "2027-02-14"]],
    title: "Dinner for two: a Valentine's set menu",
    blurb: "Oysters and caviar, lobster and scallops, dishes carved for two, chocolate fondants and soufflés, truffles and champagne drinks. With a set menu, a prep timeline for a full night of tables for two and a short test.",
    look: "love",
    secs: [
      ["Oysters, caviar & canapés", ["2a4c0e96", "0cfd3752", "33a30530", "2ca5dd42", "a66e129e", "564c7967", "401718e8", "ed050519", "c2df6cd4", "e9cd1b96", "830289fa", "64a97178", "1522fbf5", "0d45cfd5", "a6f447b8", "23c35c62", "3497fbb5", "5335d496"]],
      ["Starters", ["535585e5", "80de3346", "6dbe6065", "0cd4cacf", "6a7fa378", "73092329", "7a3303b8", "4d339609", "6af1675e", "566cf131", "5c40013c", "9e3d63eb", "5aeef238"]],
      ["Risotto & pasta", ["7c087b32", "f359b744", "28bcec97", "44911598", "118371e7", "cd5eacb8", "eb5d0cde", "6e806983", "f2b5c6e0", "563f9094", "2736f78b"]],
      ["Mains to share", ["9908bd65", "ba966d23", "a216bc28", "8dd705d6", "ee218425", "cb139893", "fafc6136", "b4fb0d68", "312571c3", "f3de0d05", "933a8806", "533c8bac", "5084fec0", "79ce05e0", "1fa91914"]],
      ["Lobster & fish", ["9e0bffbd", "cb3bd6fe", "98d250a2", "590ed313", "933a5e17", "3c2caf56", "23476028", "3d9791e4", "a72abb2b", "bbe37568", "15e4dbf5"]],
      ["Vegetarian & vegan mains", ["d6ae5851", "df3a1a1b", "c3e53024", "0c42fa37", "ceee631e", "60bd8dde"]],
      ["Sides", ["f3f8a647", "080c7171"]],
      ["Intermezzo", ["96342c16", "8c2d2c6f", "1ddcaf4d", "1938409b"]],
      ["Chocolate, soufflés & desserts", ["7fb65348", "dcb65bc3", "e0f5b9fa", "6fda8da2", "d22eb2ef", "f146661a", "7a51e1b2", "b914a9c1", "19affde1", "38a52dcf", "b9a0e521", "24d98ef1", "1b695f7f", "74ac054a", "7ba72e87", "9b50fc48", "95a01de4", "f8b246bb", "d4a4ccab", "a3b18a9f", "0716fb05", "58e69a02", "0684fd8d", "ba80bd48", "10eb5ab2"]],
      ["Truffles & petits fours", ["1a0d385f", "55aebf71", "a9d3fa19", "e9d6738e", "5d0ef5d2", "f6f66e47", "9159c7ac", "28b51143", "ff96c2b4", "538c3521", "4462e5d7", "df8e62c9", "9fd419a2", "6d7a9110", "7f44839f", "48cb9d04"]],
      ["Champagne & drinks", ["94cd9b41", "448d5fcf", "c355fb6c", "3a68d10a", "3a3820e8", "6c2a0695", "08c3f91c", "de555530", "edec901d", "39569bfa", "485cbdc8", "95e95ad9", "6ba3d2b8", "b77b1ddc"]],
    ],
    menu: { name: "Valentine's set menu", pax: 40, date: "2027-02-14", lines: [
      ["Amuse", "2a4c0e96"], ["Cold starter", "535585e5"], ["Warm starter", "80de3346"], ["Intermezzo", "96342c16"],
      ["Main for two", "9908bd65"], ["Dessert", "7fb65348"], ["Petits fours", "1a0d385f"],
    ] },
    plan: [
      ["3–4 weeks before", "Set the menu and the price, one or two choices per course. Take bookings as tables of two, every 15 minutes, in two seatings. Ask for allergies when booking."],
      ["8 Feb", "Order oysters, lobster, scallops, centre-cut beef fillet, caviar, strawberries and couverture. 14 February 2027 is a Sunday: many suppliers do not deliver, so book Friday and Saturday deliveries."],
      ["11 Feb", "Brown stocks, jus and sauce bases. Make the truffle ganache and let it set overnight."],
      ["12 Feb (Fri)", "Receive meat and dry goods. Roll and coat the truffles, make the petits fours, churn the sorbet."],
      ["13 Feb (Sat)", "Receive live oysters and lobsters: 2–6 °C, under a damp cloth, never in water. Trim, portion and tie the chateaubriand. Pipe the fondant batter into prepared moulds and chill."],
      ["14 Feb, 11:00", "Mise en place: purées, garnishes, beurre blanc base, soufflé bases. Label everything with date and allergens."],
      ["14 Feb, 16:30", "Brigade briefing: the menu, the booking sheet with allergies, firing times for the dishes for two and the desserts baked to order."],
      ["14 Feb, 18:00", "First seating. Fire the chateaubriand 30 min before the main and rest it 8–10 min. Bake fondants and soufflés when the main plates go out."],
      ["14 Feb, 20:30", "Second seating. Reset the tables in 15 minutes."],
      ["15 Feb", "Cool and label what is left, count stock, deep clean, close the HACCP logs."],
    ],
    lesson: {
      title: "Running a Valentine's night",
      text: [
        "Valentine's Day is one of the busiest nights of the year. Almost every table is a table of two, and most guests want to sit down at the same time.",
        "A set menu with one or two choices per course keeps the pass fast and makes buying exact. Price it per person and print it for the table.",
        "Take bookings every 15 minutes and in two seatings, so the tickets do not reach the pass all at once.",
        "A dish for two, like a chateaubriand, is roasted to order, rested for 8–10 minutes and carved at the pass or at the table.",
        "Chocolate fondant can be made ahead: pipe the batter into buttered, cocoa-dusted moulds and keep it chilled. Bake to order at 200 °C for about 10–12 minutes from the fridge, rest 1 minute, then turn out.",
        "A soufflé does not wait for the guest: the guest waits for the soufflé. Butter the moulds with upward strokes, whisk the whites to soft-firm peaks and bake to order.",
      ],
      quiz: [
        ["Why serve a set menu on Valentine's night?", ["The pass stays fast and the buying is exact", "Wine is cheaper", "Guests do not want a choice", "It needs no allergen check"], 0],
        ["How long do you rest a chateaubriand for two?", ["Not at all", "8–10 minutes", "1 hour", "Overnight"], 1],
        ["How can you make chocolate fondants ahead?", ["Bake them in the morning and reheat", "Freeze them baked and microwave", "Pipe the batter into prepared moulds, chill, bake to order", "You cannot"], 2],
        ["Why take bookings every 15 minutes?", ["For better tips", "So the tickets do not hit the pass at once", "To clean between tables", "To sell more drinks"], 1],
        ["14 February 2027 is a Sunday. How do you get the oysters?", ["Sunday morning, if the supplier delivers", "Thursday, kept in fresh water", "On Monday", "On Saturday, kept at 2–6 °C under a damp cloth"], 3],
      ],
    },
  },
  {
    id: "ramadan-2027", name: "Ramadan & Eid al-Fitr", eyebrow: "Ramadan & Eid · until 12 March",
    from: "2027-01-18", to: "2027-03-12",
    count: [["to Ramadan ≈ 8.02", "2027-02-08"], ["to Eid ≈ 10.03", "2027-03-10"]],
    title: "Iftar every evening, sweets for Eid",
    blurb: "Dates and drinks to break the fast, iftar soups, mezze and pastries, slow-roast lamb and rice dishes from the Gulf to Morocco and India, suhoor, Ramadan sweets and Eid cookies. All halal-friendly, with an iftar menu, a daily timeline and a short test.",
    look: "ramadan",
    secs: [
      ["Dates & drinks to break the fast", ["689be17b", "7fdcc41e", "f3683e27", "d2089b4e", "f4ed6b66", "99c64cd5", "3a0d8393", "1a263d51"]],
      ["Iftar soups", ["3c824548", "d457d94e", "775e867a", "ea762db9", "887249ee", "b2be7e72", "d7848315", "88901bb9", "7a0ceb6d", "220a69c4", "7149f546", "f98574e1", "ffdfb1bb", "d4e404a1", "b53fb250", "41c9aa6a", "f406a328", "03f7887f", "7088774d", "e345ed21", "10debaff", "4e442766"]],
      ["Cold mezze & salads", ["ffe953c1", "5aab97d1", "dca3049e", "08976f25", "01b142aa", "43fc74fc", "a781489f", "1d0dfa01", "d17f8eee", "c04109c6", "482067d5", "720ba4ab", "1de9f24e", "831f2326", "afc10dc4", "8b68648c", "8ff9d201", "f820ce4a", "f856a708", "230d31fb", "b006d072", "31956609", "ee7c514b", "ce507188", "154c14ed", "b218186e", "0a399a8d", "bf07bfae"]],
      ["Hot mezze & pastries", ["c5a74d7e", "a4bb6ccb", "6ec7c991", "4abf7420", "023c1e1a", "59d3575d", "f2e65dfe", "f6ef19ad", "46167829", "4fabad4f", "ea9a06c3", "f4a82827", "289dc754", "1e590edc", "409b8829", "a94722b0", "76f6007d", "c2e48d16", "812907d7", "6129bb3e", "74607868", "233a129f", "22ee650a", "86866f6f", "6b119094", "b17d7242", "fbcdcbf0"]],
      ["Lamb, chicken & rice", ["b495ea41", "5801fcc6", "c4cdc110", "9b2d1c9f", "5385fd70", "84e1bccd", "0e7cb82b", "04172135", "13861ecd", "c7a0ea47", "447251a0", "2d272b6f", "9f3a9d9e", "fc885c21", "c307c34e", "037115b9", "aebcf4df", "ab40a52c", "af659540", "f6932fc2", "69316eee", "23ca2ab5", "828c7cae", "658d767b", "6efbb59a", "3a98af6a", "284217f6", "6b70b05d", "005d63c3", "c4d9a1f3", "2675baf0", "3d99625a", "76c1f946", "a34704c1", "3858cdde", "f0a5f9e2", "f5e7260a", "5aa3e762", "52c7e540", "b3de4825", "05139349", "6ae3a2bf", "6461ad35", "cea39f03"]],
      ["Suhoor before dawn", ["3a40f8e2", "ece026fe", "5e4b17fc", "dd0f2b32", "228bf72c", "7cacf692", "9d06de4a", "4c52f5cc", "f544f86a", "ab172644", "553fce97", "4882c868"]],
      ["Ramadan sweets", ["48b858c7", "b831e33b", "24580985", "88ab807f", "4b3eb627", "c051ca13", "ee4f1c8d", "4bf2c7a7", "d4e42e40", "f0920bf6", "874c3c74", "52afe711", "ab33ba63", "c2887681", "fde61888", "e18067f2", "1876b123", "45285b21", "dd8870d1", "fd7f455c", "de9d62aa", "8a6fd5b1", "c1b2099d", "9875271f", "c017db89", "6f1b2952", "fc57ff77"]],
      ["Eid al-Fitr", ["34500507", "ad6a840f", "823b4e73", "fbbfe54f", "52fd1085", "00d1c96f", "0716fb05", "14b64583", "bfbb0970", "1940a528"]],
    ],
    menu: { name: "Iftar buffet", pax: 120, date: "2027-02-08", lines: [
      ["Dates", "689be17b"], ["Drink", "7fdcc41e"], ["Soup", "3c824548"], ["Cold mezze", "ffe953c1"], ["Salad", "dca3049e"],
      ["Hot mezze", "c5a74d7e"], ["Main", "b495ea41"], ["Main", "9b2d1c9f"], ["Sweet", "48b858c7"], ["Sweet", "b831e33b"],
    ] },
    plan: [
      ["3–4 weeks before", "Write a 7- to 10-day menu cycle for the 30 nights. Print the sunset and dawn times for every day. Order dates, lamb, basmati, nuts, ghee and orange blossom water, with halal certificates for the meat."],
      ["1 week before", "Make and freeze the sambousek, kibbeh, briouats and samosas raw on trays. Make the drink syrups (jallab, qamar al-din)."],
      ["Every day, 10:00", "Check deliveries and the halal certificates. Soak chickpeas and rice for the next day."],
      ["Every day, 13:00", "Lamb shoulders in the oven: 4–5 h at 150 °C, covered. Start the soups."],
      ["Sunset − 45 min", "Dates, water and drinks on the tables. Soups and mains on the line at ≥ 63 °C. Fry the pastries in batches."],
      ["Sunset", "Guests break the fast with dates and water, then soup. Hot mezze go out now."],
      ["Sunset + 20 min", "After the sunset prayer: carve the lamb, rice dishes and mains, then the sweets and qatayef."],
      ["After iftar", "Cool and label what is left. Set up the suhoor buffet that is eaten before dawn."],
      ["Last 10 nights", "Expect more guests. Bake maamoul and kleicha for Eid: they keep 2 weeks in a tin."],
      ["Eid al-Fitr (≈ 10 March)", "Eid breakfast and lunch: sheer khurma, maamoul, mrouzia, baklava. Confirm the date with the local community: it follows the moon."],
    ],
    lesson: {
      title: "Cooking for Ramadan and Eid",
      text: [
        "Ramadan is the month of fasting for Muslims: no food or drink from dawn to sunset. In 2027 it is expected to begin around 8 February, and Eid al-Fitr, the feast at its end, around 10 March. The exact days follow the sighting of the moon, so confirm them with the local community.",
        "Iftar is the meal at sunset. It traditionally starts with dates and water or a cool drink, then soup. Mezze and the main dishes follow, often after the sunset prayer. Suhoor is the lighter meal eaten before dawn.",
        "Sunset moves a minute or so every day and every guest eats at the same minute. Print a timetable and plan the fryer, the soup and the pass around it.",
        "A halal menu has no pork and no alcohol, and the meat comes from halal suppliers with certificates. Watch the hidden sources: gelatin, wine in sauces, vanilla extract, stocks made with pork bones, a shared fryer or board.",
        "Long buffets need safe hot holding: soups and mains at 63 °C or hotter, or a time limit with the times written down.",
        "A cook who fasts cannot taste. Season by weight from the tech card, let a colleague who is not fasting taste, and plan breaks.",
      ],
      quiz: [
        ["What is traditionally eaten first at iftar?", ["Dates and water", "Soup", "Dessert", "Coffee"], 0],
        ["Why plan the iftar service to the minute?", ["Gas is cheaper in the evening", "Every guest breaks the fast at sunset, at the same time", "The staff go home early", "It is a hotel rule"], 1],
        ["Which ingredient is fine on a halal menu?", ["Pork gelatin", "A red wine reduction", "Olive oil", "Lard pastry"], 2],
        ["How hot must soups and mains stay on the iftar line?", ["40 °C", "50 °C", "Room temperature", "63 °C or hotter"], 3],
        ["How does a fasting cook season the food?", ["Tastes and spits", "By weight from the tech card, and a colleague who is not fasting tastes", "Leaves the salt out", "By eye"], 1],
      ],
    },
  },
  {
    id: "easter-2027", name: "Easter", eyebrow: "Easter · 28 March and Orthodox 2 May",
    from: "2027-02-26", to: "2027-05-03",
    count: [["days to Easter 28.03", "2027-03-28"], ["to Orthodox Easter 2.05", "2027-05-02"]],
    title: "Easter lunch, twice: 28 March and 2 May",
    blurb: "Easter breads from Italy to Greece and Ukraine, eggs and cold starters, spring lamb, Good Friday fish, Easter soups and sweets. With an Easter lunch menu, a timeline for Holy Week and a short test.",
    look: "spring",
    secs: [
      ["Easter breads", ["34bf8862", "9125b5e5", "c46599bb", "b08f22a6", "d4b09a5e", "ba36f87f", "6684c2ad", "721a0f7e", "523ffa53", "d8dd68d2", "2705d009", "e9552633", "fb575c36", "d1779c53"]],
      ["Eggs & cold starters", ["41395ce4", "267f3e69", "7bdf58f8", "dbf9a4d8", "c810a5ed", "cc36f71f", "5925b367", "77a3bbc9", "e9a1beb3", "a05c2020", "16f9eeab", "ce99ce4b", "0db587e2", "7cd5b179", "cdd4727b", "72f02ac8", "b39178c5", "5c06c5da", "0cbeb92f", "ce748a2c"]],
      ["Easter soups", ["e6473408", "a44be861", "db6dff67", "b40c7d1c", "c0025e83", "1e0f3e49", "328fbc71"]],
      ["Spring lamb", ["368c8953", "5a5b6549", "c9a0ecf6", "124916cb", "8dd705d6", "a1661b60", "cbb83ac2", "a97cb613", "bfcbf1b8", "3919628d", "b21f5c0b", "d3812ed3", "751cbd63", "0a33e609", "ec2f6d9e", "c4fc7412", "a69ac082", "4f056728", "c82cf10f", "7fbeb7e7", "73dd5897", "ea564d8f", "37622420", "7fc4d604", "6e1dbff2", "43b42920", "7d7a55d3", "ab34f169", "04756733"]],
      ["Ham & Good Friday fish", ["161295cf", "88bcded4", "a8f21dd9", "b1ae66d5", "6bd9f1ca", "7d3d38ac", "1314715e", "5bf6386b", "88e6b6e8", "49f41a5a"]],
      ["Spring sides", ["38e3b15e", "429f477a", "f3508de2", "cab4b248", "a1058d66", "a7287db3", "edcd5977", "80166c1d", "682376e4", "bd7ab4b8", "fa8176e1"]],
      ["Easter sweets", ["4959c0d9", "40f238c4", "aa15b52a", "d96c56e9", "2635c023", "08cc8e44", "036fa0bc", "475b3e4a", "274e7dc3", "743f61c3", "f16f06a4", "efac0917", "a4639d55", "427b91a0", "3d3b07c7", "b0b796df", "6791842c", "bb1bb5eb"]],
    ],
    menu: { name: "Easter Sunday lunch", pax: 60, date: "2027-03-28", lines: [
      ["Cold starter", "41395ce4"], ["Cold starter", "c810a5ed"], ["Warm starter", "5925b367"], ["Main", "368c8953"],
      ["Side", "38e3b15e"], ["Bread", "c46599bb"], ["Dessert", "40f238c4"],
    ] },
    plan: [
      ["4 weeks before", "Set the menus for both Easters. Order spring lamb legs and racks now: lamb is short in Easter week, and Orthodox Easter needs it again five weeks later. Offer vegan Lenten dishes for guests who keep the Great Lent."],
      ["1 week before", "Candied peel, mahlepi and mastic in stock. Bake a test loaf of each Easter bread and check the proof times."],
      ["Holy Thursday", "Dye the eggs (Orthodox: red). Make the paskha and press it in the fridge for 12–24 h. Marzipan the simnel cake."],
      ["Good Friday", "Fish on the menu: salt cod and salmon. Mix the enriched doughs and give them a long cold proof overnight. Marinate the lamb."],
      ["Saturday", "Bake colomba, tsoureki and paska. Cool the colomba upside down. Orthodox: magiritsa for after the midnight service."],
      ["Sunday, 09:00", "Lamb legs in: about 160 °C to 58–60 °C in the core for pink, then rest 15–20 min. Kleftiko and shoulders 4 h at 150 °C."],
      ["Sunday, 12:00", "Brigade briefing: menu, allergens (eggs, gluten, nuts in the breads and sweets), carving times. Eggs for eating go back in the fridge within 2 hours."],
      ["Monday", "Cool and label what is left, count stock. Plan the same for Orthodox Easter on 2 May."],
    ],
    lesson: {
      title: "Cooking for Easter",
      text: [
        "Easter is the biggest Christian feast. In 2027 the Western churches celebrate it on 28 March and the Orthodox churches on 2 May, five weeks apart, so a kitchen with guests from both plans lamb, eggs and Easter breads twice.",
        "Before Orthodox Easter many guests keep the Great Lent: no meat, dairy or eggs, and on some days no fish or oil. Offer clearly labelled vegan dishes. Good Friday is a fish day in many countries.",
        "Roast a leg of lamb to 58–60 °C in the core for pink and rest it for 15–20 minutes: the core rises another 3–5 °C while it rests. Shoulders and kleftiko cook slowly for 4 hours or more until tender.",
        "Easter breads are rich doughs with a lot of butter, sugar and eggs. They ferment slowly, so give them time and a cold proof overnight. A colomba is cooled upside down so it does not collapse.",
        "Paskha is set from curd cheese, butter and eggs. The cooked method heats the mixture so it is safe to eat, then it is pressed in a mould in the fridge for 12–24 hours.",
        "Dyed eggs that sit on the tables as decoration are not for eating. Eggs that will be eaten go back into the fridge within 2 hours.",
      ],
      quiz: [
        ["When is Easter in 2027?", ["Both on 28 March", "Western on 28 March, Orthodox on 2 May", "Both on 2 May", "Western on 2 May, Orthodox on 28 March"], 1],
        ["What do you offer guests who keep the Great Lent?", ["Veal", "Cheese boards", "Clearly labelled vegan dishes", "Ham"], 2],
        ["How do you roast a leg of lamb for pink?", ["To 58–60 °C in the core, then rest 15–20 min", "To 45 °C, no rest", "To 80 °C", "To 70 °C, rest 1 min"], 0],
        ["Why use the cooked method for paskha?", ["It is faster", "It is whiter", "It is cheaper", "The heat makes the egg and curd mixture safe"], 3],
        ["What happens to the eggs that will be eaten?", ["They stay on the table all day", "They are frozen", "They go back into the fridge within 2 hours", "They keep 3 days at room temperature"], 2],
      ],
    },
  },
];

type Swap = [string, string];
const swap = (t: string, sw: Swap[]) => sw.reduce((x, [a, b]) => x.split(a).join(b), t);
/** A pack for another year: text swaps first (they may name ISO dates), then fields that replace whole values. */
function again(b: Season, sw: Swap[], patch: Partial<Season> = {}, years = 0): Season {
  let t = swap(JSON.stringify(b), sw);
  if (years) t = t.replace(/"(20\d\d)-(\d\d-\d\d)"/g, (_, y, md) => `"${+y + years}-${md}"`);
  return { ...JSON.parse(t), ...patch };
}
const [XMAS, NY, LUNAR, LOVE, RAMADAN, EASTER] = BASE;

// Thanksgiving (USA): the fourth Thursday of November. 2027: 25 Nov, 2028: 23 Nov, 2029: 22 Nov.
const THANKS: Season = {
  id: "thanksgiving-2027", name: "Thanksgiving", eyebrow: "Thanksgiving · Thursday 25 November",
  from: "2027-10-25", to: "2027-11-26",
  count: [["days to Thanksgiving 25.11", "2027-11-25"]],
  title: "Thanksgiving dinner for a full house",
  blurb: "Roast and smoked turkey, cornbread stuffing, gravy and cranberry sauce, the classic casseroles and sides, dinner rolls, pumpkin and pecan pies and warm cider. With a dinner menu, a turkey timeline and a short test.",
  look: "harvest",
  secs: [
    ["Soups & starters", ["82ea3e14", "7a9a7716", "a78fbe30", "f09a52e4", "4f0eaa60", "e4811baf", "689c94e8", "8ad9e54e", "02941fad", "41395ce4", "c3aace43", "5713c604", "e3d3d047", "0017ccc5", "be15c8c7", "60b4166f", "fa088791", "6be4be79", "d58aa4e9", "afb59f2f"]],
    ["Turkey", ["e70966d9", "2e100356", "1f9823ad", "b7e2e45b", "f1c1fa24", "0e3598c7", "9f05dce2", "bf06c38a", "d9a248cd", "7eec5fce"]],
    ["Ham, beef & pork", ["161295cf", "59d4eb61", "2178dd6c", "87712750", "ec8ee42a", "168018e6", "ef83ede8", "cdca29b0", "6fa16fff", "b02bd400", "f3de0d05", "ca2884fa", "0ffd644c"]],
    ["Vegetarian & vegan mains", ["5db14853", "b8755f9e", "c8a1a5c8", "c3e53024", "8a999977", "d6ae5851", "2f8cddda", "ceee631e", "7584b0b5", "4be9bade"]],
    ["Stuffing, gravy & cranberry", ["ee22ea98", "8360001e", "3e1c7eca", "b16bcbc1", "a7dac97a", "f4aaba0f"]],
    ["Casseroles & sides", ["f876e86b", "a2001323", "6e8586b6", "c5f00c92", "b969ecc2", "17897eef", "b175317c", "0d344a9b", "510c31c4", "cfd993e9", "91dfa813", "53797237", "5e2553e3", "8b1ce391", "1df2426b", "cb4716b6", "06f96b02", "4489b897", "452c7825", "75f0ecd0", "bd6ac331", "b5b31ce2", "0dfa3646", "80166c1d"]],
    ["Rolls & cornbread", ["56c1e766", "5d645d98", "4c76e277", "72389ce0", "22669c27", "be2886a7", "42c3911b"]],
    ["Pies & desserts", ["db31247b", "ec719f36", "9607c266", "fc83d3fb", "a6efa078", "173bb224", "78492c15", "c9fd2195", "ddfa44a7", "2b1f7aec", "25779fed", "0ef7f1f1", "a97958ea", "9b78b728", "6830f224", "d3b9fa00", "54f16277", "6854a4a8", "d586aad7", "0a0fbd39", "7df930c5"]],
    ["Cider & drinks", ["344b82ce", "c1170f57", "9f09ef68", "38a919ba", "ca5e8df6", "46b0b22f", "b07ad6c8"]],
  ],
  links: [["American Diner & Southern", "Diner plates, Southern sides and pies", "#c-american-diner-southern"], ["BBQ & Smokehouse", "Smoked turkey, ham and sides", "#c-bbq-smokehouse"]],
  menu: { name: "Thanksgiving dinner", pax: 60, date: "2027-11-25", lines: [
    ["Soup", "82ea3e14"], ["Salad", "8ad9e54e"], ["Main", "e70966d9"], ["Gravy", "b16bcbc1"], ["Sauce", "a7dac97a"], ["Stuffing", "ee22ea98"],
    ["Side", "f876e86b"], ["Side", "a2001323"], ["Side", "6e8586b6"], ["Bread", "56c1e766"], ["Pie", "db31247b"], ["Pie", "ec719f36"],
  ] },
  plan: [
    ["3 weeks before", "Close the menu and the guest count. Order the turkeys now: count 500–600 g of whole bird per guest, or 180–200 g of cooked meat. Fresh birds sell out in Thanksgiving week."],
    ["Saturday", "Frozen turkeys go into the walk-in on trays: they need about 24 h per 2 kg to thaw at 0–4 °C, so a 9 kg bird needs 4–5 days."],
    ["Monday", "Bake the cornbread for the stuffing and let it dry. Make the cranberry sauce: it keeps a week chilled. Roast the turkey wings and necks for the gravy stock."],
    ["Tuesday", "Pie dough and blind-baked shells. Make the gravy base. Brine the turkeys (or dry-brine with salt) for 24–48 h."],
    ["Wednesday", "Bake the pumpkin and pecan pies. Mix the stuffing and the casseroles in trays, cover and chill. Peel the potatoes, keep them in water. Label everything with date and allergens."],
    ["Thursday, 08:00", "Turkeys out of the brine, dry the skin. Count back from service: about 12–15 min per kg at 160–165 °C for a whole bird, plus 45 min rest."],
    ["Thursday, 10:00", "Turkeys in the oven. Probe the thickest part of the thigh and the breast: 74 °C, or the time-temperature table of your HACCP plan."],
    ["Thursday, 14:00", "Turkeys rest under foil. Stuffing and casseroles in the oven: stuffing to 74 °C in the core. Finish the gravy with the roasting juices. Rolls in the oven."],
    ["Thursday, 15:00", "Carve and serve. Hot food at 63 °C or hotter on the line. Pies and whipped cream at the end."],
    ["Friday", "Cool the leftover turkey within 90 minutes, slice it off the bone and label it. Turkey stock from the carcasses. Close the HACCP logs."],
  ],
  lesson: {
    title: "Cooking a Thanksgiving dinner",
    text: [
      "Thanksgiving is the big family dinner of the United States, on the fourth Thursday of November. In 2027 it falls on 25 November. Canada celebrates its own Thanksgiving earlier, on the second Monday of October.",
      "The centre is a whole roast turkey with stuffing (dressing), gravy and cranberry sauce, then mashed potatoes, green bean casserole, sweet potatoes and rolls, and pumpkin and pecan pies to finish.",
      "A frozen turkey thaws in the fridge, never on the bench: about 24 hours for every 2 kg at 0–4 °C. Start early: a 9 kg bird needs 4–5 days.",
      "Turkey is safe at 74 °C in the thickest part of the thigh and the breast. Probe it, do not judge by colour or by the pop-up timer.",
      "Stuffing inside the bird must also reach 74 °C, which overcooks the breast. Professional kitchens bake the stuffing in trays and roast the turkey empty, or bone it into a crown and a leg ballotine.",
      "Rest the turkey 30–45 minutes under foil before carving: the juices settle and the core temperature keeps rising a few degrees.",
    ],
    quiz: [
      ["When is Thanksgiving in the United States?", ["The last Monday of November", "The fourth Thursday of November", "Always on 25 November", "The second Monday of October"], 1],
      ["How long does a 9 kg frozen turkey need to thaw in the walk-in?", ["4–5 days", "One night", "2 hours in warm water", "It is roasted frozen"], 0],
      ["What core temperature makes turkey safe?", ["58 °C", "65 °C", "74 °C in the thigh and the breast", "90 °C"], 2],
      ["Why do many kitchens bake the stuffing in trays?", ["It is cheaper", "Stuffing in the bird must reach 74 °C, which overcooks the breast", "Guests prefer it", "It needs no seasoning"], 1],
      ["How long does the turkey rest before carving?", ["None", "2 minutes", "30–45 minutes under foil", "3 hours in the fridge"], 2],
    ],
  },
};

// Christmas from 2027 is a full pack: the 2026 collection plus a dinner menu, a timeline and a test.
const XMAS_FULL: Season = {
  ...XMAS,
  blurb: "Roasts, festive canapés, sides and sauces, Christmas baking and mulled drinks from kitchens across Europe and America. With a Christmas dinner menu, a prep timeline and a short test.",
  menu: { name: "Christmas Day lunch", pax: 60, date: "2026-12-25", lines: [
    ["Canapés", "ce48d753"], ["Canapés", "a6f447b8"], ["Soup", "735f8294"], ["Main", "b7e2e45b"], ["Gravy", "b16bcbc1"], ["Sauce", "f4aaba0f"],
    ["Side", "d07d3d45"], ["Side", "5e2553e3"], ["Side", "b5bdec88"], ["Vegetarian", "c8a1a5c8"], ["Dessert", "44d2c8ef"], ["Dessert", "13d7e08c"],
  ] },
  plan: [
    ["6–8 weeks before", "Make the Christmas puddings and the fruit cake: they mature for weeks. Feed the cake with brandy once a week."],
    ["3 weeks before", "Close the menu and the guest count. Order turkeys, geese, beef and game, smoked salmon and oysters: suppliers are full in Christmas week."],
    ["2 weeks before", "Bake and freeze mince pies, stollen, lebkuchen and cookies. Make the cranberry sauce and the brandy butter (they keep chilled)."],
    ["20 Dec", "Frozen turkeys into the walk-in: about 24 h per 2 kg to thaw at 0–4 °C."],
    ["22 Dec", "Roast bones and make the gravy base and the jus. Bake the Yule log sponge. Bone and tie the turkey ballotines."],
    ["23 Dec", "Mix the stuffing, wrap the pigs in blankets, prepare the sprouts, roots and red cabbage. Label everything with date and allergens."],
    ["24 Dec", "Blanch the potatoes for roasting. Assemble the Yule log and the trifles. Christmas Eve dinners: carp, julbord, fish dishes."],
    ["25 Dec, 08:00", "Turkeys in the oven, probe to 74 °C. Steam the puddings 2 h. Check deliveries and fridge temperatures."],
    ["25 Dec, 11:30", "Turkeys rest. Potatoes and stuffing in the oven, finish the gravy. Brigade briefing: menu, timings, the allergen matrix."],
    ["25 Dec, 13:00", "Canapés and drinks, then soup, the main, the pudding with brandy butter. Cool the leftovers within 90 minutes."],
  ],
  lesson: {
    title: "Running a Christmas lunch",
    text: [
      "Christmas lunch is a banquet that most guests know by heart, so the classics must be perfect: roast turkey or goose, stuffing, gravy, sprouts, roast potatoes, a pudding or a Yule log.",
      "Some things are made weeks ahead. Christmas pudding and fruit cake mature for 6–8 weeks; mince pies, stollen and biscuits freeze well.",
      "A frozen turkey thaws in the fridge: about 24 hours for every 2 kg at 0–4 °C. Roast it to 74 °C in the thickest part of the thigh and the breast, then rest it 30–45 minutes.",
      "A boned turkey ballotine cooks evenly and carves into equal portions. It is the professional answer to a dry breast and an underdone leg.",
      "Christmas Day has more allergens than most days: nuts in stuffing and desserts, gluten in stuffing, bread sauce and pastry, alcohol in puddings and sauces. Keep the allergen matrix on the pass.",
      "Plan the oven space hour by hour. Turkeys roast in the morning; potatoes, stuffing and pigs in blankets go in while the birds rest.",
    ],
    quiz: [
      ["When do you make the Christmas puddings?", ["On Christmas Eve", "6–8 weeks before", "In the morning of the 25th", "In January"], 1],
      ["How long does a 10 kg frozen turkey need in the walk-in?", ["About 5 days", "One night", "2 hours", "It is roasted frozen"], 0],
      ["What core temperature makes turkey safe?", ["60 °C", "74 °C in the thigh and the breast", "65 °C in the wing", "100 °C"], 1],
      ["Why roast a boned turkey ballotine?", ["It cooks evenly and carves into equal portions", "It needs no seasoning", "It is a vegetarian dish", "It can be served raw"], 0],
      ["What goes in the oven while the turkeys rest?", ["The puddings", "The cranberry sauce", "Roast potatoes, stuffing and pigs in blankets", "Nothing"], 2],
    ],
  },
};
// Valentine's: the weekday of 14 February changes every year.
const loveWeek: Swap[] = [
  ["14 February 2027 is a Sunday: many suppliers do not deliver, so book Friday and Saturday deliveries.", "Check which days your suppliers deliver that week and book the deliveries for the 12th and the 13th."],
  [" (Fri)", ""], [" (Sat)", ""],
  ["14 February 2027 is a Sunday. How do you get the oysters?", "Your supplier does not deliver on 14 February. How do you get the oysters?"],
  ["Sunday morning, if the supplier delivers", "On the morning of the 14th"], ["On Saturday, kept at", "On the 13th, kept at"],
];

const LATER: Season[] = [
  // Christmas, New Year's Eve and Valentine's keep their dates: only the year moves.
  ...[1, 2].flatMap((n) => [
    again(XMAS_FULL, [["christmas-2026", "christmas-" + (2026 + n)], ["Christmas 2026", "Christmas " + (2026 + n)]], {}, n),
    again(NY, [["new-year-2027", "new-year-" + (2027 + n)]], {}, n),
    again(LOVE, [["valentines-2027", "valentines-" + (2027 + n)], ...loveWeek], {}, n),
  ]),
  // Lunar New Year: 26 Jan 2028 (Monkey), 13 Feb 2029 (Rooster). Lantern Festival on day 15.
  again(LUNAR, [["lunar-new-year-2027", "lunar-new-year-2028"], ["Year of the Goat", "Year of the Monkey"], ["In 2027", "In 2028"],
    ["6 February", "26 January"], ["20 February", "9 February"], ["6.02", "26.01"],
    ['"6 Feb – 20 Feb"', '"26 Jan – 9 Feb"'], ['"1 Feb"', '"21 Jan"'], ['"2 Feb"', '"22 Jan"'], ['"3 Feb"', '"23 Jan"'], ['"4 Feb"', '"24 Jan"'], ['"5 Feb, ', '"25 Jan, '],
    ["2027-02-06", "2028-01-26"], ["2027-02-20", "2028-02-09"], ["2027-02-05", "2028-01-25"], ["2027-01-07", "2027-12-27"]]),
  again(LUNAR, [["lunar-new-year-2027", "lunar-new-year-2029"], ["Year of the Goat", "Year of the Rooster"], ["In 2027", "In 2029"],
    ["6 February", "13 February"], ["20 February", "27 February"], ["6.02", "13.02"],
    ['"6 Feb – 20 Feb"', '"13 Feb – 27 Feb"'], ['"1 Feb"', '"8 Feb"'], ['"2 Feb"', '"9 Feb"'], ['"3 Feb"', '"10 Feb"'], ['"4 Feb"', '"11 Feb"'], ['"5 Feb, ', '"12 Feb, '],
    ["2027-02-06", "2029-02-13"], ["2027-02-20", "2029-02-27"], ["2027-02-05", "2029-02-12"], ["2027-01-07", "2029-01-14"]]),
  // Ramadan and Eid al-Fitr move about 11 days earlier every year; the exact days follow the moon.
  again(RAMADAN, [["ramadan-2027", "ramadan-2028"], ["In 2027", "In 2028"], ["8 February", "28 January"], ["10 March", "26 February"], ["12 March", "28 February"],
    ["≈ 8.02", "≈ 28.01"], ["≈ 10.03", "≈ 26.02"], ["2027-02-08", "2028-01-28"], ["2027-03-10", "2028-02-26"], ["2027-03-12", "2028-02-28"], ["2027-01-18", "2028-01-07"]]),
  again(RAMADAN, [["ramadan-2027", "ramadan-2029"], ["In 2027", "In 2029"], ["8 February", "16 January"], ["10 March", "14 February"], ["12 March", "16 February"],
    ["≈ 8.02", "≈ 16.01"], ["≈ 10.03", "≈ 14.02"], ["2027-02-08", "2029-01-16"], ["2027-03-10", "2029-02-14"], ["2027-03-12", "2029-02-16"], ["2027-01-18", "2028-12-27"]]),
  // Easter: 2028 both churches on 16 April; 2029 Western 1 April, Orthodox 8 April.
  again(EASTER, [["easter-2027", "easter-2028"],
    ["Easter · 28 March and Orthodox 2 May", "Easter · 16 April, East and West"], ["Easter lunch, twice: 28 March and 2 May", "Easter lunch: 16 April, East and West together"],
    ["In 2027 the Western churches celebrate it on 28 March and the Orthodox churches on 2 May, five weeks apart, so a kitchen with guests from both plans lamb, eggs and Easter breads twice.", "In 2028 the Western and the Orthodox churches both celebrate it on 16 April, so all your Easter guests come on the same weekend."],
    ["lamb is short in Easter week, and Orthodox Easter needs it again five weeks later.", "lamb is short in Easter week, and this year both Easters fall on the same day."],
    [" Plan the same for Orthodox Easter on 2 May.", ""],
    ["When is Easter in 2027?", "When is Easter in 2028?"], ["Both on 28 March", "Western on 16 April, Orthodox on 23 April"], ["Western on 28 March, Orthodox on 2 May", "Both on 16 April"],
    ["Western on 2 May, Orthodox on 28 March", "Western on 2 April, Orthodox on 16 April"],
    ["2027-03-28", "2028-04-16"], ["2027-02-26", "2028-03-17"], ["2027-05-03", "2028-04-17"]],
    { count: [["days to Easter 16.04", "2028-04-16"]] }),
  again(EASTER, [["easter-2027", "easter-2029"], ["five weeks", "one week"], ["In 2027", "In 2029"], ["Easter in 2027", "Easter in 2029"],
    ["28 March", "1 April"], ["2 May", "8 April"], ["28.03", "1.04"], ["2.05", "8.04"],
    ["2027-03-28", "2029-04-01"], ["2027-05-02", "2029-04-08"], ["2027-02-26", "2029-03-01"], ["2027-05-03", "2029-04-09"]]),
  // Mardi Gras: 47 days before Western Easter. 2028: 29 Feb, 2029: 13 Feb.
  MARDI,
  again(MARDI, [["mardi-gras-2027", "mardi-gras-2028"], ["In 2027", "In 2028"], ["9 February", "29 February"], ["9.02", "29.02"],
    ["2027-02-09", "2028-02-29"], ["2027-01-12", "2028-02-01"], ["2027-02-10", "2028-03-01"]]),
  again(MARDI, [["mardi-gras-2027", "mardi-gras-2029"], ["In 2027", "In 2029"], ["9 February", "13 February"], ["9.02", "13.02"],
    ["2027-02-09", "2029-02-13"], ["2027-01-12", "2029-01-16"], ["2027-02-10", "2029-02-14"]]),
  // St Patrick's Day keeps its date.
  PADDY,
  ...[1, 2].map((n) => again(PADDY, [["st-patricks-2027", "st-patricks-" + (2027 + n)]], {}, n)),
  // Holi follows the full moon of Phalguna. 2028: Saturday 11 March, 2029: Thursday 1 March.
  HOLI,
  again(HOLI, [["holi-2027", "holi-2028"], ["in 2027", "in 2028"], ["Monday 22 March", "Saturday 11 March"], ["22 March", "11 March"], ["22.03", "11.03"],
    ["2027-03-22", "2028-03-11"], ["2027-02-20", "2028-02-09"], ["2027-03-23", "2028-03-12"]]),
  again(HOLI, [["holi-2027", "holi-2029"], ["in 2027", "in 2029"], ["Monday 22 March", "Thursday 1 March"], ["22 March", "1 March"], ["22.03", "1.03"],
    ["2027-03-22", "2029-03-01"], ["2027-02-20", "2029-01-29"], ["2027-03-23", "2029-03-02"]]),
  // Passover: first Seder on the evening of 10 April 2028 and 30 March 2029.
  PESACH,
  again(PESACH, [["passover-2027", "passover-2028"], ["in 2027", "in 2028"], ["21 April", "10 April"], ["21.04", "10.04"],
    ["2027-04-21", "2028-04-10"], ["2027-03-25", "2028-03-14"], ["2027-04-29", "2028-04-18"]]),
  again(PESACH, [["passover-2027", "passover-2029"], ["in 2027", "in 2029"], ["21 April", "30 March"], ["21.04", "30.03"],
    ["2027-04-21", "2029-03-30"], ["2027-03-25", "2029-03-03"], ["2027-04-29", "2029-04-07"]]),
  // Mother's Day: second Sunday of May. 2028: 14 May, 2029: 13 May.
  MOTHER,
  again(MOTHER, [["mothers-day-2027", "mothers-day-2028"], ["in 2027 that is 9 May", "in 2028 that is 14 May"], ["Sunday 9 May", "Sunday 14 May"], ["9.05", "14.05"],
    ["2027-05-09", "2028-05-14"], ["2027-04-12", "2028-04-17"], ["2027-05-10", "2028-05-15"]]),
  again(MOTHER, [["mothers-day-2027", "mothers-day-2029"], ["in 2027 that is 9 May", "in 2029 that is 13 May"], ["Sunday 9 May", "Sunday 13 May"], ["9.05", "13.05"],
    ["2027-05-09", "2029-05-13"], ["2027-04-12", "2029-04-16"], ["2027-05-10", "2029-05-14"]]),
  // Eid al-Adha moves about 11 days earlier each year: about 5 May 2028, 24 April 2029.
  ADHA,
  again(ADHA, [["eid-al-adha-2027", "eid-al-adha-2028"], ["in 2027 it is expected around 16 May", "in 2028 it is expected around 5 May"], ["about 16 May", "about 5 May"], ["≈ 16.05", "≈ 5.05"],
    ["2027-05-16", "2028-05-05"], ["2027-04-19", "2028-04-08"], ["2027-05-19", "2028-05-08"]]),
  again(ADHA, [["eid-al-adha-2027", "eid-al-adha-2029"], ["in 2027 it is expected around 16 May", "in 2029 it is expected around 24 April"], ["about 16 May", "about 24 April"], ["≈ 16.05", "≈ 24.04"],
    ["2027-05-16", "2029-04-24"], ["2027-04-19", "2029-03-28"], ["2027-05-19", "2029-04-27"]]),
  // Summer grill and the 4th of July keep their dates.
  GRILL,
  ...[1, 2].map((n) => again(GRILL, [["summer-grill-2027", "summer-grill-" + (2027 + n)]], {}, n)),
  // Mid-Autumn: 15th day of the 8th lunar month. 2028: Tuesday 3 October, 2029: Saturday 22 September.
  MOON,
  again(MOON, [["mid-autumn-2027", "mid-autumn-2028"], ["In 2027 it is on 15 September", "In 2028 it is on 3 October"], ["Wednesday 15 September", "Tuesday 3 October"], ["15.09", "3.10"],
    ["2027-09-15", "2028-10-03"], ["2027-08-18", "2028-09-05"], ["2027-09-16", "2028-10-04"]]),
  again(MOON, [["mid-autumn-2027", "mid-autumn-2029"], ["In 2027 it is on 15 September", "In 2029 it is on 22 September"], ["Wednesday 15 September", "Saturday 22 September"], ["15.09", "22.09"],
    ["2027-09-15", "2029-09-22"], ["2027-08-18", "2029-08-25"], ["2027-09-16", "2029-09-23"]]),
  // Oktoberfest: opens on a Saturday, ends on the first Sunday of October or 3 October. 2028: 16.09–3.10, 2029: 22.09–7.10.
  OKTO,
  again(OKTO, [["oktoberfest-2027", "oktoberfest-2028"], ["In 2027 it runs from 18 September to 3 October", "In 2028 it runs from 16 September to 3 October"], ["18 September", "16 September"], ["18.09", "16.09"],
    ["2027-09-18", "2028-09-16"], ["2027-08-25", "2028-08-23"], ["2027-10-03", "2028-10-03"]]),
  again(OKTO, [["oktoberfest-2027", "oktoberfest-2029"], ["In 2027 it runs from 18 September to 3 October", "In 2029 it runs from 22 September to 7 October"], ["18 September – 3 October", "22 September – 7 October"], ["18.09", "22.09"], ["3.10", "7.10"],
    ["2027-09-18", "2029-09-22"], ["2027-08-25", "2029-08-29"], ["2027-10-03", "2029-10-07"]]),
  // Diwali follows the new moon of Kartika. 2028: Tuesday 17 October, 2029: Monday 5 November.
  DIWALI,
  again(DIWALI, [["diwali-2027", "diwali-2028"], ["in 2027 the main day is 29 October", "in 2028 the main day is 17 October"], ["Friday 29 October", "Tuesday 17 October"], ["29.10", "17.10"],
    ["2027-10-29", "2028-10-17"], ["2027-10-04", "2028-09-22"], ["2027-10-31", "2028-10-19"]]),
  again(DIWALI, [["diwali-2027", "diwali-2029"], ["in 2027 the main day is 29 October", "in 2029 the main day is 5 November"], ["Friday 29 October", "Monday 5 November"], ["29.10", "5.11"],
    ["2027-10-29", "2029-11-05"], ["2027-10-04", "2029-10-11"], ["2027-10-31", "2029-11-07"]]),
  // Halloween and Día de Muertos keep their dates.
  SPOOKY,
  ...[1, 2].map((n) => again(SPOOKY, [["halloween-2027", "halloween-" + (2027 + n)]], {}, n)),
  // Hanukkah: 25 Kislev. First candle on the evening of 12 December 2028 and 1 December 2029.
  HANUKKAH,
  again(HANUKKAH, [["hanukkah-2027", "hanukkah-2028"], ["in 2027 the first candle is lit on the evening of 24 December", "in 2028 the first candle is lit on the evening of 12 December"], ["evening of 24 December", "evening of 12 December"], ["24.12", "12.12"],
    ["2027-12-24", "2028-12-12"], ["2027-11-26", "2028-11-14"], ["2028-01-01", "2028-12-20"]]),
  again(HANUKKAH, [["hanukkah-2027", "hanukkah-2029"], ["in 2027 the first candle is lit on the evening of 24 December", "in 2029 the first candle is lit on the evening of 1 December"], ["evening of 24 December", "evening of 1 December"], ["24.12", "1.12"],
    ["2027-12-24", "2029-12-01"], ["2027-11-26", "2029-11-03"], ["2028-01-01", "2029-12-09"]]),
  // Thanksgiving moves with the fourth Thursday: 23 Nov 2028, 22 Nov 2029.
  THANKS,
  again(THANKS, [["thanksgiving-2027", "thanksgiving-2028"], ["In 2027 it falls on 25 November", "In 2028 it falls on 23 November"],
    ["Thursday 25 November", "Thursday 23 November"], ["25.11", "23.11"],
    ["2027-11-25", "2028-11-23"], ["2027-11-26", "2028-11-24"], ["2027-10-25", "2028-10-23"]]),
  again(THANKS, [["thanksgiving-2027", "thanksgiving-2029"], ["In 2027 it falls on 25 November", "In 2029 it falls on 22 November"],
    ["Thursday 25 November", "Thursday 22 November"], ["25.11", "22.11"],
    ["2027-11-25", "2029-11-22"], ["2027-11-26", "2029-11-23"], ["2027-10-25", "2029-10-22"]]),
];

export const SEASONS: Season[] = [...BASE, ...LATER];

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
/** Whole days left until the holiday's midnight: the same number the split-flap countdown shows (16 calendar days at 5 pm = 15 days 7 hours). */
export const daysLeft = (date: string) => Math.max(0, Math.floor((new Date(date + "T00:00:00").getTime() - Date.now()) / 864e5));
/** "today", "1 day to 1.04" (the eve) or "15 days to 24.12", matching the countdown. */
export function whenLabel(date: string, label: string) { const n = daysTo(date); return n === 0 ? "today" : n === 1 ? "1 " + label.replace(/^days\b/, "day") : daysLeft(date) + " " + label; }

/** Season test results, kept with the other season settings. */
export function seasonQuiz(id: string): number | null { const q = (read<any>(KEYS.season, {}).quiz || {})[id]; return typeof q === "number" ? q : null; }
export function saveSeasonQuiz(id: string, pct: number) { const p = read<any>(KEYS.season, {}); p.quiz = { ...(p.quiz || {}), [id]: Math.max(pct, p.quiz?.[id] || 0) }; write(KEYS.season, p); }
