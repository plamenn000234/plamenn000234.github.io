// Products the library calls by two different names. In the order they are one line, with one price and one place in stock.
// One group a line, the names divided by " = "; the name most cards use leads (core/catalog.ts, twinTable()).
// Only what a kitchen buys as one product belongs here: beef stock and veal stock, or cream 33 % and cream 35 %, stay apart.
const GROUPS = `
Tomato paste = Tomato purée
Corn starch = Cornstarch = Corn flour
Baking soda = Bicarbonate of soda
Green peas, frozen = Frozen peas
Green peas = Garden peas = Peas = Peas, shelled
Gelatine leaves = Gelatin sheets = Gelatin leaves = Gelatine sheets = Leaf gelatine
Gelatine powder = Powdered gelatine
Strong bread flour = Strong white flour = Strong flour = Bread flour = Wheat flour, strong
Pork mince = Minced pork
Lamb mince = Minced lamb
Beef mince = Minced beef = Beef, minced
Cayenne pepper = Cayenne
Ketchup = Tomato ketchup
Cooked ham = Ham, cooked = Ham
Spearmint, dried = Mint, dried
Cashew nuts = Cashews
Bean sprouts = Beansprouts
Chestnut mushrooms = Brown cap mushrooms
Beef sirloin = Beef striploin
Beef topside = Beef top round
Natural yoghurt = Plain yoghurt
Romaine = Romaine lettuce
Gelato stabiliser = Ice-cream stabiliser
Flaky sea salt = Flaky salt = Sea salt flakes
Pak choi = Bok choy
Chickpea flour = Gram flour
Cornmeal = Corn meal
Pita bread = Pitta bread
Allspice berries = Pimento berries (allspice), whole
Napa cabbage = Chinese cabbage
Iceberg lettuce = Iceberg
Pork ribs = Pork ribs (spare ribs) = Pork spare ribs
Instant yeast = Instant dry yeast
Oat milk = Oat drink
Agar agar = Agar = Agar powder
Golden raisins = Sultanas
Red kidney beans, cooked = Kidney beans, cooked
Pearl sugar = Sugar nibs = Nib sugar
Vermicelli = Fideo noodles (vermicelli)
Lager beer = Lager
Pork liver = Pig's liver
Lamb liver = Lamb's liver
Lamb kidneys = Lamb's kidneys
Pork trotters = Pig's trotters
Frozen mixed berries = Frozen berries
Cassava = Yuca
Annatto seeds = Achiote (annatto) seeds
Jamón serrano = Serrano ham
Little gem lettuce = Baby gem lettuce
Frisée lettuce = Frisée
Flour tortillas = Wheat tortillas
Red pepper paste = Red pepper paste (pimienta)
Salmon roe = Salmon caviar
Ladyfingers = Savoiardi biscuits = Sponge fingers
Smoked ham hock = Smoked pork hock = Ham hock, smoked
Fine green beans = French beans
Heirloom tomatoes = Heritage tomatoes
Wild garlic leaves = Wild garlic leaves (ramsons)
Oxtail, cut = Oxtail, jointed
Chinese chives = Garlic chives
Egg, beaten = Whole egg, beaten
Lamb neck, bone-in = Lamb neck on the bone
Choricero peppers, dried = Dried sweet peppers (choricero)
Rocoto = Rocoto chilli
Cooked king prawns, peeled = Cooked prawns, peeled
Beef fillet, centre cut = Beef tenderloin, centre cut
Prosciutto = Prosciutto crudo
Streaky bacon = Bacon, streaky, rashers
Anchovy fillets in oil = Anchovies in oil = Anchovy fillets
Clams, live, in shell = Clams, live = Clams, in shell
Mussels, live, in shell = Mussels, live = Mussels, in shell = Mussels
Bonito flakes = Katsuobushi
Salmon fillet, sashimi grade = Salmon fillet, sashimi
Butter = Butter 82%
Milk 3.5% = Milk 3.6% = Whole milk 3.5%
Cream 35% = Whipping cream
Cream cheese = Full-fat cream cheese
Sour cream = Sour cream 20 %
Condensed milk = Condensed milk, sweetened
Eggs, pasteurised = Pasteurised whole egg
Greek yoghurt = Greek yoghurt 10%
Kajmak = Kajmak (Balkan clotted cream)
Avocado, ripe = Avocado flesh, ripe
Bananas, ripe = Bananas
White cabbage = Cabbage
Red chilli = Chilli, fresh red
Dried red chillies = Dried red chilli = Chilli, dried
Edamame, shelled = Edamame, shelled, frozen = Edamame beans
Figs = Fresh figs
French fries = French fries, frozen
Asparagus = Green asparagus
Habanero chillies = Habanero / Scotch bonnet chilli = Scotch bonnet chilli
Kale = Kale, curly
Morning glory = Water spinach (kangkung)
Shiitake = Shiitake mushrooms
Sweetcorn = Sweetcorn kernels
Swiss chard = Swiss chard leaves
Yellow peppers = Yellow bell pepper
Mitsuba = Mitsuba (Japanese parsley)
Rosemary = Rosemary sprigs
Thai basil = Thai sweet basil
Ground almonds = Almond flour = Almond flour, blanched
Brioche burger buns = Brioche bun
Sushi rice = Japanese short-grain rice
Kombu = Kelp (kombu)
Nori = Nori sheets
Pistachios = Pistachios, shelled
Pistachio paste = Pistachio paste 100%
Hazelnut praline paste = Hazelnut praline paste 50% = Praliné paste (50 %)
Pizza sauce = Pizza tomato sauce
Rolled oats = Oats
Sugar = Granulated sugar
Tipo 00 flour = Wheat flour 00 = Flour type 00
Sesame seeds = White sesame seeds
Wholemeal flour = Wholemeal wheat flour
White sandwich bread = Toast bread
Pumpkin seeds = Pepitas (hulled pumpkin seeds)
Aged balsamic vinegar = Aged balsamic
Ajwain = Carom seeds (ajwain)
Cider vinegar = Apple cider vinegar
Utskho suneli = Blue fenugreek (utskho suneli) = Blue fenugreek
Bourbon = Bourbon whiskey
Caraway seeds = Caraway
Cardamom pods = Green cardamom = Green cardamom pods
Chilli flakes = Dried chilli flakes = Red pepper flakes = Red chilli flakes
Kaffir lime leaves = Makrut lime leaves = Lime leaves
Fresh turmeric = Turmeric root, fresh
Chana dal = Split chickpeas (chana dal)
Chinkiang vinegar = Chinkiang black vinegar = Chinese black vinegar
Ground cinnamon = Cinnamon
White vinegar = Distilled white vinegar
Espresso = Espresso coffee
Japanese mayonnaise = Kewpie mayonnaise
Medium mustard = Medium-hot German mustard
Nutritional yeast = Nutritional yeast flakes
Port = Port wine
Shichimi = Shichimi togarashi
Tabasco = Hot sauce (Tabasco type)
Wine vinegar = Wine vinegar 6%
Asafoetida = Asafoetida, compounded
Pomegranate molasses = Nar ekşisi (pomegranate molasses)
`;
export const SAME = GROUPS.trim().split("\n").map((l) => l.split(" = "));
