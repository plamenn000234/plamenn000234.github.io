// "I don't have it": what to use in place of a product, how much of it, and what that changes in the pot.
// Kitchen knowledge written by hand, both languages in one table. Pure, so it is unit-tested; tools/Subs.svelte and ui/SubSheet.svelte show it.
import { fold } from "./util";
import type { Lang } from "./i18n.svelte";
import type { Eat } from "./eat";
import { loc } from "./home";

/** Text in English and Spanish, the allergens it brings (constants.ts ALG), and letters: p b l c f a as in HomeDish.m, w = from an animal. */
export type SubOpt = [en: string, es: string, al?: number[], m?: string];
export interface Sub { re: RegExp; n: [string, string]; o: SubOpt[] }
const s = (re: RegExp, en: string, es: string, ...o: SubOpt[]): Sub => ({ re, n: [en, es], o });

export const SUB_GROUPS: [string, Sub[]][] = [
  ["Milk, cheese and eggs", [
    s(/buttermilk/i, "Buttermilk", "Suero de mantequilla", ["Milk with lemon juice: 1 tbsp for 240 ml. Let it stand for 10 minutes.", "Leche con zumo de limón: 1 cda por cada 240 ml. Déjala reposar 10 minutos.", [7], "w"], ["Plain yoghurt let down with milk, 3 parts to 1.", "Yogur natural rebajado con leche, 3 partes por 1.", [7], "w"]),
    s(/^cream(,|$)|double cream|heavy cream|whipping cream/i, "Cream", "Nata", ["For sauces and soups: whole milk with butter, 3 parts to 1. It does not whip.", "Para salsas y sopas: leche entera con mantequilla, 3 partes por 1. No se monta.", [7], "w"], ["Coconut milk, the same amount. You will taste the coconut.", "Leche de coco, la misma cantidad. Se nota el sabor a coco."]),
    s(/sour cream|cr[eè]me fra[iî]che/i, "Sour cream", "Nata agria", ["Thick plain yoghurt, the same amount. Stir it in off the heat: it splits when it boils.", "Yogur natural espeso, la misma cantidad. Añádelo fuera del fuego: si hierve, se corta.", [7], "w"]),
    s(/yog(h)?urt|skyr/i, "Plain yoghurt", "Yogur natural", ["Sour cream, the same amount. It is richer.", "Nata agria, la misma cantidad. Es más grasa.", [7], "w"], ["Unsweetened soya yoghurt, the same amount.", "Yogur de soja sin azúcar, la misma cantidad.", [6]]),
    s(/^(whole )?milk$/i, "Milk", "Leche", ["Unsweetened soya drink, the same amount. It is the best one for baking and white sauce.", "Bebida de soja sin azúcar, la misma cantidad. Es la que mejor va en masas y bechamel.", [6]], ["Unsweetened oat drink, the same amount. It is a little sweeter.", "Bebida de avena sin azúcar, la misma cantidad. Es algo más dulce.", [1]]),
    s(/^(salted |unsalted )?butter(,|$)/i, "Butter", "Mantequilla", ["For frying and sauces: 80 g of olive or sunflower oil for 100 g of butter.", "Para freír y para salsas: 80 g de aceite de oliva o de girasol por 100 g de mantequilla."], ["For baking: plant margarine from a block, the same amount. The soft one from a tub has too much water.", "Para hornear: margarina vegetal en bloque, la misma cantidad. La de tarrina lleva demasiada agua."]),
    s(/\bghee\b/i, "Ghee", "Ghee", ["Butter over a gentle heat, the same amount. It burns sooner than ghee.", "Mantequilla a fuego suave, la misma cantidad. Se quema antes que el ghee.", [7], "w"], ["Sunflower oil, the same amount.", "Aceite de girasol, la misma cantidad."]),
    s(/^eggs?$/i, "Egg, to bind", "Huevo, para ligar", ["For 1 egg: 1 tbsp of ground flaxseed with 3 tbsp of water, after 10 minutes. It binds, but it does not raise a sponge.", "Por 1 huevo: 1 cda de linaza molida con 3 cdas de agua, a los 10 minutos. Liga, pero no levanta un bizcocho."], ["To stick breadcrumbs on: a thin coat of mustard or yoghurt.", "Para pegar el pan rallado: una capa fina de mostaza o yogur.", [7, 10], "w"]),
    s(/ricotta/i, "Ricotta", "Ricotta", ["Cottage cheese, drained and blended until smooth, the same amount.", "Requesón o queso cottage escurrido y triturado, la misma cantidad.", [7], "w"], ["Firm tofu mashed with lemon juice, salt and a spoon of oil.", "Tofu firme machacado con zumo de limón, sal y una cucharada de aceite.", [6]]),
    s(/mascarpone/i, "Mascarpone", "Mascarpone", ["Full-fat cream cheese beaten with cream, 4 parts to 1. It is a little saltier.", "Queso crema batido con nata, 4 partes por 1. Es algo más salado.", [7], "w"]),
    s(/cream cheese/i, "Cream cheese", "Queso crema", ["Mascarpone with a little lemon juice and salt, the same amount.", "Mascarpone con un poco de zumo de limón y sal, la misma cantidad.", [7], "w"]),
    s(/quark/i, "Quark", "Queso quark", ["Thick strained yoghurt, the same amount.", "Yogur espeso y escurrido, la misma cantidad.", [7], "w"]),
    s(/parmesan|vegetarian hard cheese/i, "Parmesan", "Parmesano", ["Grana Padano, the same amount. Pecorino is saltier: use a quarter less.", "Grana Padano, la misma cantidad. El pecorino es más salado: usa una cuarta parte menos.", [7], "w"], ["A table without milk: toasted breadcrumbs with garlic and olive oil, for the crunch.", "Mesa sin leche: pan rallado tostado con ajo y aceite de oliva, por el crujiente.", [1]]),
    s(/\bfeta\b/i, "Feta", "Queso feta", ["Any white cheese kept in brine, such as Bulgarian sirene, the same amount.", "Otro queso blanco en salmuera, como el sirene búlgaro, la misma cantidad.", [7], "w"], ["Firm tofu crumbled with lemon juice, oregano and salt.", "Tofu firme desmenuzado con zumo de limón, orégano y sal.", [6]]),
    s(/halloumi/i, "Halloumi", "Queso halloumi", ["Paneer, the same amount. It is not salty, so season it.", "Paneer, la misma cantidad. No es salado, así que ponle sal.", [7], "w"], ["Firm tofu, pressed dry and salted.", "Tofu firme, prensado y salado.", [6]]),
    s(/paneer/i, "Paneer", "Paneer", ["Halloumi, the same amount. Soak it for 10 minutes and leave out the salt.", "Queso halloumi, la misma cantidad. Déjalo 10 minutos en agua y no añadas sal.", [7], "w"], ["Firm tofu, pressed dry, the same amount.", "Tofu firme, prensado, la misma cantidad.", [6]]),
    s(/gruy[eè]re/i, "Gruyère", "Queso gruyer", ["Emmental, Comté or a mature cheddar, the same amount.", "Emmental, comté o un cheddar curado, la misma cantidad.", [7], "w"]),
    s(/cheddar/i, "Cheddar", "Queso cheddar", ["Red Leicester, Gouda or another firm cheese that melts, the same amount.", "Gouda u otro queso firme que funda, la misma cantidad.", [7], "w"]),
    s(/mozzarella/i, "Mozzarella", "Mozzarella", ["A mild cheese that melts, such as young Gouda or provolone, the same amount.", "Un queso suave que funda, como gouda tierno o provolone, la misma cantidad.", [7], "w"]),
  ]],
  ["Flour, sugar and baking", [
    s(/^(plain |wheat )?flour(,|$)/i, "Flour, to thicken", "Harina, para espesar", ["Cornflour, half the amount. Mix it with cold water and stir it in at the end.", "Maicena, la mitad. Mézclala con agua fría y añádela al final."]),
    s(/self-raising/i, "Self-raising flour", "Harina con levadura", ["100 g of plain flour with 1 tsp of baking powder.", "100 g de harina común con 1 cdta de levadura química.", [1]]),
    s(/cornflour|cornstarch/i, "Cornflour", "Maicena", ["Potato starch, the same amount. Take the sauce off as soon as it thickens.", "Fécula de patata, la misma cantidad. Retira la salsa en cuanto espese."], ["Flour, double the amount. Let it bubble for 5 minutes so the raw taste goes.", "Harina, el doble. Deja que hierva 5 minutos para que pierda el sabor a crudo.", [1]]),
    s(/baking powder/i, "Baking powder", "Levadura química", ["For 1 tsp: ¼ tsp of baking soda with ½ tsp of lemon juice or vinegar. Bake it at once.", "Por 1 cdta: ¼ cdta de bicarbonato con ½ cdta de zumo de limón o vinagre. Hornéalo enseguida."]),
    s(/baking soda|bicarbonate/i, "Baking soda", "Bicarbonato", ["Baking powder, three times the amount.", "Levadura química, el triple."]),
    s(/yeast/i, "Dry yeast", "Levadura seca de panadería", ["Fresh yeast, three times the weight.", "Levadura fresca, el triple en peso."]),
    s(/breadcrumbs/i, "Breadcrumbs", "Pan rallado", ["Rolled oats, the same amount, or crushed crackers.", "Copos de avena, la misma cantidad, o galletas saladas machacadas.", [1]], ["A table without gluten: ground almonds, the same amount.", "Mesa sin gluten: almendra molida, la misma cantidad.", [8]]),
    s(/brown sugar/i, "Brown sugar", "Azúcar moreno", ["White sugar, the same amount. A spoon of treacle or dark honey brings back the colour.", "Azúcar blanco, la misma cantidad. Una cucharada de melaza o miel oscura le devuelve el color.", [], "w"]),
    s(/icing sugar/i, "Icing sugar", "Azúcar glas", ["White sugar ground fine in a blender, with 1 tsp of cornflour for 100 g.", "Azúcar blanco molido en la batidora, con 1 cdta de maicena por 100 g."]),
    s(/^honey|golden syrup|maple syrup/i, "Honey", "Miel", ["Maple syrup or agave syrup, the same amount.", "Sirope de arce o de agave, la misma cantidad."]),
    s(/treacle|^(?!pomegranate).*molasses/i, "Treacle or molasses", "Melaza", ["Dark brown sugar, the same weight, with a spoon of water.", "Azúcar moreno oscuro, el mismo peso, con una cucharada de agua."]),
    s(/vanilla/i, "Vanilla extract", "Extracto de vainilla", ["Vanilla sugar: 1 sachet (8 g) for 1 tsp, and that much less sugar.", "Azúcar avainillado: 1 sobre (8 g) por 1 cdta, y esa cantidad menos de azúcar."]),
    s(/gelatin/i, "Gelatine leaves", "Hojas de gelatina", ["Powdered gelatine, the same weight. Soak it in five times its weight of cold water.", "Gelatina en polvo, el mismo peso. Hidrátala en cinco veces su peso de agua fría.", [], "w"]),
  ]],
  ["Sour, salty and savoury", [
    s(/^lemon juice|^lemon$/i, "Lemon juice", "Zumo de limón", ["Lime juice, the same amount.", "Zumo de lima, la misma cantidad."], ["White wine vinegar, half the amount.", "Vinagre de vino blanco, la mitad.", [12]]),
    s(/^lime juice|^limes?$/i, "Lime juice", "Zumo de lima", ["Lemon juice, the same amount.", "Zumo de limón, la misma cantidad."]),
    s(/vinegar/i, "Vinegar", "Vinagre", ["Any other wine, cider or rice vinegar, the same amount. Spirit vinegar is sharper: use half.", "Otro vinagre de vino, sidra o arroz, la misma cantidad. El de alcohol es más fuerte: usa la mitad.", [12]], ["Lemon juice, a little more than the vinegar.", "Zumo de limón, un poco más que de vinagre."]),
    s(/white wine(?!.*vinegar)/i, "White wine", "Vino blanco", ["The same amount of stock, with 1 tsp of lemon juice for 100 ml.", "La misma cantidad de caldo, con 1 cdta de zumo de limón por 100 ml.", [9]]),
    s(/red wine(?!.*vinegar)/i, "Red wine", "Vino tinto", ["The same amount of stock, with 1 tsp of vinegar for 100 ml.", "La misma cantidad de caldo, con 1 cdta de vinagre por 100 ml.", [9, 12]]),
    s(/\b(beer|ale|stout)\b/i, "Dark beer", "Cerveza negra", ["Stock with 1 tsp of brown sugar and 1 tsp of vinegar for 250 ml.", "Caldo con 1 cdta de azúcar moreno y 1 cdta de vinagre por 250 ml.", [9, 12]]),
    s(/\bstock\b/i, "Stock", "Caldo", ["A stock cube in water. Leave the salt until the end: cubes are salty.", "Una pastilla de caldo en agua. Deja la sal para el final: las pastillas ya llevan.", [9]], ["Water, with an extra onion and carrot in the pot.", "Agua, con una cebolla y una zanahoria más en la olla."]),
    s(/soy sauce/i, "Soy sauce", "Salsa de soja", ["A table without gluten: tamari, the same amount. Check its label.", "Mesa sin gluten: tamari, la misma cantidad. Mira la etiqueta.", [6]]),
    s(/fish sauce/i, "Fish sauce", "Salsa de pescado", ["Soy sauce, the same amount, with a squeeze of lime.", "Salsa de soja, la misma cantidad, con unas gotas de lima.", [1, 6]]),
    s(/worcestershire/i, "Worcestershire sauce", "Salsa Worcestershire", ["For 1 tbsp: 2 tsp of soy sauce with 1 tsp of vinegar.", "Por 1 cda: 2 cdtas de salsa de soja con 1 cdta de vinagre.", [1, 6, 12]]),
    s(/hoisin/i, "Hoisin sauce", "Salsa hoisin", ["Soy sauce with honey, 2 parts to 1, and a pinch of five-spice.", "Salsa de soja con miel, 2 partes por 1, y una pizca de cinco especias.", [1, 6], "w"]),
    s(/mirin/i, "Mirin", "Mirin", ["For 1 tbsp: 1 tbsp of dry sherry or white wine with ½ tsp of sugar.", "Por 1 cda: 1 cda de jerez seco o vino blanco con ½ cdta de azúcar.", [12], "a"], ["For 1 tbsp: 1 tbsp of water with 1 tsp of sugar and a few drops of vinegar.", "Por 1 cda: 1 cda de agua con 1 cdta de azúcar y unas gotas de vinagre."]),
    s(/tamarind/i, "Tamarind paste", "Pasta de tamarindo", ["For 1 tbsp: 1 tbsp of lime juice with 1 tsp of brown sugar.", "Por 1 cda: 1 cda de zumo de lima con 1 cdta de azúcar moreno."]),
    s(/pomegranate molasses/i, "Pomegranate molasses", "Melaza de granada", ["Balsamic vinegar with honey, 2 parts to 1.", "Vinagre balsámico con miel, 2 partes por 1.", [12], "w"]),
    s(/mustard/i, "Dijon mustard", "Mostaza de Dijon", ["Wholegrain mustard, the same amount. English mustard is hotter: use half.", "Mostaza en grano, la misma cantidad. La inglesa pica más: usa la mitad.", [10]], ["A table without mustard: grated horseradish, half the amount.", "Mesa sin mostaza: rábano picante rallado, la mitad."]),
    s(/capers/i, "Capers", "Alcaparras", ["Green olives or gherkins, finely chopped.", "Aceitunas verdes o pepinillos, bien picados."]),
    s(/preserved lemon/i, "Preserved lemon", "Limón en conserva", ["For 1 lemon: the zest of a fresh one with ½ tsp of salt, cooked with the dish.", "Por 1 limón: la ralladura de uno fresco con ½ cdta de sal, cocinada en el guiso."]),
    s(/tahini/i, "Tahini", "Tahini", ["Unsweetened almond or cashew butter, the same amount.", "Crema de almendra o de anacardo sin azúcar, la misma cantidad.", [8]], ["Sunflower seed butter, the same amount.", "Crema de pipas de girasol, la misma cantidad."]),
    s(/peanut/i, "Peanut butter", "Crema de cacahuete", ["Almond butter, the same amount.", "Crema de almendra, la misma cantidad.", [8]], ["A table without nuts: sunflower seed butter, the same amount.", "Mesa sin frutos secos: crema de pipas de girasol, la misma cantidad."]),
  ]],
  ["Spices and herbs", [
    s(/garam masala/i, "Garam masala", "Garam masala", ["For 1 tsp: ½ tsp of cumin, ¼ tsp of coriander and a pinch each of cinnamon, cloves and pepper.", "Por 1 cdta: ½ cdta de comino, ¼ cdta de cilantro molido y una pizca de canela, clavo y pimienta."]),
    s(/curry powder/i, "Curry powder", "Curri en polvo", ["For 1 tbsp: 1 tsp each of cumin and coriander, ½ tsp of turmeric, ¼ tsp of ginger and a pinch of chilli.", "Por 1 cda: 1 cdta de comino y otra de cilantro molido, ½ cdta de cúrcuma, ¼ cdta de jengibre y una pizca de guindilla."]),
    s(/ras el hanout/i, "Ras el hanout", "Ras el hanout", ["Equal parts of cumin, coriander, ginger and sweet paprika, with a pinch of cinnamon.", "Comino, cilantro molido, jengibre y pimentón dulce a partes iguales, con una pizca de canela."]),
    s(/five-spice/i, "Five-spice powder", "Cinco especias chinas", ["Ground star anise, fennel seeds and cinnamon in equal parts, with a pinch of cloves and pepper.", "Anís estrellado, hinojo y canela molidos a partes iguales, con una pizca de clavo y pimienta."]),
    s(/allspice/i, "Ground allspice", "Pimienta de Jamaica", ["For 1 tsp: ½ tsp of cinnamon, ¼ tsp of nutmeg and ¼ tsp of cloves.", "Por 1 cdta: ½ cdta de canela, ¼ cdta de nuez moscada y ¼ cdta de clavo."]),
    s(/kashmiri/i, "Kashmiri chilli", "Chile de Cachemira", ["Sweet paprika with hot chilli powder, 3 parts to 1.", "Pimentón dulce con chile picante en polvo, 3 partes por 1."]),
    s(/chipotle/i, "Chipotle in adobo", "Chipotle en adobo", ["For 1 tbsp: 1 tsp of hot smoked paprika, 2 tsp of tomato paste and a few drops of vinegar.", "Por 1 cda: 1 cdta de pimentón ahumado picante, 2 cdtas de concentrado de tomate y unas gotas de vinagre."]),
    s(/harissa/i, "Harissa", "Harissa", ["For 1 tbsp: 2 tsp of tomato paste, 1 tsp of chilli flakes, a pinch of cumin and of caraway, and oil.", "Por 1 cda: 2 cdtas de concentrado de tomate, 1 cdta de copos de chile, una pizca de comino y de alcaravea, y aceite."]),
    s(/gochujang/i, "Gochujang", "Gochujang", ["For 1 tbsp: 2 tsp of sriracha with 1 tsp of miso and a pinch of sugar.", "Por 1 cda: 2 cdtas de sriracha con 1 cdta de miso y una pizca de azúcar.", [6]]),
    s(/smoked paprika/i, "Smoked paprika", "Pimentón ahumado", ["Sweet paprika, the same amount. The smoke goes missing: a little smoked bacon brings it back.", "Pimentón dulce, la misma cantidad. Falta el ahumado: un poco de beicon ahumado lo devuelve.", [], "p"], ["Sweet paprika with a pinch of ground cumin.", "Pimentón dulce con una pizca de comino molido."]),
    s(/saffron/i, "Saffron", "Azafrán", ["A pinch of turmeric gives the colour. The taste is not the same.", "Una pizca de cúrcuma da el color. El sabor no es el mismo."]),
    s(/^garlic/i, "Garlic", "Ajo", ["For 1 clove: ¼ tsp of dried garlic granules, added with the liquid.", "Por 1 diente: ¼ cdta de ajo seco granulado, añadido con el líquido."]),
    s(/^(fresh )?ginger\b/i, "Fresh ginger", "Jengibre fresco", ["For 1 tbsp of grated ginger: ¼ tsp of ground ginger. Good in stews and baking, weaker in a stir-fry.", "Por 1 cda de jengibre rallado: ¼ cdta de jengibre molido. Va bien en guisos y masas, menos en un salteado."]),
    s(/lemongrass/i, "Lemongrass", "Hierba limón", ["For 1 stalk: two strips of lemon peel. Take them out before serving.", "Por 1 tallo: dos tiras de piel de limón. Retíralas antes de servir."]),
    s(/^coriander(?! seed)|^coriander, small/i, "Fresh coriander", "Cilantro fresco", ["Flat parsley with a little lime zest.", "Perejil liso con un poco de ralladura de lima."]),
    s(/^parsley/i, "Parsley", "Perejil", ["Chives, or the pale leaves of celery, chopped.", "Cebollino, o las hojas claras del apio, picadas.", [9]]),
    s(/^(thyme|rosemary|sage|tarragon|basil(?! pesto)|dill)\b/i, "Fresh herbs", "Hierbas frescas", ["Dried ones: a third of the amount, added at the start so they soften.", "Secas: un tercio de la cantidad, añadidas al principio para que se ablanden."]),
    s(/^dried (oregano|marjoram|thyme|savory)/i, "Dried oregano", "Orégano seco", ["Marjoram, thyme and oregano, all dried, stand in for each other: the same amount.", "Mejorana, tomillo y orégano secos se cambian entre sí, la misma cantidad."]),
  ]],
  ["Vegetables, cans and grains", [
    s(/^shallots?/i, "Shallots", "Chalotas", ["Onion, the same weight, cut finer and cooked a little longer.", "Cebolla, el mismo peso, más picada y cocinada un poco más."]),
    s(/^leeks?/i, "Leek", "Puerro", ["Onion, a third less, cooked slowly without colour.", "Cebolla, un tercio menos, cocinada despacio y sin que se dore."]),
    s(/spring onion/i, "Spring onions", "Cebolletas", ["Chives, or a little red onion sliced very thin.", "Cebollino, o un poco de cebolla morada en láminas muy finas."]),
    s(/^celery$/i, "Celery", "Apio", ["Fennel bulb, the same amount. It also suits a table without celery.", "Bulbo de hinojo, la misma cantidad. También sirve en una mesa sin apio."]),
    s(/chopped tomatoes|passata/i, "Canned tomatoes", "Tomate en lata", ["Passata and chopped tomatoes stand in for each other. For passata, blend the chopped ones.", "El tomate triturado y el troceado se cambian entre sí. Para passata, tritura el troceado."], ["Ripe fresh tomatoes, a third more, cooked until the water is gone.", "Tomates frescos maduros, un tercio más, cocinados hasta que pierdan el agua."]),
    s(/tomato paste/i, "Tomato paste", "Concentrado de tomate", ["For 1 tbsp: 3 tbsp of passata, cooked down until thick.", "Por 1 cda: 3 cdas de tomate triturado, reducido hasta que espese."]),
    s(/coconut milk/i, "Coconut milk", "Leche de coco", ["Cream let down with the same amount of water.", "Nata rebajada con la misma cantidad de agua.", [7], "w"], ["Soya cream for cooking, the same amount.", "Nata de soja para cocinar, la misma cantidad.", [6]]),
    s(/white beans|cannellini|butter beans/i, "White beans", "Alubias blancas", ["Any other white bean or chickpeas, the same drained weight.", "Otra alubia blanca o garbanzos, el mismo peso escurrido."]),
    s(/kidney beans|black beans/i, "Kidney or black beans", "Alubias rojas o negras", ["They stand in for each other, the same drained weight. Pinto beans work too.", "Se cambian entre sí, el mismo peso escurrido. Las pintas también sirven."]),
    s(/bulgur/i, "Bulgur", "Bulgur", ["Couscous, the same amount. Pour boiling water over it instead of cooking it.", "Cuscús, la misma cantidad. Échale agua hirviendo en lugar de cocerlo.", [1]], ["A table without gluten: quinoa, the same amount, 15 minutes.", "Mesa sin gluten: quinoa, la misma cantidad, 15 minutos."]),
    s(/couscous/i, "Couscous", "Cuscús", ["Fine bulgur, the same amount.", "Bulgur fino, la misma cantidad.", [1]], ["A table without gluten: quinoa, the same amount, cooked for 15 minutes.", "Mesa sin gluten: quinoa, la misma cantidad, cocida 15 minutos."]),
    s(/pearl barley/i, "Pearl barley", "Cebada perlada", ["Pearled spelt, the same amount. It cooks a little faster.", "Espelta perlada, la misma cantidad. Se hace un poco antes.", [1]], ["A table without gluten: brown rice, the same amount.", "Mesa sin gluten: arroz integral, la misma cantidad."]),
    s(/pine nuts/i, "Pine nuts", "Piñones", ["Flaked almonds, toasted, the same amount.", "Almendras laminadas tostadas, la misma cantidad.", [8]], ["A table without nuts: toasted sunflower seeds.", "Mesa sin frutos secos: pipas de girasol tostadas."]),
    s(/walnuts|hazelnuts|cashew|almonds(?!.*ground)/i, "Nuts", "Frutos secos", ["Another nut, the same amount.", "Otro fruto seco, la misma cantidad.", [8]], ["A table without nuts: toasted pumpkin or sunflower seeds.", "Mesa sin frutos secos: pipas de calabaza o de girasol tostadas."]),
  ]],
  ["Meat and fish", [
    s(/beef chuck|stewing beef|beef shin|beef flank|beef brisket/i, "Stewing beef", "Ternera para guisar", ["Another stewing cut, the same weight: shin, neck, brisket or chuck. It is ready when a fork goes in easily, not by the clock.", "Morcillo, cuello, pecho o aguja, el mismo peso. Está hecha cuando el tenedor entra fácil, no por el reloj.", [], "b"]),
    s(/bacon/i, "Smoked bacon", "Beicon ahumado", ["Smoked ham or pancetta, the same weight.", "Jamón ahumado o panceta, el mismo peso.", [], "p"], ["Without pork: smoked turkey with a spoon of oil in the pan.", "Sin cerdo: pavo ahumado con una cucharada de aceite en la sartén.", [], "c"], ["Without meat: mushrooms fried until brown, with ½ tsp of smoked paprika.", "Sin carne: champiñones bien dorados, con ½ cdta de pimentón ahumado."]),
    s(/chorizo/i, "Chorizo", "Chorizo", ["Pork mince with 2 tsp of smoked paprika and 1 clove of garlic for 250 g.", "Carne picada de cerdo con 2 cdtas de pimentón ahumado y 1 diente de ajo por 250 g.", [], "p"]),
    s(/hake|\bcod\b/i, "White fish", "Pescado blanco", ["Haddock, pollock or any firm white fish, the same weight. It is done at 60 °C inside.", "Abadejo, carbonero u otro pescado blanco firme, el mismo peso. Está hecho a 60 °C en el centro.", [4], "f"]),
    s(/salmon/i, "Salmon", "Salmón", ["Trout fillet, the same weight. It is thinner, so it needs less time.", "Filete de trucha, el mismo peso. Es más fino y necesita menos tiempo.", [4], "f"]),
    s(/turkey mince|beef mince|pork mince|lamb mince|^mince/i, "Mince", "Carne picada", ["Another mince, the same weight. Poultry is leaner: add a spoon of oil. Cook every mince to 75 °C.", "Otra carne picada, el mismo peso. La de ave es más magra: añade una cucharada de aceite. Cocina toda carne picada a 75 °C.", [], "bplc"], ["Without meat: cooked brown lentils, the same weight as the raw mince.", "Sin carne: lentejas pardinas cocidas, el mismo peso que la carne cruda."]),
  ]],
];
export const SUBS: Sub[] = SUB_GROUPS.flatMap(([, l]) => l);

const MEAT = "pblcf", ANIMAL = [2, 3, 4, 7, 14];
/** An answer the table can eat: "yoghurt" is not for a table without milk. */
export function subFits([, , al = [], m = ""]: SubOpt, e: Eat): boolean {
  if (al.some((a) => e.al.includes(a))) return false;
  // a choice of several meats stays while one of them is still allowed
  const meats = [...m].filter((c) => MEAT.includes(c));
  if (meats.length && (e.no.includes("v") || e.no.includes("w") || meats.every((c) => e.no.includes(c)))) return false;
  if (e.no.includes("w") && (m.includes("w") || al.some((a) => ANIMAL.includes(a)))) return false;
  return !(m.includes("a") && e.no.includes("a"));
}
/** The answer for a product by its English name, or nothing. */
export const subOf = (en: string): Sub | undefined => SUBS.find((x) => x.re.test(en));
export interface Swap { name: string; o: string[] }
/** Every product of a dish that has an answer for this table: the name as it stands in the list, once each. */
export function subsFor(names: [string, string][], e: Eat, l: Lang): Swap[] {
  const seen = new Set<Sub>();
  return names.flatMap((n) => { const x = subOf(n[0]); if (!x || seen.has(x)) return []; const o = x.o.filter((y) => subFits(y, e)); if (!o.length) return []; seen.add(x); return [{ name: loc(n, l), o: o.map((y) => loc([y[0], y[1]], l)) }]; });
}
/** For the tool: the groups with what matches the words typed, in either language. */
export function findSubs(q: string, e: Eat, l: Lang): { g: string; rows: Swap[] }[] {
  const ws = fold(q).split(/[^a-z0-9]+/).filter((w) => w.length > 1);
  return SUB_GROUPS.map(([g, list]) => ({ g, rows: list.filter((x) => !ws.length || ws.every((w) => fold(x.n.join(" ")).includes(w)) || x.re.test(q.trim())).map((x) => ({ name: loc(x.n, l), o: x.o.filter((y) => subFits(y, e)).map((y) => loc([y[0], y[1]], l)) })).filter((x) => x.o.length) })).filter((x) => x.rows.length);
}
