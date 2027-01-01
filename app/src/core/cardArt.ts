// Which ink drawing (img/dish) stands for a collection, a holiday or a lesson. Dishes have their own rules in dishArt.ts.
// Every name here is a file; the test in tests/unit/cardArt.test.ts checks that and that no collection or lesson is left out.

/** Collections by their name in the data. */
const FOLDER: Record<string, string> = {
  "Adriatic & Balkan": "cevapi", African: "potjie", "Afternoon Tea": "teastand", Alpine: "fondue", "American Diner & Southern": "k-diner", "Après-Ski": "k-apresski", "BBQ & Smokehouse": "smoker", "Bakery & Bread": "bread", "Bar & Lounge": "k-bar",
  "Batch Cocktails & Event Punches": "punch", "Bowl Food & Flying Dishes": "k-bowlfood", Breakfast: "k-breakfast", "Breakfast Preserves": "k-preserves", "British & Irish Pub": "k-pub", "Brunch & Eggs": "benedict", Buffet: "k-buffet", Burgers: "burger",
  "Butchery & Yield Tests": "k-butcher", Canapés: "canape", Caribbean: "k-caribbean", "Celebration & Wedding Cakes": "tiered", "Cheese Course & Trolley": "cheese", "Classic Cocktails & Bar Spec": "glass", "Coffee Breaks & Conference": "k-coffeebreak",
  Creole: "k-creole", Desserts: "cake", Drinks: "jug", "Eastern European": "dumpling", "Fermentation & Pickling": "pickle", "Festive & Holidays": "h-generic", "Fine Dining Components": "k-finecomponents", French: "k-french", Game: "venison",
  "Garde Manger & Charcuterie": "terrine", "Gelato & Frozen Desserts": "k-gelato", "Georgian & Caucasus": "khachapuri", "German & Austrian": "pretzel", "Gluten-Free Bakery & Pastry": "k-glutenfree", Greek: "olive", "Grill & Steak": "steakplate", Healthy: "spa",
  "Hot Pot, Shabu-Shabu & Table Cooking": "hotpot", "House Dairy & Cheese-Making": "k-dairy", "Iftar & Halal Buffet": "dates", Indian: "k-thali", "Island Resort": "k-island", Italian: "k-italian", "Kids Menu": "k-kids", "Latin American": "empanada",
  "Live Stations": "k-livestation", "Main Courses": "k-maincloche", Marinades: "marinade", "Meal Prep & Grab & Go": "bento", "Middle Eastern": "hummus", "Modern Bistro": "k-bistro", "Modern Fine Dining": "k-tasting", Nordic: "gravlax",
  "North African": "tagine", "Pan-Asian": "wok", Persian: "tahdig", "Plant-Based & Free-From": "l-plant-proteins", "Plated Banquet & Wedding": "k-banquet", Portuguese: "sardines", "Prep & Mise en Place": "k-misenplace", "Pâtisserie Boutique": "eclair",
  "Ramen & Noodle Bar": "noodle", "Religious & Cultural Diets": "k-diets", "Robata & Nikkei": "robata", "Room Service & Snacks": "room", Salads: "saladbowl", "Salumi & Dry-Curing": "ham", Sandwiches: "sandwich", Sauces: "sauce", "Seafood & Raw Bar": "oyster",
  Sides: "l-veg-sides", "Ski Lunches & Mountain Picnic": "picnic", Soups: "soup", "Sous-Vide & Cook-Chill": "k-sousvide", "Spanish & Tapas": "tapas", "Special Diets on Request": "dietplate", "Staff Canteen": "k-canteen", Starters: "burrata", "Street Food": "k-streetcart",
  "Sugar & Chocolate Décor": "k-sugar", "Sushi & Japanese Counter": "nigiri", "Texture-Modified Meals (IDDSI)": "puree", Turkish: "skewer", "Vegetarian Mains": "vegplate", "Wild Mushrooms & Mountain Foraging": "porcini", "Zero-Proof & Hot Beverages": "teapot",
  "Zero-Waste & By-Product Kitchen": "k-zerowaste", "À la Carte Plated Desserts": "platedsweet", "Dim Sum & Cantonese Roast": "steamer", "Kaiseki & Izakaya": "k-kaiseki", "Sourdough & Long-Fermentation Bread": "boule", "Viennoiserie Lab": "croissant",
  "Bonbons & Confectionery": "chocbox", "Asian Pâtisserie": "mochi", "Winter Tasting Menus": "k-winter", "Whole Fish & Shellfish": "fish", "Stocks, Fonds & Consommés": "bones", "Plant-Based Tasting Menu": "k-planttasting", "Dutch & Belgian": "k-dutch",
  "Australian & New Zealand": "grill", "My recipes": "k-mine",
};
/** Drawing of a collection, or "" for a name that has none. */
export const folderArt = (name: string): string => FOLDER[name] || "";

/** Holidays by the id of the pack in seasons.ts without its year. */
const HOLIDAY: Record<string, string> = {
  christmas: "christmas", "new-year": "newyear", "lunar-new-year": "lunarnewyear", valentines: "valentines", ramadan: "ramadan", easter: "easter", thanksgiving: "thanksgiving", "mardi-gras": "mardigras", "st-patricks": "stpatricks", holi: "holi", passover: "passover",
  "mothers-day": "mothersday", "eid-al-adha": "eidaladha", "summer-grill": "summergrill", "mid-autumn": "midautumn", oktoberfest: "oktoberfest", diwali: "diwali", halloween: "halloween", hanukkah: "hanukkah",
};
/** Drawing of a holiday pack ("easter-2027" or "easter"); an unknown one gets the laid table. */
export const holidayArt = (id: string): string => "h-" + (HOLIDAY[id.replace(/-\d{4}$/, "")] || "generic");

/** Drawing of a lesson. Each lesson has its own file, named by its id. */
export const lessonArt = (id: string): string => "l-" + id;
/** The last screen of a module or a test that was passed. */
export const CHEERS = "l-cheers";

/** Modules of Learn. */
const MODULE: Record<string, string> = { m1: "chef", m2: "knife", m3: "l-five-rules", m4: "meat", m5: "fish", m6: "sauce", m7: "l-pasta-dough", m8: "pickle", m9: "canape", m10: "l-food-cost", m11: "eclair", m12: "shaker", m13: "dietplate", m14: "l-rota", m15: "board", m16: "terrine", m17: "boule", m18: "l-combi-oven", m19: "tiered", m20: "l-foams-siphon", m21: "pan", m22: "soup", m23: "egg", m24: "l-potato-types", m25: "l-sponges", m26: "l-spices" };
/** Drawing of a module, or "" for a new module without one. */
export const moduleArt = (id: string): string => MODULE[id] || "";
