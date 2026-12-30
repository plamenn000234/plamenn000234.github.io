// Which dishes a list without a search shows first: the ones people know by name, then takes on them, then the rest by the
// alphabet. Written by hand from the menus of the world; the name of the card decides, not its collection. Pure.
import { fold } from "./util";
const KNOWN = new RegExp("\\b(" + [
  // breakfast
  "eggs? benedict", "eggs florentine", "omelette", "pancakes", "shakshuka", "french toast", "granola", "porridge", "full english breakfast", "croissants?", "scrambled eggs", "waffles?", "bircher muesli", "huevos rancheros", "menemen", "avocado toast", "breakfast burrito", "banitsa", "crepes",
  // starters
  "guacamole", "hummus", "baba ganoush", "tzatziki", "beef tartare", "steak tartare", "beef carpaccio", "bruschetta", "prawn cocktail", "vitello tonnato", "ceviche", "gravlax", "devill?ed eggs", "spring rolls?", "gyoza", "samosa", "arancini", "falafel", "croquetas de jamon", "tempura", "patatas bravas", "gambas al ajillo", "spanakopita", "quiche lorraine", "satay", "oysters rockefeller", "tortilla espanola", "escargots", "club sandwich", "croque monsieur", "reuben sandwich",
  // salads
  "caesar salad", "greek salad", "shopska", "salade nicoise", "waldorf salad", "cobb salad", "caprese", "tabbouleh", "coleslaw", "potato salad", "olivier", "panzanella", "fattoush", "som tam", "caesar",
  // soups
  "french onion soup", "minestrone", "cream of tomato", "tomato soup", "chicken noodle soup", "gazpacho", "clam chowder", "borscht", "bouillabaisse", "tom yum", "tom kha", "pho", "ramen", "miso soup", "lentil soup", "pumpkin soup", "mushroom soup", "goulash soup", "avgolemono", "tarator", "lobster bisque", "vichyssoise", "ribollita", "shkembe", "chicken soup", "leek and potato soup",
  // mains
  "goulash", "b(oe|œ|eo)?u?f? ?bourguignon", "beef bourguignon", "coq au vin", "carbonara", "bolognese", "lasagne", "risotto alla milanese", "mushroom risotto", "seafood paella", "paella", "oss?o ?buco", "beef wellington", "wiener schnitzel", "chicken schnitzel", "moussaka", "chill?i con carne", "tikka masala", "butter chicken", "pad thai", "green curry", "fish and chips", "shepherds pie", "cottage pie", "roast chicken", "roast beef", "roast turkey", "pulled pork", "cheeseburger", "beef burger", "ratatouille", "melanzane alla parmigiana", "cacio e pepe", "amatriciana", "mac and cheese", "stroganoff", "irish stew", "beef stew", "lamb shanks?", "rack of lamb", "duck confit", "duck breast", "sole meuniere", "moules marinieres", "salmon teriyaki", "chicken teriyaki", "bibimbap", "biryani", "jambalaya", "gumbo", "beef tacos", "fish tacos", "enchiladas", "chicken fajitas", "kung pao chicken", "sweet and sour chicken", "mapo tofu", "fried rice", "gnocchi alla sorrentina", "cassoulet", "blanquette de veau", "pork souvlaki", "chicken gyros", "pierogi", "chicken kiev", "saltimbocca", "chicken cacciatore", "rendang", "katsu curry", "grilled salmon", "ribeye", "sarmi", "stuffed peppers", "pizza margherita", "cheese fondue", "tagine", "meatballs", "bangers and mash", "steak frites", "tafelspitz", "sauerbraten",
  // sides
  "gratin dauphinois", "mashed potatoe?s?", "pomme puree", "french fries", "roast potatoes", "yorkshire pudding", "creamed spinach", "braised red cabbage", "ratatouille", "potato rosti", "polenta", "pilaf", "pilau rice", "glazed carrots", "sauerkraut", "corn on the cob", "baked potatoe?s?", "cauliflower cheese", "grilled vegetables", "dal",
  // sauces and bases
  "hollandaise", "bechamel", "mayonnaise", "demi glace", "bearnaise", "chimichurri", "pesto alla genovese", "vinaigrette", "beurre blanc", "chicken stock", "veal stock", "fish stock", "tomato sauce", "bbq sauce", "aioli", "romesco", "peppercorn sauce", "salsa verde", "caramel sauce", "creme anglaise", "creme patissiere",
  // sweets
  "tiramisu", "creme brulee", "panna cotta", "cheesecake", "apple pie", "tarte tatin", "chocolate mousse", "chocolate fondant", "brownies?", "creme caramel", "profiteroles", "eclairs", "pavlova", "baklava", "sticky toffee pudding", "lemon tart", "sachertorte", "black forest cake", "carrot cake", "opera cake", "macarons", "apple strudel", "banoffee pie", "crepes suzette", "churros", "chocolate souffle", "eton mess", "trifle", "cannoli", "gulab jamun", "red velvet cake", "victoria sponge", "madeleines", "millefeuille", "kunefe", "garash",
  // bakery
  "baguette", "focaccia", "ciabatta", "brioche", "sourdough", "pizza dough", "bagels?", "challah", "naan", "pita", "soda bread", "burger buns?", "cinnamon rolls?", "pretzels?", "puff pastry", "rye bread", "english muffins?", "scones?", "corn ?bread", "banana bread", "stollen", "panettone", "kozunak",
  // bar
  "negroni", "old fashioned", "margarita", "mojito", "martini", "daiquiri", "aperol spritz", "manhattan", "whisky sour", "moscow mule", "bloody mary", "pina colada", "cosmopolitan", "espresso martini", "sangria", "lemonade", "hot chocolate", "mango lassi", "mulled wine", "eggnog", "iced tea", "irish coffee",
].join("|") + ")\\b");
// a small bite, a children's plate, a canteen batch or a diet version is a take on the dish
const TAKE = /\b(canape|mini|minis|kids|shots?|skewers?|station|buffet|staff|canteen|cook-chill|batched|batch|banquet|picnic|box|pot|tray|urn|keto|low|lighter|protein|egg-white|minced|level|patty|dough|schedule|finger|slider|sliders|leftover|jars?|cups?|bites?|bowl|wraps?|free|vegan|vegetarian|light|leftover|filling|fillings|for|sous-vide|room service|portions|spider|graveyard|bloody(?! mary)|festive|deconstructed|crisps?|puffs?|sheet|stock pot|snack|style|poutine|tartlets?|ice cream|gelato|foam|espuma|powder|oil|butter(?! chicken))\b/;
// a product nobody expects in it, or the way one kitchen makes it: the plain dish goes first
const ODD = /\b(black garlic|eel|tamarind|kimchi|miso|yuzu|truffled?|gochujang|matcha|caviar|uni|combi oven|bansko)\b/;
const PLAIN = /\b(classic|classico|clasico|traditional|traditionnelle?|house|homemade|insalata|bulgarian|de tradition|the|with|and|al|alla|aux?|sauce|cake|soup)\b/g;
/** 4 = the dish itself, 3 = one more word to it ("Chicken Caesar Salad"), 2 = a take on it, 1 = a dish the library has in several versions, 0 = the rest. `n` = how many versions there are. */
export function knownScore(name: string, n: number): number {
  const f = fold(name).replace(/['’`“”"]/g, ""), [head, second = ""] = f.split(" · "), k = KNOWN.exec(head)?.[0];
  if (k) { if (TAKE.test(f) || ODD.test(f.replace(k, " "))) return 2; const more = head.replace(k, " ").replace(PLAIN, " ").split(/[^a-z]+/).filter((w) => w.length > 1).length; return more ? (more === 1 ? 3 : 2) : 4; }
  // "Boeuf Bourguignon · Beef Stew" and "Domatosoupa · Greek Tomato Soup": the second half may hold the name people know
  if (KNOWN.test(second) && !TAKE.test(f) && second.split(" ").length < 5) return 2;
  return n >= 3 ? 1 : 0;
}
