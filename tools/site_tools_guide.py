"""How-to text under the kitchen calculators of toquebook.app (EN, ES, DE).

15.12: the calculator pages had ~250 words, and Google ranked them around position 60-70 for the very
searches they answer ("food cost calculator", "escandallo de un plato", "Garverlust berechnen",
"Pökellake Rechner"). Each page now explains the formula with a worked example in grams and euros,
the numbers kitchens use, and the usual mistakes. Written for cooks, not for search engines: every
number here is one a working kitchen would recognise. site_extra.build() puts GUIDE[key][lang] under
the calculator and links the article on the same subject.

Format: GUIDE[key][lang] = [(heading, [paragraph, ...]), ...]. Plain text, no HTML.
"""

GUIDE = {
    "cost": {
        "en": [
            ("The formula", [
                "Food cost % = portion cost ÷ net selling price × 100. Net means without VAT: the tax is not the kitchen's money.",
                "Menu price = portion cost ÷ target food cost %, then add VAT and round up. The calculator above does both directions: from cost to price, and from a printed price back to its food cost.",
            ]),
            ("A worked example", [
                "Braised beef cheek for 40 portions. As-bought cost of the whole batch: beef cheeks 9.6 kg at €11.50/kg = €110.40, vegetables, wine and stock €38.20, garnish and sauce €27.40. Batch cost €176.00, so one portion costs €4.40.",
                "With a 30 % target the net price is €4.40 ÷ 0.30 = €14.67. At 10 % VAT the guest pays €16.13, and the menu says €16.50. Check it back: €16.50 with VAT is €15.00 net, food cost 29.3 %. On target.",
            ]),
            ("Targets kitchens use", [
                "À la carte restaurants usually plan 25–35 % food cost for the whole menu. Fine dining with expensive produce often runs 30–38 %; pizza, pasta and breakfast 18–25 %. Banquets and buffets plan 25–30 %, because numbers are confirmed in advance and waste is lower.",
                "Not every dish needs to hit the target. A steak at 40 % can sit next to a soup at 15 %: what counts is the mix you actually sell.",
            ]),
            ("Mistakes that make the number lie", [
                "Costing net weights at as-bought prices. If whole salmon costs €12/kg and gives 55 % skinless fillet, the fillet costs €21.82/kg. Use the trim loss calculator first.",
                "Forgetting the small things: frying oil, butter for basting, salt, herbs, bread and butter on the table. Many chefs add 2–5 % to the portion cost to cover them.",
                "Comparing gross profit with VAT included, and re-costing once a year. Re-cost when a supplier price list changes, and weigh real portions at the pass: 20 g extra of a €40/kg protein is €0.80 on every plate.",
            ]),
        ],
        "es": [
            ("La fórmula", [
                "Food cost % = coste por ración ÷ precio de venta sin IVA × 100. Sin IVA, porque el impuesto no es dinero de la cocina.",
                "Precio de carta = coste por ración ÷ % de food cost objetivo; después se suma el IVA y se redondea hacia arriba. La calculadora hace las dos cosas: del coste al precio y de un precio impreso a su food cost.",
            ]),
            ("Un escandallo de ejemplo", [
                "Carrillera de ternera braseada para 40 raciones. Coste de compra del lote: carrilleras 9,6 kg a 11,50 €/kg = 110,40 €, verduras, vino y fondo 38,20 €, guarnición y salsa 27,40 €. El lote cuesta 176,00 €, así que una ración cuesta 4,40 €.",
                "Con un objetivo del 30 %, el precio sin IVA es 4,40 € ÷ 0,30 = 14,67 €. Con un 10 % de IVA el cliente paga 16,13 € y la carta pone 16,50 €. Comprobación: 16,50 € con IVA son 15,00 € sin IVA, food cost del 29,3 %. Dentro del objetivo.",
            ]),
            ("Objetivos habituales", [
                "Los restaurantes a la carta suelen planificar un 25–35 % de food cost para toda la carta. La alta cocina con producto caro llega al 30–38 %; pizza, pasta y desayunos al 18–25 %. Banquetes y bufés trabajan con un 25–30 %, porque los cubiertos se confirman antes y hay menos desperdicio.",
                "No todos los platos tienen que cumplir el objetivo. Un chuletón al 40 % convive con una crema al 15 %: lo que cuenta es la mezcla que realmente vendes.",
            ]),
            ("Errores que falsean el escandallo", [
                "Valorar pesos netos con precios de compra. Si el salmón entero cuesta 12 €/kg y rinde un 55 % de lomo sin piel, el lomo cuesta 21,82 €/kg. Usa antes la calculadora de merma.",
                "Olvidar lo pequeño: aceite de fritura, mantequilla para regar, sal, hierbas, el pan y la mantequilla de la mesa. Muchos chefs suman un 2–5 % al coste por ración para cubrirlo.",
                "Comparar el margen con IVA incluido y escandallar una vez al año. Vuelve a calcular cuando cambie la tarifa de un proveedor y pesa raciones reales en el pase: 20 g de más de una proteína a 40 €/kg son 0,80 € en cada plato.",
            ]),
        ],
        "de": [
            ("Die Formel", [
                "Wareneinsatz % = Portionskosten ÷ Nettoverkaufspreis × 100. Netto heißt ohne Mehrwertsteuer: die Steuer ist nicht das Geld der Küche.",
                "Kartenpreis = Portionskosten ÷ Ziel-Wareneinsatz, dann Mehrwertsteuer dazu und aufrunden. Der Rechner oben kann beides: von den Kosten zum Preis und von einem Kartenpreis zurück zum Wareneinsatz.",
            ]),
            ("Ein Rechenbeispiel", [
                "Geschmorte Rinderbäckchen für 40 Portionen. Einkaufswert der ganzen Charge: Bäckchen 9,6 kg zu 11,50 €/kg = 110,40 €, Gemüse, Wein und Fond 38,20 €, Beilage und Sauce 27,40 €. Die Charge kostet 176,00 €, eine Portion also 4,40 €.",
                "Bei 30 % Ziel ist der Nettopreis 4,40 € ÷ 0,30 = 14,67 €. Mit 7 % Mehrwertsteuer zahlt der Gast 15,70 €, auf der Karte stehen 15,90 €. Gegenprobe: 15,90 € brutto sind 14,86 € netto, Wareneinsatz 29,6 %. Im Ziel.",
            ]),
            ("Übliche Zielwerte", [
                "À-la-carte-Restaurants planen meist 25–35 % Wareneinsatz für die ganze Karte. Gehobene Küche mit teuren Produkten liegt oft bei 30–38 %, Pizza, Pasta und Frühstück bei 18–25 %. Bankett und Buffet kalkulieren mit 25–30 %, weil die Gästezahl vorher feststeht und weniger übrig bleibt.",
                "Nicht jedes Gericht muss das Ziel treffen. Ein Steak mit 40 % steht neben einer Suppe mit 15 %: entscheidend ist der Mix, den du wirklich verkaufst.",
            ]),
            ("Fehler, die die Zahl verfälschen", [
                "Nettogewichte mit Einkaufspreisen bewerten. Kostet ganzer Lachs 12 €/kg und ergibt 55 % Filet ohne Haut, kostet das Filet 21,82 €/kg. Erst den Putzverlust-Rechner benutzen.",
                "Die Kleinigkeiten vergessen: Frittieröl, Butter zum Arrosieren, Salz, Kräuter, Brot und Butter am Tisch. Viele Köche schlagen 2–5 % auf die Portionskosten auf.",
                "Rohertrag mit Mehrwertsteuer vergleichen und nur einmal im Jahr kalkulieren. Neu rechnen, wenn sich eine Lieferantenpreisliste ändert, und echte Portionen am Pass wiegen: 20 g zu viel von einem Protein zu 40 €/kg sind 0,80 € auf jedem Teller.",
            ]),
        ],
    },
    "scale": {
        "en": [
            ("How scaling works", [
                "Factor = portions you need ÷ portions the recipe makes. Multiply every ingredient by the factor. A béchamel for 10 portions scaled to 80 is factor 8: 1,000 g milk becomes 8,000 g, 60 g butter becomes 480 g.",
                "Scale in grams, never in cups or spoons. Weights scale cleanly; volumes of flour, sugar and salt do not, because they pack differently in a large scoop. Liquids can go to ml, since 1 ml of water or stock weighs about 1 g.",
            ]),
            ("What does not scale in a straight line", [
                "Salt, spices, chilli and strong herbs: scale them, then hold back 10–15 % on very large batches and adjust at the end. Gelatine and thickeners follow the liquid, but check the set on a cold plate. Baking powder and yeast in big doughs often need slightly less, and a longer, cooler proof.",
                "Reductions and sauces: a wider pan loses more liquid, a deeper one less. Cook to a weight or a consistency, not to the time on the card.",
                "Cooking time does not grow with the weight. Two trays of lasagne in a combi take about as long as one; a 9 kg joint takes much longer than a 3 kg one. Cook to core temperature.",
            ]),
            ("Batch size and equipment", [
                "Check the factor against your kit before you start: a 20-litre mixer bowl takes about 6–8 kg of bread dough, a 60-litre kettle about 50 litres of soup. Split the batch when it does not fit; two batches of factor 4 are safer than one overfilled pot.",
                "Eggs: weigh them. A medium egg is about 50 g without the shell (30 g white, 20 g yolk), so 450 g of egg is 9 eggs in any size you buy.",
            ]),
            ("From one card to a whole event", [
                "For a banquet, scale every card on the menu to the same number of guests, then add up the ingredients into one order list. Every Toquebook tech card has this scaler on its page, and the app builds the order list for you, grouped by supplier section, with trim losses.",
            ]),
        ],
        "es": [
            ("Cómo se escala", [
                "Factor = raciones que necesitas ÷ raciones que da la receta. Multiplica cada ingrediente por el factor. Una bechamel para 10 raciones llevada a 80 tiene factor 8: 1.000 g de leche pasan a 8.000 g y 60 g de mantequilla a 480 g.",
                "Escala en gramos, nunca en tazas ni cucharas. Los pesos escalan limpios; los volúmenes de harina, azúcar o sal no, porque se compactan distinto en un cazo grande. Los líquidos pueden ir en ml: 1 ml de agua o fondo pesa casi 1 g.",
            ]),
            ("Lo que no escala en línea recta", [
                "Sal, especias, guindilla y hierbas fuertes: escálalas y en lotes muy grandes guarda un 10–15 % para rectificar al final. Gelatina y espesantes siguen al líquido, pero comprueba la gelificación en un plato frío. La levadura y el gasificante en masas grandes suelen necesitar algo menos y una fermentación más larga y fresca.",
                "Reducciones y salsas: una olla ancha evapora más, una alta menos. Cocina hasta un peso o una textura, no hasta el tiempo de la ficha.",
                "El tiempo de cocción no crece con el peso. Dos bandejas de lasaña en el horno mixto tardan casi lo mismo que una; una pieza de 9 kg tarda mucho más que una de 3 kg. Cocina por temperatura interior.",
            ]),
            ("Tamaño del lote y maquinaria", [
                "Compara el factor con tu equipo antes de empezar: una amasadora de 20 litros admite unos 6–8 kg de masa de pan, una marmita de 60 litros unos 50 litros de sopa. Si no cabe, divide el lote: dos tandas de factor 4 son más seguras que una olla llena hasta el borde.",
                "Huevos: pésalos. Un huevo mediano pesa unos 50 g sin cáscara (30 g de clara, 20 g de yema), así que 450 g de huevo son 9 huevos, del calibre que compres.",
            ]),
            ("De una ficha a todo un evento", [
                "Para un banquete, escala todas las fichas del menú al mismo número de comensales y suma los ingredientes en una sola lista de pedido. Cada ficha técnica de Toquebook tiene este escalado en su página, y la app hace la lista de pedido por secciones de proveedor, con las mermas.",
            ]),
        ],
        "de": [
            ("So wird umgerechnet", [
                "Faktor = benötigte Portionen ÷ Portionen des Rezepts. Jede Zutat wird mit dem Faktor multipliziert. Eine Béchamel für 10 Portionen auf 80 umgerechnet hat Faktor 8: aus 1.000 g Milch werden 8.000 g, aus 60 g Butter 480 g.",
                "In Gramm umrechnen, nie in Tassen oder Löffeln. Gewichte lassen sich sauber umrechnen, Volumen von Mehl, Zucker und Salz nicht, weil sie in einer großen Kelle anders zusammensacken. Flüssigkeiten gehen in ml: 1 ml Wasser oder Fond wiegt etwa 1 g.",
            ]),
            ("Was nicht linear mitwächst", [
                "Salz, Gewürze, Chili und kräftige Kräuter: umrechnen, bei sehr großen Mengen 10–15 % zurückhalten und am Ende abschmecken. Gelatine und Bindemittel folgen der Flüssigkeit, aber die Bindung auf einem kalten Teller prüfen. Hefe und Backpulver brauchen in großen Teigen oft etwas weniger und eine längere, kühlere Gare.",
                "Reduktionen und Saucen: ein breiter Topf verdampft mehr, ein hoher weniger. Auf Gewicht oder Konsistenz reduzieren, nicht nach der Zeit in der Rezeptur.",
                "Die Garzeit wächst nicht mit dem Gewicht. Zwei Bleche Lasagne im Kombidämpfer brauchen etwa so lange wie eines, ein Braten von 9 kg dagegen viel länger als einer von 3 kg. Nach Kerntemperatur garen.",
            ]),
            ("Chargengröße und Geräte", [
                "Den Faktor vorher mit der Ausstattung abgleichen: ein 20-Liter-Kessel der Knetmaschine fasst etwa 6–8 kg Brotteig, ein 60-Liter-Kippkessel etwa 50 Liter Suppe. Passt es nicht, die Charge teilen: zwei Durchgänge mit Faktor 4 sind sicherer als ein randvoller Topf.",
                "Eier wiegen. Ein Ei Größe M hat ohne Schale etwa 50 g (30 g Eiweiß, 20 g Eigelb), 450 g Ei sind also 9 Eier, egal welche Größe du kaufst.",
            ]),
            ("Von der Rezeptur zur ganzen Veranstaltung", [
                "Für ein Bankett jede Rezeptur des Menüs auf dieselbe Gästezahl umrechnen und die Zutaten zu einer Bestellliste zusammenzählen. Jede Toquebook-Rezeptur hat diesen Umrechner auf ihrer Seite, und die App erstellt die Bestellliste nach Lieferantenbereichen, mit Putzverlust.",
            ]),
        ],
    },
    "trim": {
        "en": [
            ("Gross, net and yield", [
                "Gross is what you buy and pay for. Net is what is left after peeling, trimming, boning or filleting. Yield % = net ÷ gross × 100, and trim loss % = 100 − yield %.",
                "To order: gross = net needed ÷ yield. For 10 kg of peeled carrots with an 18 % loss (82 % yield) you buy 10 ÷ 0.82 = 12.2 kg. For 6 kg of skinless salmon fillet at 55 % yield you buy 10.9 kg of whole fish.",
            ]),
            ("The real price of a net kilo", [
                "Cost per net kg = as-bought price ÷ yield. Whole salmon at €12.00/kg with a 55 % yield costs €21.82 per kilo of fillet. Bought-in fillet at €19.50 is then cheaper, before you count the labour of filleting, and more expensive if you use the bones for stock and the belly for tartare.",
                "Put net prices into the tech card costing. Costing net grams at gross prices is the most common reason a menu's food cost looks better on paper than in the accounts.",
            ]),
            ("Do your own yield test", [
                "The typical values in the calculator are a starting point. Size, season, supplier and the cook change them: a hand-peeled potato loses about 25 %, a machine-peeled one closer to 20 %, and new-season leeks lose less than winter ones.",
                "A yield test takes ten minutes: weigh the product as delivered, prepare it as your card says, weigh the usable part and the trim separately. Do it three times with different deliveries and use the average. Write it down with the date, and repeat when you change supplier.",
            ]),
            ("Trim, then cooking loss", [
                "Trim loss is only the first step for meat and fish. A beef tenderloin loses about 22 % in trimming and then 20–30 % more in the oven. For a cooked weight, divide by both yields: 5 kg of cooked fillet at 78 % trim yield and 75 % cooking yield needs 5 ÷ 0.78 ÷ 0.75 = 8.5 kg as bought. Use the cooking yield calculator for the second step.",
            ]),
        ],
        "es": [
            ("Bruto, neto y rendimiento", [
                "Bruto es lo que compras y pagas. Neto es lo que queda tras pelar, limpiar, deshuesar o filetear. Rendimiento % = neto ÷ bruto × 100, y merma % = 100 − rendimiento %.",
                "Para pedir: bruto = neto necesario ÷ rendimiento. Para 10 kg de zanahoria pelada con un 18 % de merma (82 % de rendimiento) compras 10 ÷ 0,82 = 12,2 kg. Para 6 kg de lomo de salmón sin piel con un 55 % de rendimiento compras 10,9 kg de pescado entero.",
            ]),
            ("El precio real del kilo neto", [
                "Coste del kilo neto = precio de compra ÷ rendimiento. Salmón entero a 12,00 €/kg con un 55 % de rendimiento cuesta 21,82 € por kilo de lomo. El lomo comprado a 19,50 € sale entonces más barato, antes de contar la mano de obra, y más caro si aprovechas la espina para fondo y la ventresca para tartar.",
                "Lleva los precios netos al escandallo de la ficha. Valorar gramos netos a precio bruto es la razón más común de que el food cost de una carta salga mejor en el papel que en la contabilidad.",
            ]),
            ("Haz tu propia prueba de rendimiento", [
                "Los valores típicos de la calculadora son un punto de partida. El calibre, la temporada, el proveedor y el cocinero los cambian: una patata pelada a mano pierde un 25 %, una pelada a máquina cerca del 20 %, y el puerro de temporada pierde menos que el de invierno.",
                "Una prueba de rendimiento lleva diez minutos: pesa el producto tal como llega, prepáralo como dice la ficha, pesa por separado la parte útil y la merma. Repítelo tres veces con entregas distintas y usa la media. Anótalo con la fecha y repítelo al cambiar de proveedor.",
            ]),
            ("Merma y después pérdida por cocción", [
                "En carne y pescado la merma es solo el primer paso. Un solomillo de ternera pierde un 22 % al limpiarlo y otro 20–30 % en el horno. Para un peso cocinado, divide por los dos rendimientos: 5 kg de solomillo asado con un 78 % de rendimiento en limpieza y un 75 % en cocción necesitan 5 ÷ 0,78 ÷ 0,75 = 8,5 kg de compra. Usa la calculadora de rendimiento para el segundo paso.",
            ]),
        ],
        "de": [
            ("Brutto, netto und Ausbeute", [
                "Brutto ist, was du einkaufst und bezahlst. Netto ist, was nach Schälen, Putzen, Auslösen oder Filetieren bleibt. Ausbeute % = netto ÷ brutto × 100, Putzverlust % = 100 − Ausbeute %.",
                "Zum Bestellen: brutto = benötigtes Netto ÷ Ausbeute. Für 10 kg geschälte Karotten mit 18 % Verlust (82 % Ausbeute) kaufst du 10 ÷ 0,82 = 12,2 kg. Für 6 kg Lachsfilet ohne Haut bei 55 % Ausbeute kaufst du 10,9 kg ganzen Fisch.",
            ]),
            ("Der echte Preis eines Netto-Kilos", [
                "Kosten pro Netto-kg = Einkaufspreis ÷ Ausbeute. Ganzer Lachs zu 12,00 €/kg mit 55 % Ausbeute kostet 21,82 € pro Kilo Filet. Fertiges Filet zu 19,50 € ist dann günstiger, noch ohne die Arbeitszeit, und teurer, wenn du Gräten für Fond und Bauch für Tatar verwendest.",
                "Nettopreise in die Kalkulation der Rezeptur übernehmen. Netto-Gramm zu Bruttopreisen zu rechnen ist der häufigste Grund, warum der Wareneinsatz auf dem Papier besser aussieht als in der Buchhaltung.",
            ]),
            ("Den eigenen Ausbeutetest machen", [
                "Die typischen Werte im Rechner sind ein Ausgangspunkt. Größe, Saison, Lieferant und Koch verändern sie: eine von Hand geschälte Kartoffel verliert etwa 25 %, eine maschinell geschälte eher 20 %, junger Lauch weniger als Winterlauch.",
                "Ein Ausbeutetest dauert zehn Minuten: Ware wie geliefert wiegen, wie in der Rezeptur vorbereiten, verwertbaren Teil und Abschnitte getrennt wiegen. Dreimal mit verschiedenen Lieferungen wiederholen und den Durchschnitt nehmen. Mit Datum notieren und beim Lieferantenwechsel neu messen.",
            ]),
            ("Erst Putzverlust, dann Garverlust", [
                "Bei Fleisch und Fisch ist der Putzverlust nur der erste Schritt. Ein Rinderfilet verliert beim Parieren etwa 22 % und im Ofen noch einmal 20–30 %. Für ein Gargewicht durch beide Ausbeuten teilen: 5 kg gegartes Filet bei 78 % Putzausbeute und 75 % Garausbeute brauchen 5 ÷ 0,78 ÷ 0,75 = 8,5 kg Einkaufsware. Für den zweiten Schritt den Garverlust-Rechner nutzen.",
            ]),
        ],
    },
    "yield": {
        "en": [
            ("Why meat and fish lose weight", [
                "Heat makes muscle proteins contract and squeeze out water; fat renders into the pan. The higher the core temperature and the longer the cook, the more weight goes. A beef joint roasted to 55 °C keeps far more than one braised for four hours.",
                "Cooking yield % = cooked weight ÷ raw weight × 100. Cooking loss % = 100 − yield.",
            ]),
            ("From the cooked weight you serve to the raw weight you buy", [
                "Raw = cooked ÷ yield. For 120 portions of roast beef at 75 g cooked you need 9 kg cooked; at a 70 % roasting yield that is 9 ÷ 0.70 = 12.9 kg of trimmed raw beef. If the joint also loses 10 % in trimming, buy 12.9 ÷ 0.90 = 14.3 kg.",
                "Sous-vide gives the highest yields, often 85–90 % for beef at 56–58 °C, because nothing evaporates and the temperature stays low. Braising gives the lowest, often 55–65 %, but the liquid becomes the sauce.",
            ]),
            ("What changes the number", [
                "The cut and its fat: a rolled pork belly loses much more than a trimmed loin. The core temperature you pull at. Oven humidity: a combi with steam loses less than a dry convection oven. Resting and holding: meat held hot for two hours keeps losing juice.",
                "Slicing matters too. A joint cut cold on a slicer gives more even portions and less waste than one carved hot at the buffet.",
            ]),
            ("Measure your own", [
                "Weigh the raw trimmed meat, cook it as your card says, rest it, and weigh it again before slicing. Note the method, oven setting and core temperature with the result. Three tests give a number you can plan a banquet with; the averages in the calculator are only the start.",
            ]),
        ],
        "es": [
            ("Por qué la carne y el pescado pierden peso", [
                "El calor contrae las proteínas del músculo y expulsa agua; la grasa se funde. Cuanto más alta la temperatura interior y más larga la cocción, más peso se pierde. Una pieza de ternera asada a 55 °C conserva mucho más que una braseada cuatro horas.",
                "Rendimiento de cocción % = peso cocinado ÷ peso crudo × 100. Pérdida por cocción % = 100 − rendimiento.",
            ]),
            ("Del peso cocinado que sirves al peso crudo que compras", [
                "Crudo = cocinado ÷ rendimiento. Para 120 raciones de rosbif de 75 g cocinado necesitas 9 kg cocinados; con un 70 % de rendimiento en el asado son 9 ÷ 0,70 = 12,9 kg de ternera limpia en crudo. Si la pieza pierde además un 10 % al limpiarla, compra 12,9 ÷ 0,90 = 14,3 kg.",
                "El sous-vide da los rendimientos más altos, a menudo un 85–90 % en ternera a 56–58 °C, porque no hay evaporación y la temperatura es baja. El braseado da los más bajos, a menudo un 55–65 %, pero el líquido se convierte en la salsa.",
            ]),
            ("Lo que cambia la cifra", [
                "La pieza y su grasa: una panceta enrollada pierde mucho más que un lomo limpio. La temperatura interior a la que sacas. La humedad del horno: un mixto con vapor pierde menos que un horno de convección seco. El reposo y el mantenimiento: una carne mantenida en caliente dos horas sigue perdiendo jugo.",
                "El corte también cuenta. Una pieza cortada en frío con cortafiambres da raciones más regulares y menos desperdicio que una trinchada en caliente en el bufé.",
            ]),
            ("Mide el tuyo", [
                "Pesa la carne limpia en crudo, cocínala como dice la ficha, déjala reposar y pésala otra vez antes de cortar. Anota el método, el programa del horno y la temperatura interior con el resultado. Tres pruebas dan una cifra con la que planificar un banquete; las medias de la calculadora son solo el comienzo.",
            ]),
        ],
        "de": [
            ("Warum Fleisch und Fisch Gewicht verlieren", [
                "Hitze lässt die Muskeleiweiße schrumpfen und presst Wasser heraus, Fett schmilzt aus. Je höher die Kerntemperatur und je länger die Garzeit, desto größer der Garverlust. Ein Rinderbraten bis 55 °C Kern behält viel mehr Gewicht als ein vier Stunden geschmortes Stück.",
                "Garausbeute % = Gargewicht ÷ Rohgewicht × 100. Garverlust % = 100 − Garausbeute.",
            ]),
            ("Garverlust berechnen: vom Gargewicht zum Rohgewicht", [
                "Roh = gegart ÷ Ausbeute. Für 120 Portionen Roastbeef zu 75 g gegart brauchst du 9 kg gegart; bei 70 % Bratausbeute sind das 9 ÷ 0,70 = 12,9 kg pariertes Rohfleisch. Verliert das Stück beim Parieren noch 10 %, kaufst du 12,9 ÷ 0,90 = 14,3 kg.",
                "Sous-vide bringt die höchsten Ausbeuten, bei Rind mit 56–58 °C oft 85–90 %, weil nichts verdampft und die Temperatur niedrig bleibt. Schmoren bringt die niedrigsten, oft 55–65 %, aber die Flüssigkeit wird zur Sauce.",
            ]),
            ("Was die Zahl verändert", [
                "Das Teilstück und sein Fett: ein gerollter Schweinebauch verliert viel mehr als ein parierter Rücken. Die Kerntemperatur, bei der du herausnimmst. Die Feuchte im Ofen: ein Kombidämpfer mit Dampf verliert weniger als ein trockener Heißluftofen. Ruhen und Warmhalten: zwei Stunden warmgehaltenes Fleisch verliert weiter Saft.",
                "Auch das Schneiden zählt. Ein kalt an der Aufschnittmaschine geschnittener Braten gibt gleichmäßigere Portionen und weniger Abfall als ein warm am Buffet tranchierter.",
            ]),
            ("Selbst messen", [
                "Pariertes Rohfleisch wiegen, nach Rezeptur garen, ruhen lassen und vor dem Schneiden wieder wiegen. Methode, Ofenprogramm und Kerntemperatur mit dem Ergebnis notieren. Drei Tests geben eine Zahl, mit der du ein Bankett planen kannst; die Durchschnittswerte im Rechner sind nur der Anfang.",
            ]),
        ],
    },
    "salt": {
        "en": [
            ("Salt as a percentage of the weight", [
                "Professional kitchens write salt as a percentage of the food's weight, so a recipe works for 1 kg or 40 kg. 1.5 % on 2,000 g of chicken thighs is 30 g of salt. Most seasoned food lands at 0.8–1.2 % salt in the finished dish; dry-salting before cooking usually uses 1–2 %.",
            ]),
            ("Dry salting and dry cures", [
                "For a dry brine before roasting, rub 1–1.5 % salt into the meat and leave it uncovered in the fridge at 0–4 °C for 12–48 hours. For gravlax and other short fish cures, a salt and sugar mix of about 3–6 % of the fillet weight for 24–48 hours at 0–4 °C.",
                "Fish to be eaten raw or lightly cured needs a parasite step first: frozen at −20 °C for at least 24 hours, or bought already treated. The cure does not kill parasites.",
            ]),
            ("Wet brines: two ways to calculate", [
                "Brine strength = salt ÷ (water + salt) × 100. A 5 % brine is 50 g salt in 950 g water. Quick brines of 5–8 % work in hours: chicken pieces about 2–4 hours, a whole bird 12–24 hours, pork chops 2–6 hours, all at 0–4 °C.",
                "An equilibrium brine never over-salts: weigh the meat and the water together and use the final salt level you want. 1,000 g pork plus 1,000 g water at 2 % = 40 g salt. Leave it long enough to even out (a 3 cm chop about 2 days); it cannot go past 2 %.",
            ]),
            ("Curing salt and safety", [
                "Nitrite curing salt (in German Nitritpökelsalz) is sold ready-mixed with a small, fixed amount of nitrite. Use it by weight instead of ordinary salt, exactly as the producer's sheet and your local rules say, never as an extra on top, and keep it labelled and apart from table salt.",
                "Brine meat in food-grade containers, fully covered, at 0–4 °C, and throw the brine away after use. Rinse and dry the product before cooking or smoking so it browns and the surface salt does not burn.",
            ]),
        ],
        "es": [
            ("La sal como porcentaje del peso", [
                "En cocina profesional la sal se escribe como porcentaje del peso del alimento, así la receta vale para 1 kg o para 40 kg. Un 1,5 % sobre 2.000 g de contramuslos son 30 g de sal. La mayoría de los platos terminados quedan en un 0,8–1,2 % de sal; el salado en seco antes de cocinar suele ir al 1–2 %.",
            ]),
            ("Salado en seco y curados", [
                "Para una salmuera seca antes de asar, frota la carne con un 1–1,5 % de sal y déjala sin tapar en la cámara a 0–4 °C entre 12 y 48 horas. Para gravlax y otros curados cortos de pescado, una mezcla de sal y azúcar de un 3–6 % del peso del lomo durante 24–48 horas a 0–4 °C.",
                "El pescado que se va a comer crudo o poco curado necesita antes el paso contra parásitos: congelado a −20 °C al menos 24 horas, o comprado ya tratado. El curado no mata los parásitos.",
            ]),
            ("Salmueras: dos formas de calcular", [
                "Concentración = sal ÷ (agua + sal) × 100. Una salmuera al 5 % son 50 g de sal en 950 g de agua. Las salmueras rápidas del 5–8 % trabajan en horas: piezas de pollo unas 2–4 horas, un ave entera 12–24 horas, chuletas de cerdo 2–6 horas, siempre a 0–4 °C.",
                "Una salmuera de equilibrio nunca sala de más: pesa juntos la carne y el agua y aplica el nivel final de sal que quieres. 1.000 g de cerdo más 1.000 g de agua al 2 % = 40 g de sal. Déjala el tiempo suficiente para igualarse (una chuleta de 3 cm unos 2 días); nunca pasará del 2 %.",
            ]),
            ("Sal nitrificada y seguridad", [
                "La sal nitrificada se vende ya mezclada con una cantidad pequeña y fija de nitrito. Úsala al peso en lugar de la sal normal, exactamente como indica la ficha del fabricante y la normativa local, nunca como extra, y guárdala etiquetada y separada de la sal común.",
                "Sala en recipientes aptos para alimentos, con la pieza cubierta, a 0–4 °C, y tira la salmuera después de usarla. Enjuaga y seca el producto antes de cocinarlo o ahumarlo, para que se dore y la sal de la superficie no se queme.",
            ]),
        ],
        "de": [
            ("Salz in Prozent vom Gewicht", [
                "In der Profiküche steht Salz als Prozent vom Gewicht des Lebensmittels, so passt die Rezeptur für 1 kg wie für 40 kg. 1,5 % auf 2.000 g Hähnchenschenkel sind 30 g Salz. Die meisten fertigen Gerichte liegen bei 0,8–1,2 % Salz, Trockensalzen vor dem Garen meist bei 1–2 %.",
            ]),
            ("Trockensalzen und Trockenpökeln", [
                "Zum Trockensalzen vor dem Braten 1–1,5 % Salz einreiben und offen bei 0–4 °C 12–48 Stunden im Kühlhaus ruhen lassen. Für Graved Lachs und andere kurze Fischbeizen etwa 3–6 % Salz-Zucker-Mischung vom Filetgewicht, 24–48 Stunden bei 0–4 °C.",
                "Fisch, der roh oder nur leicht gebeizt gegessen wird, braucht vorher den Parasitenschritt: mindestens 24 Stunden bei −20 °C gefroren oder bereits behandelt gekauft. Die Beize tötet keine Parasiten.",
            ]),
            ("Lake und Pökellake: zwei Rechenwege", [
                "Lakestärke = Salz ÷ (Wasser + Salz) × 100. Eine 5-%-Lake sind 50 g Salz in 950 g Wasser. Schnelle Laken mit 5–8 % wirken in Stunden: Hähnchenteile etwa 2–4 Stunden, ein ganzes Huhn 12–24 Stunden, Schweinekoteletts 2–6 Stunden, immer bei 0–4 °C.",
                "Eine Gleichgewichtslake versalzt nie: Fleisch und Wasser zusammen wiegen und den gewünschten Endsalzgehalt nehmen. 1.000 g Schwein plus 1.000 g Wasser bei 2 % = 40 g Salz. Lange genug liegen lassen, bis es sich ausgleicht (ein 3 cm dickes Kotelett etwa 2 Tage); über 2 % kommt es nie.",
            ]),
            ("Nitritpökelsalz und Sicherheit", [
                "Nitritpökelsalz wird fertig gemischt mit einer kleinen, festen Menge Nitrit verkauft. Es ersetzt normales Salz nach Gewicht, genau nach Datenblatt des Herstellers und den geltenden Vorschriften, nie zusätzlich, und wird beschriftet und getrennt vom Speisesalz gelagert.",
                "In lebensmittelechten Behältern pökeln, das Fleisch ganz bedeckt, bei 0–4 °C, und die Lake nach Gebrauch wegschütten. Vor dem Garen oder Räuchern abspülen und trocknen, damit es bräunt und das Salz an der Oberfläche nicht verbrennt.",
            ]),
        ],
    },
    "done": {
        "en": [
            ("Pull before the target", [
                "A large joint keeps cooking after it leaves the oven: the core rises by about 2–3 °C in a steak and 4–8 °C in a big roast while it rests. Pull beef for medium-rare at about 52–53 °C, rest it, and it reaches 55–57 °C. Thin cuts and fish carry over less.",
            ]),
            ("Probe it right", [
                "Push the probe into the thickest part, away from bone and fat, and read the lowest number as you pull it slowly back. For a tray of chicken thighs, check three pieces, the biggest ones. Clean and disinfect the probe between raw and cooked food, and check it in iced water (0 °C) and boiling water (about 100 °C at sea level) every month.",
            ]),
            ("Doneness and safety are two different things", [
                "Whole muscle beef and lamb can be served rare because bacteria sit on the surface, which the searing heats. Minced meat, poultry, stuffed meat and rolled joints carry bacteria inside, so they need a safe core: poultry is usually cooked to 75 °C, or held at a lower core for a set time, as your HACCP plan says.",
                "Pork today is mostly served at 63–68 °C after a rest where local rules allow it. For guests in risk groups (children, pregnant women, the elderly) follow the stricter temperatures in your plan.",
            ]),
            ("Write it on the tech card", [
                "A card that says \"roast until done\" gives a different dish with every cook. Write the oven setting, the pull temperature, the rest time and the final core. Every Toquebook tech card for meat and fish has these numbers in its method, and cook mode in the app shows them step by step.",
            ]),
        ],
        "es": [
            ("Saca antes del punto", [
                "Una pieza grande sigue cocinándose fuera del horno: el interior sube unos 2–3 °C en un filete y 4–8 °C en un asado grande mientras reposa. Saca la ternera para un punto menos a unos 52–53 °C, déjala reposar y llegará a 55–57 °C. Los cortes finos y el pescado suben menos.",
            ]),
            ("Pincha bien la sonda", [
                "Clava la sonda en la parte más gruesa, lejos del hueso y la grasa, y lee el valor más bajo mientras la retiras despacio. En una bandeja de contramuslos, comprueba tres piezas, las más grandes. Limpia y desinfecta la sonda entre crudo y cocinado, y compruébala cada mes en agua con hielo (0 °C) y agua hirviendo (unos 100 °C a nivel del mar).",
            ]),
            ("El punto y la seguridad son cosas distintas", [
                "La ternera y el cordero en pieza entera pueden servirse poco hechos porque las bacterias están en la superficie, que el marcado calienta. La carne picada, las aves, las piezas rellenas y enrolladas tienen bacterias dentro y necesitan una temperatura interior segura: las aves se cocinan normalmente a 75 °C, o a menos durante un tiempo fijado, según tu plan APPCC.",
                "El cerdo hoy se sirve casi siempre a 63–68 °C tras el reposo, donde la normativa local lo permite. Para grupos de riesgo (niños, embarazadas, personas mayores) sigue las temperaturas más estrictas de tu plan.",
            ]),
            ("Escríbelo en la ficha técnica", [
                "Una ficha que dice \"asar hasta que esté hecho\" da un plato distinto con cada cocinero. Escribe el programa del horno, la temperatura a la que sacas, el reposo y la temperatura final. Cada ficha técnica de carne y pescado de Toquebook lleva estas cifras en la elaboración, y el modo cocina de la app las muestra paso a paso.",
            ]),
        ],
        "de": [
            ("Vor dem Ziel herausnehmen", [
                "Ein großes Stück gart nach dem Ofen weiter: der Kern steigt beim Ruhen um etwa 2–3 °C bei einem Steak und um 4–8 °C bei einem großen Braten. Rind für medium-rare bei etwa 52–53 °C herausnehmen, ruhen lassen, dann erreicht es 55–57 °C. Dünne Stücke und Fisch ziehen weniger nach.",
            ]),
            ("Richtig messen", [
                "Das Thermometer in die dickste Stelle stechen, weg von Knochen und Fett, und beim langsamen Herausziehen den niedrigsten Wert ablesen. Bei einem Blech Hähnchenschenkel drei Stücke prüfen, die größten. Das Thermometer zwischen roh und gegart reinigen und desinfizieren und jeden Monat in Eiswasser (0 °C) und kochendem Wasser (etwa 100 °C auf Meereshöhe) prüfen.",
            ]),
            ("Garstufe und Sicherheit sind zwei Dinge", [
                "Ganze Muskelstücke von Rind und Lamm dürfen rosa sein, weil die Keime auf der Oberfläche sitzen, die beim Anbraten erhitzt wird. Hackfleisch, Geflügel, gefüllte und gerollte Stücke tragen Keime im Inneren und brauchen eine sichere Kerntemperatur: Geflügel wird meist auf 75 °C gegart oder bei niedrigerem Kern eine festgelegte Zeit gehalten, wie es dein HACCP-Konzept vorsieht.",
                "Schwein wird heute meist mit 63–68 °C nach dem Ruhen serviert, wo die örtlichen Vorschriften es erlauben. Für Risikogruppen (Kinder, Schwangere, ältere Menschen) gelten die strengeren Temperaturen deines Konzepts.",
            ]),
            ("In die Rezeptur schreiben", [
                "Eine Rezeptur mit \"braten, bis es gar ist\" ergibt bei jedem Koch ein anderes Gericht. Ofenprogramm, Entnahmetemperatur, Ruhezeit und Endkerntemperatur hineinschreiben. Jede Toquebook-Rezeptur für Fleisch und Fisch hat diese Zahlen in der Zubereitung, und der Kochmodus der App zeigt sie Schritt für Schritt.",
            ]),
        ],
    },
}

# the article on the same subject, by its English slug (site_extra.ARTS)
ARTICLE = {"cost": "food-cost-menu-price", "trim": "gross-net-weight-order", "yield": "gross-net-weight-order",
           "salt": "brine-cure-salt-percentage", "done": "core-temperatures-meat-poultry-fish", "scale": "gross-net-weight-order"}
# 22.12 cleanup item 8: guides for the three new calculators (lamination, baker's percentage, cooling check)
GUIDE.update({
    "lam": {
        "en": [
            ("How the layers multiply", [
                "Locking the butter into the dough base gives one butter layer between two layers of dough. A single fold (letter fold) folds the sheet in three, so the butter layers triple. A double fold (book fold) folds it in four, so they multiply by four. Three single folds give 3 × 3 × 3 = 27 butter layers; one double and one single give 4 × 3 = 12.",
                "There is always one more dough layer than butter layers. The calculator shows both, so you can write them on the production sheet next to the fold sequence.",
            ]),
            ("A worked example", [
                "Croissant dough for 40 pieces: dough base 1,700 g (1,000 g flour, 500 g water and milk, 110 g sugar, 20 g salt, 40 g yeast, 30 g butter) and butter at 30 % of the base, 510 g. Laminated dough 2,210 g. After 10 % trim and offcuts there are 1,989 g, or 28 pieces of 70 g. For 40 pieces, raise the base to about 2,400 g and keep the 30 %.",
                "Classic puff pastry with 6 single folds reaches 729 butter layers. In practice the thinnest layers merge, which is why many pastry kitchens stop at 4 double folds (256 layers) for a lighter, more even rise.",
            ]),
            ("What goes wrong", [
                "Butter too cold cracks into pieces and the layers break; butter too soft melts into the dough and the pastry bakes like brioche. Aim for butter at 12–15 °C and dough at the same firmness, and rest the dough at 0–4 °C for 20–30 minutes after each fold.",
                "More folds are not always better. Croissant needs 12–27 butter layers for a honeycomb crumb; past about 50 the layers fuse and the inside turns bready. Write the fold sequence on the tech card, so every cook laminates the same way.",
            ]),
        ],
        "es": [
            ("Cómo se multiplican las capas", [
                "Al empastar la mantequilla queda una capa de mantequilla entre dos de masa. Una vuelta sencilla pliega la masa en tres, así que las capas de mantequilla se triplican. Una vuelta doble la pliega en cuatro y las multiplica por cuatro. Tres vueltas sencillas dan 3 × 3 × 3 = 27 capas de mantequilla; una doble y una sencilla, 4 × 3 = 12.",
                "Siempre hay una capa de masa más que de mantequilla. La calculadora muestra las dos, para apuntarlas en la hoja de producción junto a las vueltas.",
            ]),
            ("Un ejemplo", [
                "Masa de cruasán para 40 piezas: masa base de 1.700 g (1.000 g de harina, 500 g de agua y leche, 110 g de azúcar, 20 g de sal, 40 g de levadura, 30 g de mantequilla) y mantequilla al 30 % de la base, 510 g. Masa laminada: 2.210 g. Con un 10 % de recortes quedan 1.989 g, o 28 piezas de 70 g. Para 40 piezas, sube la base a unos 2.400 g y mantén el 30 %.",
                "El hojaldre clásico con 6 vueltas sencillas llega a 729 capas de mantequilla. En la práctica las capas más finas se unen, por eso muchos obradores se quedan en 4 vueltas dobles (256 capas) para un levantado más ligero y regular.",
            ]),
            ("Qué sale mal", [
                "Si la mantequilla está demasiado fría se rompe en trozos y las capas se cortan; si está demasiado blanda se mezcla con la masa y el resultado parece brioche. Busca la mantequilla a 12–15 °C con la misma firmeza que la masa, y deja reposar a 0–4 °C 20–30 minutos después de cada vuelta.",
                "Más vueltas no siempre es mejor. El cruasán necesita 12–27 capas de mantequilla para un alveolado de panal; por encima de unas 50 las capas se funden y el interior queda como pan. Apunta las vueltas en la ficha técnica para que todos laminen igual.",
            ]),
        ],
        "de": [
            ("Wie sich die Schichten vervielfachen", [
                "Beim Einschlagen der Butter entsteht eine Butterschicht zwischen zwei Teigschichten. Eine einfache Tour faltet den Teig in drei, die Butterschichten verdreifachen sich. Eine doppelte Tour faltet ihn in vier und vervierfacht sie. Drei einfache Touren ergeben 3 × 3 × 3 = 27 Butterschichten, eine doppelte und eine einfache 4 × 3 = 12.",
                "Es gibt immer eine Teigschicht mehr als Butterschichten. Der Rechner zeigt beide, damit du sie neben der Tourenfolge auf den Produktionszettel schreiben kannst.",
            ]),
            ("Ein Rechenbeispiel", [
                "Croissantteig für 40 Stück: Grundteig 1.700 g (1.000 g Mehl, 500 g Wasser und Milch, 110 g Zucker, 20 g Salz, 40 g Hefe, 30 g Butter) und Ziehbutter mit 30 % vom Grundteig, 510 g. Tourierter Teig 2.210 g. Nach 10 % Abschnitten bleiben 1.989 g, also 28 Stück zu 70 g. Für 40 Stück den Grundteig auf etwa 2.400 g erhöhen und bei 30 % bleiben.",
                "Klassischer Blätterteig mit 6 einfachen Touren kommt auf 729 Butterschichten. In der Praxis verschmelzen die dünnsten Schichten, deshalb arbeiten viele Konditoreien mit 4 doppelten Touren (256 Schichten) für einen leichteren, gleichmäßigeren Trieb.",
            ]),
            ("Was schiefgeht", [
                "Zu kalte Butter bricht in Stücke und die Schichten reißen, zu weiche Butter verbindet sich mit dem Teig und das Gebäck wird wie Brioche. Butter bei 12–15 °C und Teig gleich fest halten, nach jeder Tour 20–30 Minuten bei 0–4 °C ruhen lassen.",
                "Mehr Touren sind nicht immer besser. Croissants brauchen 12–27 Butterschichten für eine wabenartige Krume, ab etwa 50 verschmelzen die Schichten und das Innere wird brotig. Schreib die Tourenfolge auf die Rezeptur, damit jeder gleich touriert.",
            ]),
        ],
    },
    "bak": {
        "en": [
            ("Flour is 100 %", [
                "Baker's percentage writes every ingredient as a share of the total flour. With 1,000 g of flour, 700 g of water is 70 %, 20 g of salt 2 % and 10 g of fresh yeast 1 %. The numbers do not depend on batch size, so one line on a tech card works for 2 loaves or 200 rolls.",
                "If a recipe uses two flours, add them up: 900 g bread flour and 100 g wholemeal make 1,000 g, and each is a share of that total (90 % and 10 %).",
            ]),
            ("Hydration and rescaling", [
                "Hydration is the water as a percentage of the flour. Lean bread doughs sit at 60–68 %, ciabatta and focaccia at 75–85 %, brioche around 55–60 % counting eggs and milk. The calculator counts water in full, milk as 87 % water and whole egg as 75 %.",
                "To make a set amount of dough, type the new dough weight, or the number of pieces and the piece weight: 60 rolls of 80 g need 4,800 g of dough. Every line is multiplied by the same factor, so the percentages and the dough stay the same.",
            ]),
            ("Numbers worth checking", [
                "Salt sits at 1.8–2.2 % of the flour in most breads; above 2.5 % it slows the yeast and tastes salty. Fresh yeast for a same-day dough is 1–3 %, for an overnight cold dough 0.2–0.5 %. Instant dry yeast is about a third of the fresh yeast weight.",
                "Pre-ferments (poolish, biga, levain) are part of the totals: add their flour and water to the flour and water lines before you read the hydration.",
            ]),
        ],
        "es": [
            ("La harina es el 100 %", [
                "El porcentaje del panadero expresa cada ingrediente como parte de la harina total. Con 1.000 g de harina, 700 g de agua son el 70 %, 20 g de sal el 2 % y 10 g de levadura fresca el 1 %. Las cifras no dependen del tamaño del lote, así que una línea de la ficha sirve para 2 panes o para 200 bollos.",
                "Si la receta usa dos harinas, súmalas: 900 g de harina de fuerza y 100 g de integral son 1.000 g, y cada una es una parte de ese total (90 % y 10 %).",
            ]),
            ("Hidratación y escalado", [
                "La hidratación es el agua en porcentaje de la harina. Las masas de pan común están en el 60–68 %, la chapata y la focaccia en el 75–85 %, el brioche en torno al 55–60 % contando huevo y leche. La calculadora cuenta el agua entera, la leche como 87 % de agua y el huevo entero como 75 %.",
                "Para hacer una cantidad fija de masa, escribe el nuevo peso, o el número de piezas y el peso por pieza: 60 bollos de 80 g necesitan 4.800 g de masa. Todas las líneas se multiplican por el mismo factor, así que los porcentajes y la masa no cambian.",
            ]),
            ("Cifras que conviene revisar", [
                "La sal está en el 1,8–2,2 % de la harina en la mayoría de panes; por encima del 2,5 % frena la levadura y sabe salado. La levadura fresca para una masa del día va del 1 al 3 %, para una masa en frío de una noche del 0,2 al 0,5 %. La levadura seca instantánea es más o menos un tercio del peso de la fresca.",
                "Los prefermentos (poolish, biga, masa madre) cuentan en los totales: suma su harina y su agua a las líneas de harina y agua antes de leer la hidratación.",
            ]),
        ],
        "de": [
            ("Mehl ist 100 %", [
                "Bäckerprozente geben jede Zutat als Anteil am gesamten Mehl an. Bei 1.000 g Mehl sind 700 g Wasser 70 %, 20 g Salz 2 % und 10 g Frischhefe 1 %. Die Zahlen hängen nicht von der Teigmenge ab, eine Zeile der Rezeptur gilt also für 2 Brote oder 200 Brötchen.",
                "Bei zwei Mehlsorten werden sie addiert: 900 g Weizenmehl und 100 g Vollkornmehl ergeben 1.000 g, jede Sorte ist ein Anteil davon (90 % und 10 %).",
            ]),
            ("Hydration und Umrechnen", [
                "Die Hydration ist das Wasser in Prozent vom Mehl. Einfache Brotteige liegen bei 60–68 %, Ciabatta und Focaccia bei 75–85 %, Brioche um 55–60 % mit Ei und Milch. Der Rechner zählt Wasser voll, Milch als 87 % Wasser und Vollei als 75 %.",
                "Für eine feste Teigmenge das neue Teiggewicht eingeben, oder Stückzahl und Stückgewicht: 60 Brötchen zu 80 g brauchen 4.800 g Teig. Jede Zeile wird mit demselben Faktor multipliziert, Prozente und Teig bleiben gleich.",
            ]),
            ("Zahlen, die man prüfen sollte", [
                "Salz liegt bei den meisten Broten bei 1,8–2,2 % vom Mehl, über 2,5 % bremst es die Hefe und schmeckt salzig. Frischhefe für einen Teig am selben Tag 1–3 %, für eine kalte Übernachtgare 0,2–0,5 %. Trockenhefe ist etwa ein Drittel des Frischhefegewichts.",
                "Vorteige (Poolish, Biga, Sauerteig) zählen zur Gesamtmenge: ihr Mehl und Wasser zu den Mehl- und Wasserzeilen addieren, bevor du die Hydration abliest.",
            ]),
        ],
    },
    "cool": {
        "en": [
            ("Why the clock starts at the end of cooking", [
                "Bacteria that survive cooking as spores, such as Clostridium perfringens and Bacillus cereus, grow fastest between about 50 °C and 15 °C. Cooling limits are written as a time from the moment cooking ends, so the food spends as little time as possible in that range. Put the time on the label and in the cooling log when the pan leaves the heat.",
                "The calculator gives the clock time for each limit. Type a probe reading and it tells you if the batch is still on time and how fast it has to cool from here, in degrees per hour.",
            ]),
            ("Three common limits", [
                "US Food Code: from 57 °C to 21 °C within 2 hours, and to 5 °C within 6 hours in total. If the first stage misses its 2 hours, the food is reheated to 74 °C and cooled again, or thrown away. UK cook-chill systems chill to 0–3 °C within 90 minutes of cooking. Many EU HACCP plans use 63 °C to 10 °C within 2 hours.",
                "These are examples, not legal advice. Your own HACCP plan and your local rules decide the limit you work to; pick the one written there.",
            ]),
            ("How to make the limit", [
                "Depth matters more than anything: 8 litres of braise in one pot can take 10 hours to cool, the same in four GN 1/1 pans 5 cm deep takes under 90 minutes in a blast chiller. Portion, pan up shallow, leave uncovered in the blast chiller, and stir thick sauces once.",
                "Ice baths and ice wands help with stocks and soups. Never put a hot batch straight into a normal fridge: it warms everything else and still cools too slowly.",
            ]),
        ],
        "es": [
            ("Por qué el reloj empieza al terminar la cocción", [
                "Las bacterias que sobreviven a la cocción en forma de esporas, como Clostridium perfringens y Bacillus cereus, crecen más rápido entre unos 50 °C y 15 °C. Los límites de enfriamiento se cuentan desde que termina la cocción, para que el alimento pase el menor tiempo posible en ese rango. Anota la hora en la etiqueta y en el registro de enfriamiento cuando la bandeja sale del fuego.",
                "La calculadora da la hora límite de cada fase. Escribe una lectura de sonda y te dice si el lote va a tiempo y a qué velocidad tiene que enfriar desde ahí, en grados por hora.",
            ]),
            ("Tres límites habituales", [
                "Food Code de EE. UU.: de 57 °C a 21 °C en 2 horas y a 5 °C en 6 horas en total. Si la primera fase no se cumple en 2 horas, el alimento se regenera a 74 °C y se vuelve a enfriar, o se desecha. Los sistemas cook-chill del Reino Unido abaten a 0–3 °C en 90 minutos desde la cocción. Muchos planes APPCC de la UE usan de 63 °C a 10 °C en menos de 2 horas.",
                "Son ejemplos, no asesoramiento legal. Tu propio plan APPCC y la normativa local deciden el límite con el que trabajas; elige el que esté escrito allí.",
            ]),
            ("Cómo cumplir el límite", [
                "La profundidad es lo que más cuenta: 8 litros de guiso en una olla pueden tardar 10 horas en enfriar, y lo mismo en cuatro GN 1/1 de 5 cm tarda menos de 90 minutos en el abatidor. Porciona, reparte en bandejas poco profundas, sin tapar en el abatidor, y remueve una vez las salsas espesas.",
                "Los baños de hielo y las barras de frío ayudan con fondos y sopas. Nunca metas un lote caliente directamente en una cámara normal: calienta todo lo demás y aun así enfría demasiado despacio.",
            ]),
        ],
        "de": [
            ("Warum die Uhr am Ende des Garens startet", [
                "Bakterien, die das Garen als Sporen überleben, etwa Clostridium perfringens und Bacillus cereus, wachsen zwischen etwa 50 °C und 15 °C am schnellsten. Abkühlgrenzen zählen ab dem Ende des Garens, damit die Speise so kurz wie möglich in diesem Bereich bleibt. Die Uhrzeit aufs Etikett und ins Abkühlprotokoll schreiben, wenn der Behälter vom Herd kommt.",
                "Der Rechner zeigt die Uhrzeit für jede Grenze. Gib einen Messwert ein, und er sagt dir, ob die Charge noch in der Zeit ist und wie schnell sie ab jetzt abkühlen muss, in Grad pro Stunde.",
            ]),
            ("Drei übliche Grenzwerte", [
                "US Food Code: von 57 °C auf 21 °C in 2 Stunden und auf 5 °C in insgesamt 6 Stunden. Wird die erste Stufe nicht in 2 Stunden erreicht, wird die Speise auf 74 °C erhitzt und neu abgekühlt oder entsorgt. Cook-&-Chill-Systeme in Großbritannien kühlen in 90 Minuten nach dem Garen auf 0–3 °C. Viele HACCP-Konzepte in der EU nutzen 63 °C auf 10 °C in 2 Stunden.",
                "Das sind Beispiele, keine Rechtsberatung. Dein HACCP-Konzept und die Vorschriften vor Ort bestimmen die Grenze, nach der du arbeitest; nimm die, die dort steht.",
            ]),
            ("So schaffst du die Grenze", [
                "Die Höhe zählt am meisten: 8 Liter Schmorgericht in einem Topf brauchen bis zu 10 Stunden, dieselbe Menge in vier GN 1/1 mit 5 cm Höhe im Schockkühler unter 90 Minuten. Portionieren, flach in Behälter füllen, offen in den Schockkühler stellen und dicke Saucen einmal umrühren.",
                "Eisbad und Kühlstäbe helfen bei Fonds und Suppen. Nie eine heiße Charge direkt in den normalen Kühlschrank stellen: sie wärmt alles andere auf und kühlt trotzdem zu langsam.",
            ]),
        ],
    },
})
ARTICLE.update({"lam": "laminated-dough-croissant-puff-pastry", "cool": "cooling-cooked-food-safely"})
HEAD = {"en": "How it works", "es": "Cómo funciona", "de": "So funktioniert es"}
READ = {"en": "Read also", "es": "Lee también", "de": "Lies auch"}


def html(key, lang, e):
    """The guide under a calculator, or "" for calculators without one."""
    G = GUIDE.get(key, {}).get(lang)
    if not G: return ""
    return '<section class="guide">' + "".join(f"<h2>{e(h)}</h2>" + "".join(f"<p>{e(p)}</p>" for p in ps) for h, ps in G) + "</section>"


# ---------- 15.12 item 11: longer articles for searches that already show the site ----------
# "cook chill", "cook chill process", "cook chill system" (positions 5-85) -> more sections on the existing article;
# "laminated dough", "laminating pastry", "laminating dough" (positions 7-77) -> a new article.
MORE = {
    "cooling-cooked-food-safely": {
        "en": [
            ("Cook-chill as a system", [
                "Cook-chill is more than cooling leftovers: it is a way to produce food days ahead and serve it at banquets, in hospitals, schools and airline kitchens. The steps are fixed: cook to a safe core, portion or pan up, blast chill, store cold, reheat once at service. Each step has a limit and a record.",
                "UK guidance for formal cook-chill systems asks for chilling to 0–3 °C within 90 minutes of cooking and allows up to 5 days of storage at 0–3 °C, counting the day of cooking and the day of eating. The US Food Code uses two stages instead: from 57 °C to 21 °C within 2 hours, then to 5 °C within 4 more hours. Your own HACCP plan sets the limits you work to: the cards in this library use 0–4 °C and 72 hours unless they say otherwise.",
            ]),
            ("What the blast chiller needs from you", [
                "A blast chiller moves air at −20 to −30 °C over the food, but it can only cool what it can reach. Load it with shallow pans, 4–5 cm of food at most, lids off, with space between the shelves. Start it with the probe in the thickest pan, and do not open it every five minutes.",
                "A typical 10-tray chiller brings 30–40 kg of food from 70 °C to 3 °C in about 90 minutes when it is loaded right. Full deep pots, stacked trays and cling film on hot food are the usual reasons a cycle runs for three hours.",
            ]),
            ("Records an inspector will ask for", [
                "For every batch: the product, the time it left the heat, the core at that moment, the time and core when it went into cold storage, and the initials of the cook. A use-by label on each pan with the product, the production date and the last day of use. Fridge temperatures twice a day. Probe checks every month.",
                "Write corrective actions too. If a batch missed the 90-minute limit, the log should say what was done with it: reheated and served at once, or thrown away.",
            ]),
            ("Reheating and service", [
                "Reheat from chilled in one go, to at least 75 °C in the core (in Scotland 82 °C), and serve within 2 hours, or hold hot at 63 °C or above. A combi oven with steam reheats plated or panned food evenly without drying it. Never reheat in a bain-marie or hot cupboard: they are made to hold heat, not to bring cold food up fast.",
                "Food that has been reheated is not chilled again. Plan quantities so that what comes out of the chiller is what you serve.",
            ]),
        ],
        "es": [
            ("Cocinar-enfriar como sistema", [
                "Cocinar-enfriar es más que enfriar sobras: es una forma de producir con días de antelación y servir en banquetes, hospitales, colegios y catering aéreo. Los pasos son fijos: cocinar hasta una temperatura interior segura, racionar o repartir en bandejas, abatir, conservar en frío y regenerar una sola vez en el servicio. Cada paso tiene un límite y un registro.",
                "La guía británica para sistemas de cook-chill pide abatir a 0–3 °C en los 90 minutos siguientes a la cocción y permite hasta 5 días de conservación a 0–3 °C, contando el día de cocción y el de consumo. El Food Code de EE. UU. usa dos fases: de 57 °C a 21 °C en 2 horas y después a 5 °C en otras 4 horas. Tu plan APPCC fija los límites con los que trabajas: las fichas de esta biblioteca usan 0–4 °C y 72 horas salvo que digan otra cosa.",
            ]),
            ("Lo que el abatidor necesita de ti", [
                "Un abatidor mueve aire a −20 a −30 °C sobre el producto, pero solo enfría lo que alcanza. Cárgalo con bandejas bajas, 4–5 cm de producto como máximo, sin tapa y con espacio entre niveles. Arráncalo con la sonda en la bandeja más gruesa y no abras la puerta cada cinco minutos.",
                "Un abatidor típico de 10 bandejas lleva 30–40 kg de producto de 70 °C a 3 °C en unos 90 minutos si se carga bien. Ollas hondas llenas, bandejas apiladas y film sobre comida caliente son las razones habituales de un ciclo de tres horas.",
            ]),
            ("Registros que pedirá un inspector", [
                "Para cada lote: el producto, la hora en que salió del fuego, la temperatura interior en ese momento, la hora y la temperatura al entrar en cámara y las iniciales del cocinero. Una etiqueta en cada bandeja con el producto, la fecha de elaboración y la fecha límite de uso. Temperaturas de cámaras dos veces al día. Comprobación de sondas cada mes.",
                "Anota también las acciones correctoras. Si un lote no cumplió los 90 minutos, el registro debe decir qué se hizo con él: regenerado y servido enseguida, o desechado.",
            ]),
            ("Regeneración y servicio", [
                "Regenera desde frío de una vez, a 75 °C como mínimo en el interior, y sirve en 2 horas o mantén en caliente a 63 °C o más. Un horno mixto con vapor regenera emplatados o bandejas de forma uniforme sin resecarlos. Nunca regeneres en un baño maría o un armario caliente: están hechos para mantener, no para calentar rápido algo frío.",
                "Lo que se ha regenerado no se vuelve a enfriar. Planifica las cantidades para que lo que sale del abatidor sea lo que sirves.",
            ]),
        ],
        "de": [
            ("Cook & Chill als System", [
                "Cook & Chill ist mehr als Reste abkühlen: es ist eine Art, Tage im Voraus zu produzieren und im Bankett, in Kliniken, Schulen und Airline-Küchen auszugeben. Die Schritte stehen fest: auf sichere Kerntemperatur garen, portionieren oder in GN-Behälter füllen, schockkühlen, kalt lagern, bei der Ausgabe einmal regenerieren. Jeder Schritt hat einen Grenzwert und eine Dokumentation.",
                "Die britischen Leitlinien für Cook-&-Chill-Systeme verlangen das Abkühlen auf 0–3 °C innerhalb von 90 Minuten nach dem Garen und erlauben bis zu 5 Tage Lagerung bei 0–3 °C, Gartag und Verzehrtag mitgezählt. Der US Food Code arbeitet stattdessen in zwei Stufen: von 57 °C auf 21 °C in 2 Stunden, dann in weiteren 4 Stunden auf 5 °C. Dein HACCP-Konzept legt fest, womit du arbeitest: die Rezepturen dieser Sammlung nutzen 0–4 °C und 72 Stunden, wenn nichts anderes steht.",
            ]),
            ("Was der Schockkühler von dir braucht", [
                "Ein Schockkühler bläst Luft mit −20 bis −30 °C über die Ware, kühlt aber nur, was er erreicht. Flache Behälter mit höchstens 4–5 cm Füllhöhe, ohne Deckel, mit Abstand zwischen den Einschüben. Mit dem Kernfühler im dicksten Behälter starten und die Tür nicht alle fünf Minuten öffnen.",
                "Ein typischer 10-Einschub-Schockkühler bringt richtig beladen 30–40 kg Ware in etwa 90 Minuten von 70 °C auf 3 °C. Volle tiefe Töpfe, gestapelte Bleche und Folie auf heißer Ware sind die üblichen Gründe für einen Zyklus von drei Stunden.",
            ]),
            ("Aufzeichnungen, nach denen die Lebensmittelkontrolle fragt", [
                "Für jede Charge: Produkt, Uhrzeit beim Ende des Garens, Kerntemperatur zu diesem Zeitpunkt, Uhrzeit und Kerntemperatur beim Einlagern und das Kürzel des Kochs. Ein Etikett auf jedem Behälter mit Produkt, Herstellungsdatum und Verbrauchsdatum. Kühlraumtemperaturen zweimal täglich. Thermometerprüfung jeden Monat.",
                "Auch Korrekturmaßnahmen notieren. Hat eine Charge die 90 Minuten nicht geschafft, steht im Protokoll, was mit ihr passiert ist: sofort regeneriert und ausgegeben oder entsorgt.",
            ]),
            ("Regenerieren und Ausgabe", [
                "Aus dem gekühlten Zustand in einem Zug auf mindestens 75 °C Kerntemperatur regenerieren und innerhalb von 2 Stunden ausgeben oder bei 63 °C und mehr heißhalten. Ein Kombidämpfer mit Dampf regeneriert Tellergerichte und Behälter gleichmäßig, ohne sie auszutrocknen. Nie im Wasserbad oder Wärmeschrank regenerieren: die halten Wärme, sie bringen Kaltes nicht schnell hoch.",
                "Regenerierte Speisen werden nicht noch einmal abgekühlt. Mengen so planen, dass aus dem Kühler kommt, was ausgegeben wird.",
            ]),
        ],
    },
}

NEW_ARTS = [
    {"card": "37b102d5",
     "en": dict(slug="laminated-dough-croissant-puff-pastry", t="Laminated dough: croissant and puff pastry in a professional kitchen",
        d="How laminating works, butter and dough temperatures, single and double turns, layer counts, resting, proofing and the faults that ruin the layers.",
        b=[("What lamination does", [
                "A laminated dough is a dough base (the détrempe) folded around a sheet of butter and rolled and folded again until there are dozens or hundreds of thin, separate layers. In the oven the water in the butter and dough turns to steam and pushes the layers apart; the fat keeps them from sticking together. Croissant and Danish dough are yeasted; puff pastry is not.",
            ]),
            ("Butter and dough at the same texture", [
                "The single most important rule: the butter and the détrempe must bend the same way. Both at about 12–14 °C, the butter pliable like cold plasticine, not brittle and not greasy. Use a dry butter with 82 % fat or more, or a pastry butter sheet; softer butter with more water smears into the dough and the layers merge.",
                "Too cold, and the butter cracks into plates that show as streaks in the crumb. Too warm, and it melts into the dough: the pastry bakes up bready and leaks fat on the tray.",
            ]),
            ("Turns and layers", [
                "A single turn (letter fold) folds the dough in three; a double turn (book fold) folds it in four. Each turn multiplies the butter layers: a croissant dough with one double and one single turn has 4 × 3 = 12 butter layers, enough for an open, honeycomb crumb. Classic puff pastry gets six single turns: 3 × 3 × 3 × 3 × 3 × 3 = 729 butter layers, for a high, flaky lift.",
                "More is not better. Extra turns make layers so thin that they tear and fuse, and the pastry rises less.",
            ]),
            ("Resting, rolling and cutting", [
                "Rest the dough at 0–4 °C for about 30 minutes after each turn or pair of turns, wrapped so it does not skin. Roll in one direction, give the dough a quarter turn between folds, and brush off loose flour before every fold. A sheeter makes even layers; by hand, keep the pin light and the edges square.",
                "Cut with a sharp knife or cutter straight down. A blunt or dragged cut presses the layers together at the edge and that side will not rise. Rest the cut pieces for 15–20 minutes before baking so they do not shrink.",
            ]),
            ("Proofing and baking croissants", [
                "Proof croissants at 26–28 °C and 75–80 % humidity until they wobble and have grown about 2.5 times, usually 2–2.5 hours. Above about 28 °C the butter starts to melt and runs out in the oven. Egg wash twice, gently, without touching the cut layers.",
                "Bake hot so the steam lifts the layers before the butter runs: croissants around 175 °C in a convection oven for 16–18 minutes, puff pastry 190–200 °C. Bake until deep golden: pale pastry is soft and doughy inside.",
            ]),
            ("Plan it in the kitchen", [
                "A croissant dough takes two days in a production kitchen: détrempe and a 12-hour retard on day one, lamination, shaping and freezing or proofing on day two. Raw shaped croissants keep about a month at −18 °C; thaw them overnight at 0–4 °C and proof in the morning. Puff pastry keeps 72 hours at 0–4 °C and about 2 months frozen.",
            ])]),
     "es": dict(slug="masa-hojaldrada-laminada-croissant-hojaldre", t="Masa laminada: croissant y hojaldre en cocina profesional",
        d="Cómo funciona el laminado, temperaturas de mantequilla y masa, vueltas sencillas y dobles, número de capas, reposos, fermentación y los fallos que arruinan las capas.",
        b=[("Qué hace el laminado", [
                "Una masa laminada es una masa base (el détrempe o empaste) que envuelve una plancha de mantequilla y se estira y se pliega hasta tener decenas o cientos de capas finas y separadas. En el horno, el agua de la mantequilla y de la masa se convierte en vapor y separa las capas; la grasa evita que se peguen. La masa de croissant y la danesa llevan levadura; el hojaldre no.",
            ]),
            ("Mantequilla y masa con la misma textura", [
                "La regla más importante: la mantequilla y el détrempe deben doblarse igual. Ambos a unos 12–14 °C, la mantequilla flexible como plastilina fría, ni quebradiza ni grasienta. Usa una mantequilla seca con un 82 % de grasa o más, o una plancha de mantequilla de hojaldre; una mantequilla blanda con más agua se mezcla con la masa y las capas se funden.",
                "Demasiado fría, la mantequilla se rompe en placas que se ven como vetas en la miga. Demasiado caliente, se funde en la masa: la pieza sale con textura de pan y suelta grasa en la bandeja.",
            ]),
            ("Vueltas y capas", [
                "Una vuelta sencilla pliega la masa en tres; una vuelta doble (de cartera) la pliega en cuatro. Cada vuelta multiplica las capas de mantequilla: una masa de croissant con una vuelta doble y una sencilla tiene 4 × 3 = 12 capas de mantequilla, suficiente para una miga abierta en panal. El hojaldre clásico lleva seis vueltas sencillas: 3 × 3 × 3 × 3 × 3 × 3 = 729 capas de mantequilla, para un subido alto y hojoso.",
                "Más no es mejor. Las vueltas de más dejan capas tan finas que se rompen y se funden, y la pieza sube menos.",
            ]),
            ("Reposo, estirado y corte", [
                "Deja reposar la masa a 0–4 °C unos 30 minutos después de cada vuelta o de cada par de vueltas, bien tapada para que no haga costra. Estira en una sola dirección, gira la masa un cuarto entre pliegues y quita la harina suelta antes de cada pliegue. Una laminadora da capas regulares; a mano, rodillo ligero y bordes rectos.",
                "Corta con un cuchillo o cortapastas afilado, recto hacia abajo. Un corte romo o arrastrado sella las capas en el borde y ese lado no sube. Deja reposar las piezas cortadas 15–20 minutos antes de hornear para que no encojan.",
            ]),
            ("Fermentación y horneado del croissant", [
                "Fermenta los croissants a 26–28 °C y 75–80 % de humedad hasta que tiemblen y hayan crecido unas 2,5 veces, normalmente 2–2,5 horas. Por encima de unos 28 °C la mantequilla empieza a fundirse y se sale en el horno. Pinta con huevo dos veces, con suavidad, sin tocar las capas cortadas.",
                "Hornea fuerte para que el vapor levante las capas antes de que la mantequilla se escape: croissants a unos 175 °C en convección 16–18 minutos, hojaldre a 190–200 °C. Hornea hasta un dorado intenso: una pieza pálida queda blanda y cruda por dentro.",
            ]),
            ("Planificarlo en la cocina", [
                "Una masa de croissant lleva dos días en un obrador: détrempe y 12 horas de reposo en frío el primer día; laminado, formado y congelación o fermentación el segundo. Los croissants formados en crudo aguantan alrededor de un mes a −18 °C; descongela de noche a 0–4 °C y fermenta por la mañana. El hojaldre aguanta 72 horas a 0–4 °C y unos 2 meses congelado.",
            ])]),
     "de": dict(slug="ziehteig-croissant-blaetterteig", t="Ziehteig: Croissant und Blätterteig in der Profiküche",
        d="Wie Tourieren funktioniert, Butter- und Teigtemperatur, einfache und doppelte Touren, Schichtzahl, Ruhezeiten, Gare und die Fehler, die die Schichten zerstören.",
        b=[("Was das Tourieren bewirkt", [
                "Ein Ziehteig ist ein Grundteig (Vorteig, Détrempe), der eine Butterplatte einschließt und so lange ausgerollt und gefaltet wird, bis Dutzende oder Hunderte dünner, getrennter Schichten entstehen. Im Ofen wird das Wasser in Butter und Teig zu Dampf und drückt die Schichten auseinander; das Fett verhindert, dass sie zusammenkleben. Croissant- und Plunderteig sind mit Hefe, Blätterteig ohne.",
            ]),
            ("Butter und Teig in derselben Konsistenz", [
                "Die wichtigste Regel: Butter und Grundteig müssen sich gleich biegen. Beide bei etwa 12–14 °C, die Butter geschmeidig wie kalte Knetmasse, weder brüchig noch schmierig. Trockene Butter mit mindestens 82 % Fett oder eine Ziehbutterplatte verwenden; weiche Butter mit mehr Wasser verschmiert im Teig und die Schichten verlaufen.",
                "Zu kalt, und die Butter bricht in Platten, die als Streifen in der Krume sichtbar werden. Zu warm, und sie schmilzt in den Teig: das Gebäck wird brotig und verliert Fett auf dem Blech.",
            ]),
            ("Touren und Schichten", [
                "Eine einfache Tour faltet den Teig in drei, eine doppelte Tour (Buchtour) in vier. Jede Tour vervielfacht die Butterschichten: ein Croissantteig mit einer doppelten und einer einfachen Tour hat 4 × 3 = 12 Butterschichten, genug für eine offene Wabenkrume. Klassischer Blätterteig bekommt sechs einfache Touren: 3 × 3 × 3 × 3 × 3 × 3 = 729 Butterschichten, für einen hohen, blättrigen Trieb.",
                "Mehr ist nicht besser. Zusätzliche Touren machen die Schichten so dünn, dass sie reißen und verschmelzen, und das Gebäck geht weniger auf.",
            ]),
            ("Ruhen, Ausrollen und Schneiden", [
                "Den Teig nach jeder Tour oder jedem Tourenpaar etwa 30 Minuten bei 0–4 °C ruhen lassen, gut abgedeckt, damit er keine Haut bekommt. In eine Richtung ausrollen, zwischen den Faltungen eine Vierteldrehung geben und vor jedem Falten loses Mehl abbürsten. Eine Ausrollmaschine gibt gleichmäßige Schichten; von Hand mit leichtem Holz und geraden Kanten arbeiten.",
                "Mit scharfem Messer oder Ausstecher gerade nach unten schneiden. Ein stumpfer oder gezogener Schnitt drückt die Schichten am Rand zusammen, und diese Seite geht nicht auf. Geschnittene Stücke vor dem Backen 15–20 Minuten ruhen lassen, damit sie nicht schrumpfen.",
            ]),
            ("Gare und Backen von Croissants", [
                "Croissants bei 26–28 °C und 75–80 % Luftfeuchte gehen lassen, bis sie wackeln und auf etwa das 2,5-Fache gewachsen sind, meist 2–2,5 Stunden. Über etwa 28 °C beginnt die Butter zu schmelzen und läuft im Ofen aus. Zweimal vorsichtig mit Ei bestreichen, ohne die Schnittkanten zu berühren.",
                "Heiß backen, damit der Dampf die Schichten hebt, bevor die Butter ausläuft: Croissants bei etwa 175 °C Heißluft 16–18 Minuten, Blätterteig bei 190–200 °C. Bis tief goldbraun backen: helles Gebäck bleibt innen weich und teigig.",
            ]),
            ("In der Küche planen", [
                "Ein Croissantteig braucht in der Produktion zwei Tage: Grundteig und 12 Stunden Kühlruhe am ersten Tag, Tourieren, Formen und Einfrieren oder Gare am zweiten. Roh geformte Croissants halten bei −18 °C etwa einen Monat; über Nacht bei 0–4 °C auftauen und morgens gehen lassen. Blätterteig hält 72 Stunden bei 0–4 °C und etwa 2 Monate tiefgekühlt.",
            ])])},
]


def extend(arts):
    """Adds the extra sections and new articles to site_extra.ARTS (called once, where ARTS is defined)."""
    for a in arts:
        add = MORE.get(a["en"]["slug"])
        if add:
            for l_, secs in add.items(): a[l_]["b"] = list(a[l_]["b"]) + secs
    arts.extend(NEW_ARTS)
