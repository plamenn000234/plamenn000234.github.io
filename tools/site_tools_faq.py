"""Quick-reference tables and questions under the kitchen calculators of toquebook.app (EN, ES, DE).

22.12: before the 12.12 drop the calculator pages were the only part of the site Google ranked near the top
(position ~10, 24 impressions a page against 0.7 for a tech card). Each page now also carries a table a cook
can read without typing anything, and short answers to the questions people type into the search box.
Tables of products (trim loss, cooking yield, salt, cup weights, pan sizes) are built in site_extra from the
same data the calculator uses, so the page never shows two different numbers. The hand-written ones are here.

TABLE[key][lang] = (heading, [column, ...], [[cell, ...], ...])
FAQ[key][lang] = [(question, answer), ...]   -> also FAQPage JSON-LD
GUIDE_ADD: how-to text for the two calculators that had none (unit converter, gastronorm pans), same format as
site_tools_guide.GUIDE.
"""

H = {
    "faq": {"en": "Questions cooks ask", "es": "Preguntas frecuentes", "de": "Häufige Fragen"},
    "trim": {"en": ("Typical trim loss", ["Product", "Trim loss", "Yield"]),
             "es": ("Merma habitual", ["Producto", "Merma", "Rendimiento"]),
             "de": ("Typischer Putzverlust", ["Produkt", "Putzverlust", "Ausbeute"])},
    "yield": {"en": ("Typical cooking yield (cooked weight as % of raw)", ["Product", "Sous-vide", "Braise", "Roast", "Grill"]),
              "es": ("Rendimiento habitual (peso cocinado en % del crudo)", ["Producto", "Sous-vide", "Braseado", "Asado al horno", "Parrilla"]),
              "de": ("Typische Garausbeute (Gargewicht in % vom Rohgewicht)", ["Produkt", "Sous-vide", "Schmoren", "Braten im Ofen", "Grillen"])},
    "salt_dry": {"en": ("Dry salting before cooking", ["Product", "Salt (% of weight)", "Time before cooking"]),
                 "es": ("Salado en seco antes de cocinar", ["Producto", "Sal (% del peso)", "Tiempo antes de cocinar"]),
                 "de": ("Trocken salzen vor dem Garen", ["Produkt", "Salz (% vom Gewicht)", "Zeit vor dem Garen"])},
    "salt_wet": {"en": ("Quick brines at 0–4 °C", ["Product", "Brine", "Time"]),
                 "es": ("Salmueras rápidas a 0–4 °C", ["Producto", "Salmuera", "Tiempo"]),
                 "de": ("Schnelle Laken bei 0–4 °C", ["Produkt", "Lake", "Zeit"])},
    "conv": {"en": ("Weight of one US cup and spoon", ["Ingredient", "1 cup (US)", "1 tbsp", "1 tsp"]),
             "es": ("Peso de una taza (EE. UU.) y una cuchara", ["Ingrediente", "1 taza (EE. UU.)", "1 cda.", "1 cdta."]),
             "de": ("Gewicht von einem US-Cup und Löffel", ["Zutat", "1 Cup (US)", "1 EL", "1 TL"])},
    "pans": {"en": ("Gastronorm sizes", ["Pan", "Outside size (mm)", "Usable area vs GN 1/1"]),
             "es": ("Medidas gastronorm", ["Bandeja", "Medida exterior (mm)", "Superficie útil frente a GN 1/1"]),
             "de": ("Gastronorm-Größen", ["Behälter", "Außenmaß (mm)", "Nutzfläche im Vergleich zu GN 1/1"])},
}

TABLE = {
    "cost": {
        "en": ("Target food cost and the price it gives", ["Target food cost", "Multiply the portion cost by", "Net price for a €4.00 portion"],
               [["25 %", "4.00", "€16.00"], ["28 %", "3.57", "€14.29"], ["30 %", "3.33", "€13.33"], ["33 %", "3.03", "€12.12"], ["35 %", "2.86", "€11.43"], ["40 %", "2.50", "€10.00"]]),
        "es": ("Food cost objetivo y el precio que da", ["Food cost objetivo", "Multiplica el coste por ración por", "Precio sin IVA para una ración de 4,00 €"],
               [["25 %", "4,00", "16,00 €"], ["28 %", "3,57", "14,29 €"], ["30 %", "3,33", "13,33 €"], ["33 %", "3,03", "12,12 €"], ["35 %", "2,86", "11,43 €"], ["40 %", "2,50", "10,00 €"]]),
        "de": ("Ziel-Wareneinsatz und der Preis, der sich ergibt", ["Ziel-Wareneinsatz", "Portionskosten mal", "Nettopreis bei 4,00 € Portionskosten"],
               [["25 %", "4,00", "16,00 €"], ["28 %", "3,57", "14,29 €"], ["30 %", "3,33", "13,33 €"], ["33 %", "3,03", "12,12 €"], ["35 %", "2,86", "11,43 €"], ["40 %", "2,50", "10,00 €"]]),
    },
    "scale": {
        "en": ("Scaling a card written for 10 portions", ["Portions needed", "Factor", "1,000 g milk becomes", "60 g butter becomes"],
               [["25", "2.5", "2,500 g", "150 g"], ["40", "4", "4,000 g", "240 g"], ["80", "8", "8,000 g", "480 g"], ["150", "15", "15,000 g", "900 g"], ["300", "30", "30,000 g", "1,800 g"]]),
        "es": ("Escalar una ficha escrita para 10 raciones", ["Raciones que necesitas", "Factor", "1.000 g de leche pasan a", "60 g de mantequilla pasan a"],
               [["25", "2,5", "2.500 g", "150 g"], ["40", "4", "4.000 g", "240 g"], ["80", "8", "8.000 g", "480 g"], ["150", "15", "15.000 g", "900 g"], ["300", "30", "30.000 g", "1.800 g"]]),
        "de": ("Eine Rezeptur für 10 Portionen umrechnen", ["Benötigte Portionen", "Faktor", "1.000 g Milch werden", "60 g Butter werden"],
               [["25", "2,5", "2.500 g", "150 g"], ["40", "4", "4.000 g", "240 g"], ["80", "8", "8.000 g", "480 g"], ["150", "15", "15.000 g", "900 g"], ["300", "30", "30.000 g", "1.800 g"]]),
    },
    "lam": {
        "en": ("Fold sequences and the layers they give", ["Folds after the lock-in", "Butter layers", "Dough layers", "Typical use"],
               [["1 double + 1 single", "12", "13", "Croissant, open honeycomb"], ["3 single", "27", "28", "Croissant, Danish pastry"], ["4 double", "256", "257", "Puff pastry, light and even"], ["6 single", "729", "730", "Classic puff pastry"]]),
        "es": ("Secuencias de pliegues y las capas que dan", ["Pliegues tras encerrar la mantequilla", "Capas de mantequilla", "Capas de masa", "Uso habitual"],
               [["1 doble + 1 sencillo", "12", "13", "Cruasán, alveolado abierto"], ["3 sencillos", "27", "28", "Cruasán, danesa"], ["4 dobles", "256", "257", "Hojaldre ligero y regular"], ["6 sencillos", "729", "730", "Hojaldre clásico"]]),
        "de": ("Tourenfolgen und die Schichten, die sie ergeben", ["Touren nach dem Einschlagen", "Butterschichten", "Teigschichten", "Typisch für"],
               [["1 doppelte + 1 einfache", "12", "13", "Croissant, offene Wabe"], ["3 einfache", "27", "28", "Croissant, Plunder"], ["4 doppelte", "256", "257", "Blätterteig, leicht und gleichmäßig"], ["6 einfache", "729", "730", "Klassischer Blätterteig"]]),
    },
    "bak": {
        "en": ("Typical numbers by dough (% of the flour)", ["Dough", "Hydration", "Salt", "Fresh yeast, same day"],
               [["Bagel", "55–58 %", "2 %", "1–1.5 %"], ["Sandwich loaf", "60–65 %", "1.8–2 %", "2–3 %"], ["Baguette", "65–72 %", "2 %", "1–2 %"], ["Ciabatta", "75–80 %", "2 %", "1 %, often with a biga"],
                ["Focaccia", "75–85 %", "2–2.2 %", "1–2 %"], ["Brioche (eggs and milk counted)", "55–60 %", "2 %", "3–4 %"]]),
        "es": ("Valores habituales por masa (% sobre la harina)", ["Masa", "Hidratación", "Sal", "Levadura fresca, mismo día"],
               [["Bagel", "55–58 %", "2 %", "1–1,5 %"], ["Pan de molde", "60–65 %", "1,8–2 %", "2–3 %"], ["Baguette", "65–72 %", "2 %", "1–2 %"], ["Chapata", "75–80 %", "2 %", "1 %, a menudo con biga"],
                ["Focaccia", "75–85 %", "2–2,2 %", "1–2 %"], ["Brioche (huevo y leche contados)", "55–60 %", "2 %", "3–4 %"]]),
        "de": ("Typische Werte je Teig (% vom Mehl)", ["Teig", "Hydration", "Salz", "Frischhefe, direkte Führung"],
               [["Bagel", "55–58 %", "2 %", "1–1,5 %"], ["Kastenweißbrot", "60–65 %", "1,8–2 %", "2–3 %"], ["Baguette", "65–72 %", "2 %", "1–2 %"], ["Ciabatta", "75–80 %", "2 %", "1 %, oft mit Biga"],
                ["Focaccia", "75–85 %", "2–2,2 %", "1–2 %"], ["Brioche (Ei und Milch mitgerechnet)", "55–60 %", "2 %", "3–4 %"]]),
    },
    "cool": {
        "en": ("Cooling limits at a glance", ["Rule", "Stage 1", "Stage 2"],
               [["US Food Code", "57 → 21 °C within 2 h", "21 → 5 °C within 4 more hours (6 h in total)"], ["UK cook-chill", "to 0–3 °C within 90 min", "store at 0–3 °C"], ["Common EU HACCP plan", "63 → 10 °C within 2 h", "store at 0–4 °C"]]),
        "es": ("Límites de enfriamiento de un vistazo", ["Norma", "Fase 1", "Fase 2"],
               [["US Food Code", "de 57 a 21 °C en 2 h", "de 21 a 5 °C en 4 h más (6 h en total)"], ["Cook-chill del Reino Unido", "a 0–3 °C en 90 min", "conservar a 0–3 °C"], ["Plan APPCC habitual en la UE", "de 63 a 10 °C en 2 h", "conservar a 0–4 °C"]]),
        "de": ("Abkühlgrenzen auf einen Blick", ["Regel", "Stufe 1", "Stufe 2"],
               [["US Food Code", "57 → 21 °C in 2 h", "21 → 5 °C in weiteren 4 h (6 h insgesamt)"], ["Cook & Chill (Großbritannien)", "auf 0–3 °C in 90 min", "lagern bei 0–3 °C"], ["Üblicher HACCP-Plan in der EU", "63 → 10 °C in 2 h", "lagern bei 0–4 °C"]]),
    },
}

FAQ = {
    "cost": {
        "en": [("What is a good food cost percentage for a restaurant?", "Most à la carte restaurants plan 25–35 % over the whole menu, banquets and buffets 25–30 %, pizza and pasta places less. Single dishes can sit above or below the target: the mix you actually sell is what counts."),
               ("Is food cost calculated with or without VAT?", "Without. Take the VAT out of the menu price first: €16.50 at 10 % VAT is €15.00 net. Food cost % = portion cost ÷ net price × 100."),
               ("What is the difference between food cost and gross profit?", "Gross profit is the net price minus the portion cost. GP % = 100 − food cost %, so a dish at 30 % food cost makes 70 % gross profit. Many UK kitchens talk in GP, the rest of Europe in food cost."),
               ("How often should I re-cost the menu?", "Every time a supplier price changes noticeably, and at every menu change. Weigh real portions at the pass once a week: a few grams over on an expensive protein moves the number more than most price rises.")],
        "es": [("¿Qué porcentaje de food cost es bueno para un restaurante?", "La mayoría de restaurantes a la carta planifican un 25–35 % para toda la carta, banquetes y bufés un 25–30 %, pizzerías y pasta menos. Un plato puede quedar por encima o por debajo: lo que cuenta es la mezcla que realmente vendes."),
               ("¿El food cost se calcula con o sin IVA?", "Sin IVA. Quita primero el IVA del precio de carta: 16,50 € con un 10 % de IVA son 15,00 € sin IVA. Food cost % = coste por ración ÷ precio sin IVA × 100."),
               ("¿Qué diferencia hay entre food cost y margen bruto?", "El margen bruto es el precio sin IVA menos el coste por ración. Margen % = 100 − food cost %, así que un plato con un 30 % de food cost deja un 70 % de margen bruto."),
               ("¿Cada cuánto hay que rehacer el escandallo?", "Cada vez que cambie de forma notable una tarifa de proveedor y en cada cambio de carta. Pesa raciones reales en el pase una vez por semana: unos gramos de más de una proteína cara mueven más el número que la mayoría de subidas de precio.")],
        "de": [("Welcher Wareneinsatz ist für ein Restaurant gut?", "Die meisten À-la-carte-Restaurants planen 25–35 % über die ganze Karte, Bankett und Buffet 25–30 %, Pizza und Pasta weniger. Einzelne Gerichte dürfen darüber oder darunter liegen: entscheidend ist der Mix, den du wirklich verkaufst."),
               ("Rechnet man den Wareneinsatz mit oder ohne Mehrwertsteuer?", "Ohne. Zieh die Mehrwertsteuer zuerst vom Kartenpreis ab: 15,90 € mit 7 % sind 14,86 € netto. Wareneinsatz % = Portionskosten ÷ Nettopreis × 100."),
               ("Was ist der Unterschied zwischen Wareneinsatz und Rohertrag?", "Der Rohertrag ist der Nettopreis minus die Portionskosten. Rohertrag % = 100 − Wareneinsatz %, ein Gericht mit 30 % Wareneinsatz bringt also 70 % Rohertrag."),
               ("Wie oft sollte man neu kalkulieren?", "Immer wenn sich ein Lieferantenpreis spürbar ändert, und bei jedem Kartenwechsel. Wieg einmal pro Woche echte Portionen am Pass: ein paar Gramm zu viel bei einem teuren Fleisch verschieben die Zahl stärker als die meisten Preiserhöhungen.")],
    },
    "scale": {
        "en": [("How do I scale a recipe up for a large group?", "Divide the portions you need by the portions the recipe makes, and multiply every ingredient in grams by that factor. Then check the batch fits your mixer, kettle and pans; split it if it does not."),
               ("Do salt and spices scale in a straight line?", "Scale them, then hold back 10–15 % in very large batches and adjust at the end. Strong spices, chilli and salt are easy to add and impossible to take out."),
               ("Does the cooking time double when I double a recipe?", "No. Time depends on the thickness of the food and the depth of the pan, not on the total weight. Two trays in the oven take about as long as one. Cook to a core temperature or a consistency."),
               ("How do I scale a recipe written in cups?", "Convert it to grams first with the kitchen unit converter, then scale the grams. Cups of flour and sugar pack differently in a big scoop, so scaled volumes drift.")],
        "es": [("¿Cómo escalo una receta para un grupo grande?", "Divide las raciones que necesitas entre las raciones de la receta y multiplica cada ingrediente en gramos por ese factor. Después comprueba que el lote cabe en la amasadora, la marmita y las bandejas; si no, divídelo."),
               ("¿La sal y las especias se escalan en línea recta?", "Escálalas y en lotes muy grandes guarda un 10–15 % para ajustar al final. Las especias fuertes, el chile y la sal se añaden fácil, pero no se pueden quitar."),
               ("¿Si duplico la receta se duplica el tiempo de cocción?", "No. El tiempo depende del grosor del género y de la altura de la bandeja, no del peso total. Dos bandejas en el horno tardan más o menos lo mismo que una. Cocina hasta una temperatura interior o una textura."),
               ("¿Cómo escalo una receta escrita en tazas?", "Pásala primero a gramos con el conversor de medidas y luego escala los gramos. Las tazas de harina y azúcar se compactan distinto en un cazo grande y los volúmenes escalados se desvían.")],
        "de": [("Wie rechne ich ein Rezept für eine große Gruppe hoch?", "Teile die benötigten Portionen durch die Portionen des Rezepts und multipliziere jede Zutat in Gramm mit diesem Faktor. Prüfe danach, ob die Menge in Knetmaschine, Kessel und Behälter passt; sonst teilen."),
               ("Werden Salz und Gewürze linear hochgerechnet?", "Rechne sie hoch und halte bei sehr großen Mengen 10–15 % zurück, um am Ende abzuschmecken. Scharfe Gewürze, Chili und Salz kann man leicht nachgeben, aber nicht wieder herausnehmen."),
               ("Verdoppelt sich die Garzeit, wenn ich das Rezept verdopple?", "Nein. Die Zeit hängt von der Dicke des Garguts und der Höhe des Behälters ab, nicht vom Gesamtgewicht. Zwei Bleche im Ofen brauchen etwa so lange wie eins. Gare auf Kerntemperatur oder Konsistenz."),
               ("Wie rechne ich ein Rezept in Cups um?", "Rechne es zuerst mit dem Küchen-Einheitenrechner in Gramm um und skaliere dann die Gramm. Cups Mehl und Zucker verdichten sich in großen Mengen unterschiedlich, hochgerechnete Volumen laufen davon.")],
    },
    "trim": {
        "en": [("How much do I lose when I peel and trim vegetables?", "Roughly 12 % for onions, 18 % for carrots, 20–25 % for potatoes and 35–40 % for celeriac, leeks and cauliflower. The table above lists the values the calculator uses; your own yield test is better."),
               ("How much whole fish do I buy for a set weight of fillet?", "Divide the fillet you need by the yield. Whole salmon gives about 55 % skinless fillet, so 6 kg of fillet needs 6 ÷ 0.55 = 10.9 kg of whole fish."),
               ("What is the difference between gross and net weight?", "Gross is what you buy and pay for. Net is what is left after peeling, trimming, boning or filleting. Yield % = net ÷ gross × 100."),
               ("Should the costing use gross or net prices?", "Net. Cost per net kilo = as-bought price ÷ yield. Costing net grams at gross prices makes the food cost look better on paper than in the accounts.")],
        "es": [("¿Cuánto se pierde al pelar y limpiar verduras?", "Más o menos un 12 % en cebolla, un 18 % en zanahoria, un 20–25 % en patata y un 35–40 % en apionabo, puerro y coliflor. La tabla de arriba recoge los valores que usa la calculadora; tu propia prueba de rendimiento es mejor."),
               ("¿Cuánto pescado entero compro para un peso de lomo?", "Divide el lomo que necesitas entre el rendimiento. El salmón entero da alrededor de un 55 % de lomo sin piel, así que 6 kg de lomo piden 6 ÷ 0,55 = 10,9 kg de pescado entero."),
               ("¿Qué diferencia hay entre peso bruto y peso neto?", "Bruto es lo que compras y pagas. Neto es lo que queda tras pelar, limpiar, deshuesar o filetear. Rendimiento % = neto ÷ bruto × 100."),
               ("¿En el escandallo van precios brutos o netos?", "Netos. Precio por kilo neto = precio de compra ÷ rendimiento. Valorar gramos netos a precio bruto hace que el food cost parezca mejor en el papel que en la contabilidad.")],
        "de": [("Wie viel verliere ich beim Schälen und Putzen von Gemüse?", "Etwa 12 % bei Zwiebeln, 18 % bei Karotten, 20–25 % bei Kartoffeln und 35–40 % bei Sellerie, Lauch und Blumenkohl. Die Tabelle oben zeigt die Werte des Rechners; ein eigener Ausbeutetest ist besser."),
               ("Wie viel ganzen Fisch kaufe ich für ein bestimmtes Filetgewicht?", "Teile das benötigte Filet durch die Ausbeute. Ganzer Lachs gibt etwa 55 % Filet ohne Haut, für 6 kg Filet brauchst du also 6 ÷ 0,55 = 10,9 kg ganzen Fisch."),
               ("Was ist der Unterschied zwischen Brutto- und Nettogewicht?", "Brutto ist, was du kaufst und bezahlst. Netto ist, was nach Schälen, Putzen, Auslösen oder Filetieren übrig bleibt. Ausbeute % = netto ÷ brutto × 100."),
               ("Kalkuliere ich mit Brutto- oder Nettopreisen?", "Mit Nettopreisen. Preis pro Netto-Kilo = Einkaufspreis ÷ Ausbeute. Wer Netto-Gramm zum Bruttopreis rechnet, hat auf dem Papier einen besseren Wareneinsatz als in der Buchhaltung.")],
    },
    "yield": {
        "en": [("How much weight does meat lose when cooked?", "Usually 10–35 %, depending on cut, method and core temperature. Sous-vide beef keeps 85–90 %, a roast 70–77 %, a braise often only 55–65 %. The table above lists typical values per product and method."),
               ("How much raw meat do I need per cooked portion?", "Raw = cooked ÷ yield. For 120 portions of 75 g roast beef you need 9 kg cooked; at 70 % yield that is 12.9 kg of trimmed raw beef, before any trimming loss."),
               ("Why does my yield differ from the table?", "Fat content, the core temperature you pull at, oven humidity and holding time all change it. Weigh three batches the way your card cooks them and use the average."),
               ("Does resting meat change the weight?", "A little: a rested joint loses less juice when sliced. Holding meat hot for two hours keeps drawing juice out, so cook closer to service on large events.")],
        "es": [("¿Cuánto peso pierde la carne al cocinarla?", "Normalmente un 10–35 %, según la pieza, el método y la temperatura interior. La ternera en sous-vide conserva un 85–90 %, un asado un 70–77 %, un braseado a menudo solo un 55–65 %. La tabla de arriba da valores habituales por producto y método."),
               ("¿Cuánta carne cruda necesito por ración cocinada?", "Crudo = cocinado ÷ rendimiento. Para 120 raciones de 75 g de rosbif necesitas 9 kg cocinados; con un 70 % de rendimiento son 12,9 kg de carne limpia en crudo, sin contar la merma de limpieza."),
               ("¿Por qué mi rendimiento no coincide con la tabla?", "La grasa, la temperatura interior a la que sacas la pieza, la humedad del horno y el tiempo de mantenimiento lo cambian. Pesa tres tandas cocinadas como dice tu ficha y usa la media."),
               ("¿Reposar la carne cambia el peso?", "Un poco: una pieza reposada pierde menos jugo al cortarla. Mantener la carne caliente dos horas sigue sacando jugo, así que en eventos grandes cocina más cerca del servicio.")],
        "de": [("Wie viel Gewicht verliert Fleisch beim Garen?", "Meist 10–35 %, je nach Teilstück, Methode und Kerntemperatur. Rind sous-vide behält 85–90 %, ein Braten 70–77 %, ein Schmorgericht oft nur 55–65 %. Die Tabelle oben zeigt typische Werte je Produkt und Methode."),
               ("Wie viel rohes Fleisch brauche ich pro gegarter Portion?", "Roh = gegart ÷ Ausbeute. Für 120 Portionen Roastbeef zu 75 g brauchst du 9 kg gegart; bei 70 % Ausbeute sind das 12,9 kg pariertes Rohfleisch, ohne Putzverlust."),
               ("Warum weicht meine Ausbeute von der Tabelle ab?", "Fettanteil, die Kerntemperatur beim Herausnehmen, die Feuchte im Ofen und die Warmhaltezeit verändern sie. Wieg drei Chargen so gegart, wie es deine Rezeptur sagt, und nimm den Durchschnitt."),
               ("Verändert das Ruhen das Gewicht?", "Etwas: ein geruhter Braten verliert beim Aufschneiden weniger Saft. Zwei Stunden Warmhalten ziehen weiter Saft heraus, also bei großen Veranstaltungen näher am Service garen.")],
    },
    "conv": {
        "en": [("How many grams are in a cup of flour?", "About 125 g for plain flour spooned into a US cup (236.6 ml), but scooping can give 140 g or more. That spread is why professional recipes use grams."),
               ("How many ml is a tablespoon?", "A US tablespoon is 14.8 ml and a teaspoon 4.9 ml; in practice kitchens use 15 ml and 5 ml. An Australian tablespoon is 20 ml."),
               ("What is 180 °C in Fahrenheit?", "356 °F, usually written 350 °F on American recipes. °F = °C × 9 ÷ 5 + 32, and °C = (°F − 32) × 5 ÷ 9. Fan ovens usually run about 20 °C lower than the temperature in a conventional recipe."),
               ("How many grams is one egg?", "A medium egg is about 50 g without the shell: 30 g white and 20 g yolk. Weigh eggs for large batches; egg sizes differ by country and season.")],
        "es": [("¿Cuántos gramos tiene una taza de harina?", "Unos 125 g de harina normal echada con cuchara en una taza de EE. UU. (236,6 ml), pero llenándola a cazo pueden ser 140 g o más. Por esa diferencia las recetas profesionales van en gramos."),
               ("¿Cuántos ml tiene una cucharada?", "Una cucharada de EE. UU. tiene 14,8 ml y una cucharadita 4,9 ml; en cocina se usan 15 ml y 5 ml. La cucharada australiana es de 20 ml."),
               ("¿Cuánto son 180 °C en Fahrenheit?", "356 °F, que en recetas americanas suele aparecer como 350 °F. °F = °C × 9 ÷ 5 + 32 y °C = (°F − 32) × 5 ÷ 9. Con ventilador el horno suele ir unos 20 °C por debajo de una receta convencional."),
               ("¿Cuántos gramos pesa un huevo?", "Un huevo mediano pesa unos 50 g sin cáscara: 30 g de clara y 20 g de yema. En lotes grandes pesa el huevo; los calibres cambian según el país y la temporada.")],
        "de": [("Wie viel Gramm hat ein Cup Mehl?", "Etwa 125 g Weizenmehl, mit dem Löffel in einen US-Cup (236,6 ml) gefüllt; direkt geschöpft können es 140 g und mehr sein. Wegen dieser Streuung arbeiten Profirezepte in Gramm."),
               ("Wie viel ml hat ein Esslöffel?", "Ein US-Esslöffel hat 14,8 ml, ein Teelöffel 4,9 ml; in der Küche rechnet man mit 15 ml und 5 ml. Ein australischer Esslöffel hat 20 ml."),
               ("Wie viel sind 180 °C in Fahrenheit?", "356 °F, in amerikanischen Rezepten meist als 350 °F geschrieben. °F = °C × 9 ÷ 5 + 32 und °C = (°F − 32) × 5 ÷ 9. Mit Umluft liegt man meist etwa 20 °C unter einem Rezept für Ober- und Unterhitze."),
               ("Wie viel wiegt ein Ei?", "Ein mittleres Ei (M) wiegt ohne Schale etwa 50 g: 30 g Eiweiß und 20 g Eigelb. Bei großen Mengen Ei abwiegen; die Größen schwanken nach Land und Saison.")],
    },
    "pans": {
        "en": [("What size is a GN 1/1 pan?", "530 × 325 mm on the outside. The other sizes divide it: 1/2 is 325 × 265, 1/3 is 325 × 176, 1/4 is 265 × 162, and 2/1 is 650 × 530. The standard is EN 631."),
               ("How many portions fit in a GN 1/1?", "It depends on depth and portion: a 65 mm GN 1/1 of lasagne cuts into 24–30 portions, the same pan of braise holds about 35–45 portions of 200 g. Write the count on the tech card once you have tested it."),
               ("How do I change a recipe to a different pan?", "Compare the inside areas and the depth. Going from a GN 1/1 to a GN 2/3 is about 0.66 of the quantity at the same depth. The calculator does this from the area of each pan."),
               ("Does a deeper pan change the cooking time?", "Yes. A 100 mm pan of gratin takes much longer than a 65 mm one and cools much slower. For food you will chill, keep the food 5 cm deep at most.")],
        "es": [("¿Qué medida tiene una bandeja GN 1/1?", "530 × 325 mm por fuera. Las demás medidas la dividen: 1/2 es 325 × 265, 1/3 es 325 × 176, 1/4 es 265 × 162 y 2/1 es 650 × 530. La norma es la EN 631."),
               ("¿Cuántas raciones caben en una GN 1/1?", "Depende de la altura y de la ración: una GN 1/1 de 65 mm de lasaña da 24–30 raciones; la misma bandeja de guiso, unas 35–45 raciones de 200 g. Escribe el número en la ficha cuando lo hayas probado."),
               ("¿Cómo adapto una receta a otra bandeja?", "Compara la superficie interior y la altura. Pasar de una GN 1/1 a una GN 2/3 es más o menos 0,66 de la cantidad a la misma altura. La calculadora lo hace con la superficie de cada bandeja."),
               ("¿Una bandeja más honda cambia el tiempo de cocción?", "Sí. Un gratinado en 100 mm tarda mucho más que en 65 mm y se enfría mucho más despacio. Si lo vas a abatir, no pases de 5 cm de altura de género.")],
        "de": [("Wie groß ist ein GN-1/1-Behälter?", "530 × 325 mm außen. Die anderen Größen teilen ihn: 1/2 ist 325 × 265, 1/3 ist 325 × 176, 1/4 ist 265 × 162 und 2/1 ist 650 × 530. Die Norm ist die EN 631."),
               ("Wie viele Portionen passen in einen GN 1/1?", "Das hängt von Tiefe und Portion ab: ein GN 1/1 mit 65 mm Lasagne ergibt 24–30 Portionen, derselbe Behälter mit Schmorgericht etwa 35–45 Portionen zu 200 g. Schreib die Zahl in die Rezeptur, sobald du sie getestet hast."),
               ("Wie rechne ich ein Rezept auf einen anderen Behälter um?", "Vergleiche die Innenfläche und die Höhe. Von GN 1/1 auf GN 2/3 sind es bei gleicher Höhe etwa 0,66 der Menge. Der Rechner macht das über die Fläche jedes Behälters."),
               ("Ändert ein tieferer Behälter die Garzeit?", "Ja. Ein Gratin in 100 mm braucht deutlich länger als in 65 mm und kühlt viel langsamer ab. Was schnell gekühlt werden soll, höchstens 5 cm hoch einfüllen.")],
    },
    "salt": {
        "en": [("How much salt per kilo of meat?", "For seasoning before cooking, usually 10–15 g per kilo (1–1.5 %). Whole birds and large joints take the upper end and need hours to even out; fish and seafood need less and only minutes."),
               ("What percentage brine for chicken?", "5–6 % (50–60 g salt in 940–950 g water) for pieces, 30 minutes to 2 hours at 0–4 °C. A whole bird takes 12–24 hours; an equilibrium brine at 1.5–2 % can stay longer without over-salting."),
               ("How do I make an equilibrium brine?", "Weigh the meat and the water together and take the final salt level you want: 1,000 g meat + 1,000 g water at 2 % = 40 g salt. It cannot go past that level, however long it stays."),
               ("Does it matter which salt I use?", "By weight, no: 10 g is 10 g. By volume, yes: a spoon of flaky salt weighs about half a spoon of fine salt. Weigh salt, and never swap nitrite curing salt for ordinary salt.")],
        "es": [("¿Cuánta sal por kilo de carne?", "Para sazonar antes de cocinar, normalmente 10–15 g por kilo (1–1,5 %). Las aves enteras y las piezas grandes van al máximo y necesitan horas para repartirse; el pescado y el marisco piden menos y solo minutos."),
               ("¿Qué porcentaje de salmuera para pollo?", "Un 5–6 % (50–60 g de sal en 940–950 g de agua) para piezas, de 30 minutos a 2 horas a 0–4 °C. Un pollo entero, 12–24 horas; una salmuera de equilibrio al 1,5–2 % puede estar más tiempo sin salar de más."),
               ("¿Cómo se hace una salmuera de equilibrio?", "Pesa juntos la carne y el agua y aplica el nivel final de sal que quieres: 1.000 g de carne + 1.000 g de agua al 2 % = 40 g de sal. Nunca pasa de ese nivel, por mucho tiempo que esté."),
               ("¿Importa qué sal uso?", "Al peso, no: 10 g son 10 g. Al volumen, sí: una cuchara de sal en escamas pesa más o menos la mitad que una de sal fina. Pesa la sal y nunca cambies sal de curado con nitrito por sal normal.")],
        "de": [("Wie viel Salz pro Kilo Fleisch?", "Zum Würzen vor dem Garen meist 10–15 g pro Kilo (1–1,5 %). Ganzes Geflügel und große Braten brauchen den oberen Wert und Stunden zum Durchziehen; Fisch und Meeresfrüchte weniger und nur Minuten."),
               ("Wie stark sollte eine Lake für Hähnchen sein?", "5–6 % (50–60 g Salz in 940–950 g Wasser) für Teile, 30 Minuten bis 2 Stunden bei 0–4 °C. Ein ganzes Hähnchen 12–24 Stunden; eine Gleichgewichtslake mit 1,5–2 % darf länger liegen, ohne zu versalzen."),
               ("Wie mache ich eine Gleichgewichtslake?", "Wieg Fleisch und Wasser zusammen und nimm den gewünschten Salzgehalt: 1.000 g Fleisch + 1.000 g Wasser bei 2 % = 40 g Salz. Höher geht es nicht, egal wie lange es liegt."),
               ("Ist es egal, welches Salz ich nehme?", "Nach Gewicht ja: 10 g sind 10 g. Nach Volumen nein: ein Löffel Flockensalz wiegt etwa halb so viel wie ein Löffel feines Salz. Salz wiegen und Nitritpökelsalz nie gegen normales Salz tauschen.")],
    },
    "done": {
        "en": [("What core temperature is medium-rare beef?", "54–57 °C after resting. Pull a large joint at about 52–53 °C: the core keeps rising by 4–8 °C while it rests, a steak by 2–3 °C."),
               ("What temperature should chicken be cooked to?", "Usually 75 °C in the core, or a lower temperature held for a set time if your HACCP plan allows it. Check the thickest piece, away from the bone."),
               ("Can pork be served pink?", "Whole-muscle pork is mostly served at 63–68 °C after resting where local rules allow it. Minced pork, sausages and rolled joints need a safe core all the way through."),
               ("What temperature is fish cooked at?", "Most fish is moist at 50–55 °C in the core and flakes at about 60 °C; food-safety rules often ask for 63 °C. Fish served raw or barely cooked must be frozen first against parasites.")],
        "es": [("¿Qué temperatura interior tiene la ternera al punto menos?", "54–57 °C tras el reposo. Saca una pieza grande a unos 52–53 °C: el centro sube 4–8 °C mientras reposa, un filete 2–3 °C."),
               ("¿A qué temperatura se cocina el pollo?", "Normalmente a 75 °C en el centro, o a una temperatura menor mantenida un tiempo fijado si tu plan APPCC lo permite. Mide la pieza más gruesa, lejos del hueso."),
               ("¿Se puede servir el cerdo rosado?", "Las piezas enteras de cerdo se sirven hoy a 63–68 °C tras el reposo donde la normativa local lo permite. La carne picada, las salchichas y las piezas enrolladas necesitan una temperatura segura en todo el interior."),
               ("¿A qué temperatura se cocina el pescado?", "La mayoría de pescados quedan jugosos a 50–55 °C en el centro y se separan en lascas hacia 60 °C; la normativa sanitaria suele pedir 63 °C. El pescado crudo o casi crudo debe congelarse antes por los parásitos.")],
        "de": [("Welche Kerntemperatur hat Rind medium-rare?", "54–57 °C nach dem Ruhen. Einen großen Braten bei etwa 52–53 °C herausnehmen: der Kern steigt beim Ruhen um 4–8 °C, ein Steak um 2–3 °C."),
               ("Auf welche Temperatur gart man Hähnchen?", "Meist auf 75 °C im Kern, oder auf eine niedrigere Temperatur über eine festgelegte Zeit, wenn dein HACCP-Plan das erlaubt. Miss das dickste Stück, nicht am Knochen."),
               ("Darf Schweinefleisch rosa sein?", "Ganze Muskelstücke vom Schwein werden heute meist bei 63–68 °C nach dem Ruhen serviert, wo die örtlichen Regeln es erlauben. Hackfleisch, Würste und Rollbraten brauchen eine sichere Kerntemperatur durch und durch."),
               ("Bei welcher Temperatur ist Fisch gar?", "Die meisten Fische sind bei 50–55 °C im Kern saftig und blättern bei etwa 60 °C; Hygienevorschriften verlangen oft 63 °C. Roh oder fast roh servierter Fisch muss vorher gegen Parasiten gefroren werden.")],
    },
    "lam": {
        "en": [("How many folds does croissant dough need?", "Most bakeries give 3 single folds (27 butter layers) or 1 double and 1 single (12 layers). Fewer layers give a more open honeycomb; past about 50 the layers fuse and the crumb turns bready."),
               ("How much butter goes into croissant dough?", "Usually 25–35 % of the dough base weight, 30 % being common. Puff pastry takes 50–100 %: equal weights of butter and dough base make full puff."),
               ("At what temperature should butter be for laminating?", "About 12–15 °C, with the dough at the same firmness. Rest the dough at 0–4 °C for 20–30 minutes after each fold so the butter stays in sheets."),
               ("What is the difference between a single and a double fold?", "A single (letter) fold folds the sheet in three and triples the butter layers. A double (book) fold folds it in four and multiplies them by four.")],
        "es": [("¿Cuántos pliegues necesita la masa de cruasán?", "La mayoría de obradores dan 3 pliegues sencillos (27 capas de mantequilla) o 1 doble y 1 sencillo (12 capas). Menos capas dan un alveolado más abierto; a partir de unas 50 las capas se funden y la miga queda de pan."),
               ("¿Cuánta mantequilla lleva la masa de cruasán?", "Normalmente un 25–35 % del peso de la masa base, lo más habitual un 30 %. El hojaldre lleva un 50–100 %: el mismo peso de mantequilla que de masa base es hojaldre completo."),
               ("¿A qué temperatura debe estar la mantequilla para laminar?", "A unos 12–15 °C, con la masa igual de firme. Deja reposar la masa a 0–4 °C 20–30 minutos tras cada pliegue para que la mantequilla siga en láminas."),
               ("¿Qué diferencia hay entre un pliegue sencillo y uno doble?", "El pliegue sencillo dobla la lámina en tres y triplica las capas de mantequilla. El doble (pliegue de libro) la dobla en cuatro y las multiplica por cuatro.")],
        "de": [("Wie viele Touren braucht Croissantteig?", "Die meisten Bäckereien geben 3 einfache Touren (27 Butterschichten) oder 1 doppelte und 1 einfache (12 Schichten). Weniger Schichten geben eine offenere Wabe; ab etwa 50 verschmelzen die Schichten und die Krume wird brotig."),
               ("Wie viel Butter kommt in Croissantteig?", "Meist 25–35 % vom Gewicht des Grundteigs, üblich sind 30 %. Blätterteig nimmt 50–100 %: bei gleich viel Butter wie Grundteig spricht man von vollem Blätterteig."),
               ("Welche Temperatur sollte die Butter zum Tourieren haben?", "Etwa 12–15 °C, der Teig gleich fest. Lass den Teig nach jeder Tour 20–30 Minuten bei 0–4 °C ruhen, damit die Butter in Schichten bleibt."),
               ("Was ist der Unterschied zwischen einfacher und doppelter Tour?", "Die einfache Tour legt den Teig in drei Lagen und verdreifacht die Butterschichten. Die doppelte Tour (Buchtour) legt ihn in vier und vervierfacht sie.")],
    },
    "bak": {
        "en": [("How do I calculate baker's percentage?", "Divide each ingredient by the total flour weight and multiply by 100. With 1,000 g flour, 700 g water is 70 %, 20 g salt 2 %, 10 g fresh yeast 1 %."),
               ("What hydration should bread dough have?", "Lean bread doughs sit at 60–72 %, ciabatta and focaccia at 75–85 %, bagels at 55–58 %. Higher hydration gives a more open crumb and a stickier dough."),
               ("How do I convert fresh yeast to dry yeast?", "Instant dry yeast is about a third of the fresh yeast weight, active dry about 40–50 %. 30 g fresh yeast ≈ 10 g instant."),
               ("Do eggs and milk count in the hydration?", "Yes, by their water: milk is about 87 % water and whole egg about 75 %. The calculator counts them that way, so brioche shows a real hydration.")],
        "es": [("¿Cómo se calcula el porcentaje del panadero?", "Divide cada ingrediente entre el peso total de harina y multiplica por 100. Con 1.000 g de harina, 700 g de agua son un 70 %, 20 g de sal un 2 % y 10 g de levadura fresca un 1 %."),
               ("¿Qué hidratación debe tener una masa de pan?", "Las masas de pan sencillas van al 60–72 %, chapata y focaccia al 75–85 %, el bagel al 55–58 %. Más hidratación da una miga más abierta y una masa más pegajosa."),
               ("¿Cómo paso de levadura fresca a seca?", "La levadura seca instantánea es más o menos un tercio del peso de la fresca, la seca activa un 40–50 %. 30 g de fresca ≈ 10 g de instantánea."),
               ("¿El huevo y la leche cuentan en la hidratación?", "Sí, por su agua: la leche tiene un 87 % de agua y el huevo entero un 75 %. La calculadora los cuenta así, por eso un brioche muestra su hidratación real.")],
        "de": [("Wie berechne ich Bäckerprozente?", "Teile jede Zutat durch das gesamte Mehlgewicht und multipliziere mit 100. Bei 1.000 g Mehl sind 700 g Wasser 70 %, 20 g Salz 2 % und 10 g Frischhefe 1 %."),
               ("Welche Hydration sollte Brotteig haben?", "Einfache Brotteige liegen bei 60–72 %, Ciabatta und Focaccia bei 75–85 %, Bagels bei 55–58 %. Mehr Wasser gibt eine offenere Krume und einen klebrigeren Teig."),
               ("Wie rechne ich Frischhefe in Trockenhefe um?", "Instant-Trockenhefe ist etwa ein Drittel des Frischhefegewichts, aktive Trockenhefe etwa 40–50 %. 30 g Frischhefe ≈ 10 g Instanthefe."),
               ("Zählen Ei und Milch zur Hydration?", "Ja, mit ihrem Wasser: Milch hat etwa 87 % Wasser, Vollei etwa 75 %. Der Rechner zählt sie so, deshalb zeigt eine Brioche ihre echte Hydration.")],
    },
    "cool": {
        "en": [("How fast must cooked food be cooled?", "It depends on the rule you work to: the US Food Code asks for 57 → 21 °C in 2 hours and 5 °C within 6 hours, UK cook-chill 0–3 °C within 90 minutes, many EU plans 63 → 10 °C in 2 hours. Your HACCP plan decides."),
               ("Can I put hot food straight into the fridge?", "Not a large batch: it warms everything around it and still cools too slowly. Use a blast chiller, an ice bath or ice wands, then move it to the fridge at 0–4 °C."),
               ("Why should pans be 5 cm deep for cooling?", "Heat leaves through the surface. 8 litres of braise in one pot can take 10 hours to cool; the same in four GN 1/1 pans 5 cm deep takes under 90 minutes in a blast chiller."),
               ("What do I do if a batch misses the cooling limit?", "Reheat it to 75 °C core and cool it again faster, or throw it away, as your plan says. Write the readings and the action in the cooling log.")],
        "es": [("¿Con qué rapidez hay que enfriar la comida cocinada?", "Depende de la norma con la que trabajes: el US Food Code pide de 57 a 21 °C en 2 horas y 5 °C en 6 horas, el cook-chill del Reino Unido 0–3 °C en 90 minutos, muchos planes de la UE de 63 a 10 °C en 2 horas. Decide tu plan APPCC."),
               ("¿Puedo meter comida caliente directamente en la cámara?", "Un lote grande no: calienta todo lo de alrededor y aun así se enfría demasiado despacio. Usa abatidor, baño de hielo o barras de hielo y luego pásalo a la cámara a 0–4 °C."),
               ("¿Por qué las bandejas deben tener 5 cm para enfriar?", "El calor sale por la superficie. 8 litros de guiso en una olla pueden tardar 10 horas en enfriarse; lo mismo en cuatro GN 1/1 de 5 cm tarda menos de 90 minutos en el abatidor."),
               ("¿Qué hago si un lote no cumple el límite de enfriamiento?", "Regenéralo a 75 °C en el centro y vuelve a enfriarlo más rápido, o deséchalo, según diga tu plan. Anota las lecturas y la medida en el registro de enfriamiento.")],
        "de": [("Wie schnell muss gegartes Essen abgekühlt werden?", "Das hängt von deiner Regel ab: der US Food Code verlangt 57 → 21 °C in 2 Stunden und 5 °C in 6 Stunden, Cook & Chill in Großbritannien 0–3 °C in 90 Minuten, viele EU-Pläne 63 → 10 °C in 2 Stunden. Dein HACCP-Plan entscheidet."),
               ("Darf heißes Essen direkt in den Kühlraum?", "Eine große Menge nicht: sie wärmt alles daneben und kühlt trotzdem zu langsam. Nimm Schockkühler, Eisbad oder Kühlstäbe und stell es danach bei 0–4 °C in den Kühlraum."),
               ("Warum sollen Behälter zum Abkühlen 5 cm tief sein?", "Die Wärme geht über die Oberfläche. 8 Liter Schmorgericht in einem Topf brauchen bis zu 10 Stunden; dieselbe Menge in vier GN 1/1 mit 5 cm Höhe unter 90 Minuten im Schockkühler."),
               ("Was mache ich, wenn eine Charge die Grenze verpasst?", "Auf 75 °C Kerntemperatur erhitzen und schneller wieder abkühlen, oder entsorgen, wie es dein Plan sagt. Messwerte und Maßnahme ins Abkühlprotokoll schreiben.")],
    },
}

GUIDE_ADD = {
    "conv": {
        "en": [("Weigh, do not measure", [
                   "A cup is a volume, and dry ingredients pack differently every time: a cup of flour weighs 120–145 g depending on how it was filled. For a recipe you will repeat or scale, convert the cups once, write grams on the tech card and weigh from then on.",
                   "Liquids are the exception. Water, stock and wine weigh about 1 g per ml, milk and cream a little more, oil about 0.92 g. The density list in the converter covers the usual kitchen ingredients.",
               ]),
               ("Oven temperatures", [
                   "American recipes give °F for a conventional oven. Convert to °C, then take about 20 °C off for a fan or combi oven in dry heat. 350 °F is 177 °C, so about 160 °C with fan.",
               ])],
        "es": [("Pesa, no midas", [
                   "Una taza es un volumen y los ingredientes secos se compactan distinto cada vez: una taza de harina pesa 120–145 g según cómo se llene. Para una receta que vas a repetir o escalar, convierte las tazas una vez, escribe gramos en la ficha y pesa a partir de ahí.",
                   "Los líquidos son la excepción. El agua, el fondo y el vino pesan alrededor de 1 g por ml, la leche y la nata algo más, el aceite unos 0,92 g. La lista de densidades del conversor recoge los ingredientes habituales de cocina.",
               ]),
               ("Temperaturas de horno", [
                   "Las recetas americanas dan °F para horno convencional. Pásalas a °C y resta unos 20 °C para un horno con ventilador o un horno mixto en seco. 350 °F son 177 °C, así que unos 160 °C con ventilador.",
               ])],
        "de": [("Wiegen statt messen", [
                   "Ein Cup ist ein Volumen, und trockene Zutaten verdichten sich jedes Mal anders: ein Cup Mehl wiegt je nach Befüllen 120–145 g. Für ein Rezept, das du wiederholst oder hochrechnest, rechne die Cups einmal um, schreib Gramm in die Rezeptur und wieg ab dann.",
                   "Flüssigkeiten sind die Ausnahme. Wasser, Fond und Wein wiegen etwa 1 g pro ml, Milch und Sahne etwas mehr, Öl etwa 0,92 g. Die Dichteliste im Rechner deckt die üblichen Küchenzutaten ab.",
               ]),
               ("Ofentemperaturen", [
                   "Amerikanische Rezepte geben °F für Ober- und Unterhitze an. In °C umrechnen und für Umluft oder Kombidämpfer mit trockener Hitze etwa 20 °C abziehen. 350 °F sind 177 °C, also etwa 160 °C Umluft.",
               ])],
    },
    "pans": {
        "en": [("Area and depth", [
                   "Gastronorm pans share one system: every size is a fraction of the GN 1/1, 530 × 325 mm. The usable inside area is smaller than the outside size because of the rim, which is why the calculator works with inside areas.",
                   "Quantity follows area × depth. A recipe for one GN 1/1 at 65 mm fills about two GN 1/2 at the same depth, or one GN 1/1 at 40 mm with a third left over.",
               ]),
               ("Write the pan on the tech card", [
                   "A card that says \"one tray\" gives a different portion count in every kitchen. Write the pan size, the depth and the number of portions it cuts into, and the oven time for that pan. Every Toquebook card that is baked in a tray says which pan it was written for.",
               ])],
        "es": [("Superficie y altura", [
                   "Las bandejas gastronorm comparten un sistema: cada medida es una fracción de la GN 1/1, de 530 × 325 mm. La superficie útil interior es menor que la medida exterior por el borde, por eso la calculadora trabaja con superficies interiores.",
                   "La cantidad sigue a superficie × altura. Una receta para una GN 1/1 de 65 mm llena unas dos GN 1/2 de la misma altura, o una GN 1/1 de 40 mm y sobra un tercio.",
               ]),
               ("Escribe la bandeja en la ficha", [
                   "Una ficha que dice «una bandeja» da otro número de raciones en cada cocina. Escribe la medida, la altura, las raciones que salen y el tiempo de horno para esa bandeja. Cada ficha de Toquebook que se hornea en bandeja indica para qué bandeja está escrita.",
               ])],
        "de": [("Fläche und Höhe", [
                   "Gastronorm-Behälter folgen einem System: jede Größe ist ein Bruchteil von GN 1/1 mit 530 × 325 mm. Die nutzbare Innenfläche ist wegen des Rands kleiner als das Außenmaß, deshalb rechnet der Rechner mit Innenflächen.",
                   "Die Menge folgt Fläche × Höhe. Ein Rezept für einen GN 1/1 mit 65 mm füllt etwa zwei GN 1/2 gleicher Höhe, oder einen GN 1/1 mit 40 mm, und ein Drittel bleibt übrig.",
               ]),
               ("Den Behälter in die Rezeptur schreiben", [
                   "Eine Rezeptur mit „ein Blech“ ergibt in jeder Küche eine andere Portionszahl. Schreib Behältergröße, Höhe, die Zahl der Portionen und die Garzeit für diesen Behälter dazu. Jede Toquebook-Rezeptur, die im Behälter gegart wird, sagt, für welchen sie geschrieben ist.",
               ])],
    },
}


def table_html(head, cols, rows, e):
    th = "".join(f"<th>{e(c)}</th>" for c in cols)
    trs = "".join("<tr>" + "".join(f"<td>{e(str(c))}</td>" for c in r) + "</tr>" for r in rows)
    return f'<section class="guide"><h2>{e(head)}</h2><div class="tw"><table class="rt"><thead><tr>{th}</tr></thead><tbody>{trs}</tbody></table></div></section>'


def faq_html(key, lang, e):
    qs = FAQ.get(key, {}).get(lang)
    if not qs: return ""
    return f'<section class="guide faq"><h2>{H["faq"][lang]}</h2>' + "".join(f"<h3>{e(q)}</h3><p>{e(a)}</p>" for q, a in qs) + "</section>"


def faq_ld(key, lang):
    qs = FAQ.get(key, {}).get(lang)
    if not qs: return None
    return {"@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in qs]}
