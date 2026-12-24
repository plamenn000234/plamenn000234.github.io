// Kitchen words of the tech cards in plain words, for people who cook at home.
// Each entry: the word as the reader will look for it, what finds it in the method, what it means and what to do at home.
import { t as tx } from "./i18n.svelte";
import { region } from "./region";
import { usWords } from "./usWords";
const W: [string, RegExp, string][] = [
  ["GN", /\bGN\b/, "A steel container from a professional kitchen. At home use a roasting tin or an oven dish where the food lies as deep as the recipe says."],
  ["Combi", /\bcombi\b/i, "A professional oven that also steams. At home use the fan oven at the same temperature. For steam alone, use a steamer basket over boiling water."],
  ["Convection", /\bconvection\b/i, "A fan oven. Without a fan, set the oven 20 °C higher."],
  ["Core", /\bcore\b(?! ?(and|the|them|out|each|or)\b)[^.;]{0,30}°C|°C (at the |in the )?core\b/i, "The temperature in the middle of the thickest part. Check it with a probe thermometer."],
  ["(record)", /\(record\)/, "A professional kitchen writes this temperature down. At home it is enough to check it."],
  ["Hold hot", /\bhold\b[^.;]{0,24}(≥|above|at) ?6[035]/i, "Keep the food hot for a buffet. At home serve it at once, or cool it and put it in the fridge."],
  ["Blast-chill", /blast[- ]chill|cook-chill|chill (it )?to below 10|below 10 °C within/i, "Cool cooked food fast. At home spread it in shallow boxes and put it in the fridge as soon as it stops steaming, within 2 hours."],
  ["Regenerate", /\bregen(erat\w*)?\b/i, "Heat up food that was cooked and chilled earlier."],
  ["Chafing dish", /\bchafing/i, "A buffet dish that keeps food hot. At home serve from the pan."],
  ["Sweat", /\bsweat\b/i, "Cook gently in a little fat until soft, without browning."],
  ["Deglaze", /\bdeglaz/i, "Pour liquid into the hot pan and scrape up the brown bits: that is where the taste is."],
  ["Reduce", /\breduce\b[^.;]{0,30}\b(by|to|half|third|until|thick|syrup)|;\s*reduce[;.]/i, "Boil without a lid until there is less liquid and it tastes stronger."],
  ["Blanch", /\bblanch/i, "Boil for a short time, usually before cooling in cold water."],
  ["Refresh", /\brefresh(ed)?\b|\bshock\b/i, "Cool at once in iced water, so the food stops cooking and stays bright."],
  ["Pass, chinois", /\bpass(ed)? through\b|[;.] pass[;.]|\bchinois\b|\btamis\b|\bdrum sieve\b/i, "Push through a fine sieve until smooth. A chinois and a tamis are kinds of fine sieve."],
  ["Mount with butter", /\bmount(ed)?\b[^.;]{0,24}butter/i, "Take the sauce off the heat and stir in cold butter in pieces. Do not boil it again."],
  ["Emulsify", /\bemulsif/i, "Beat fat and liquid together until they make one smooth sauce."],
  ["Nappe", /\bnappe\b/i, "Thick enough to coat the back of a spoon."],
  ["Jus", /\bjus\b/i, "Meat juices or stock boiled down to a thin, strong gravy."],
  ["Roux", /\broux\b/i, "Butter and flour cooked together to thicken a sauce."],
  ["Liaison", /\bliaison\b/i, "Egg yolks with cream or yoghurt that thicken a sauce at the end. Do not boil it after that."],
  ["Temper", /\btemper(ed)?\b(?=[^.]{0,50}(yolk|egg|yog|starch|soup|sauce|hot (milk|broth|cream)))|(yolk|egg|yog)[^.]{0,60}\btemper(ed)?\b(?! ?atur)/i, "Stir a little hot liquid into the eggs, cream or yoghurt first, then pour it all back into the pan. This way they do not curdle."],
  ["Temper the chocolate", /\btemper(ed)?\b[^.;]{0,24}chocolate|chocolate[^.;]{0,24}\btemper(ed)?\b(?! ?atur)/i, "Melt chocolate, cool it and warm it a little, so it sets hard and shiny."],
  ["Bain-marie", /\bbain[- ]marie\b|\bwater bath\b/i, "A bowl over simmering water, or a dish standing in hot water in the oven."],
  ["Sous vide", /\bsous[- ]vide\b/i, "Cooked in a sealed bag in water kept at an exact temperature. It needs a sous-vide stick."],
  ["Vacuum", /\bvacuum\b/i, "Sealed in a bag without air. At home use a zip bag and press the air out."],
  ["Salamander", /\bsalamander\b/i, "A strong grill that heats from above. At home use the hot grill of your oven."],
  ["Plancha", /\bplancha\b/i, "A flat steel griddle. At home use a heavy frying pan, very hot."],
  ["Render", /\brender(s|ed)?\b/i, "Cook slowly until the fat melts out of the meat."],
  ["Baste", /\bbast(e|ing)\b/i, "Spoon the hot fat or juices over the food while it cooks."],
  ["Confit", /\bconfit\b/i, "Cooked slowly in fat at a low temperature."],
  ["Cartouche", /\bcartouche\b/i, "A circle of baking paper laid right on the food, so it does not dry out."],
  ["Mirepoix", /\bmirepoix\b/i, "Onion, carrot and celery cut roughly, the base of many stocks and stews."],
  ["Brunoise", /\bbrunoise\b/i, "Very small cubes, 2–3 mm."],
  ["Julienne", /\bjulienne\b/i, "Thin sticks like matches."],
  ["Chiffonade", /\bchiffonade\b/i, "Leaves rolled up and cut into thin ribbons."],
  ["Concassé", /\bconcass/i, "Tomatoes peeled, seeded and chopped."],
  ["Mandoline", /\bmandoline\b/i, "A slicer with a fixed blade. A sharp knife works too. Always use the guard."],
  ["Bloom the gelatine", /\bbloom\w*[^.;]{0,40}gelatin|gelatin\w*[^.;]{0,30}\bbloom/i, "Soak the gelatine in cold water for about 5 minutes until soft."],
  ["Bloom the spices", /\bbloom\b(?=[^.;]{0,30}(spice|cumin|paprika|curry|chilli|masala|coriander))/i, "Warm the spices in hot fat for a moment until you smell them."],
  ["Prove", /\bprove\b|\bproof\b/i, "Leave the dough in a warm place to rise."],
  ["Dock", /\bdock(ed)?\b/i, "Prick the pastry all over with a fork, so it stays flat."],
  ["Blind-bake", /\bblind[- ]bak/i, "Bake the empty pastry case first, with baking paper and dry beans inside."],
  ["Panade", /\bpanade\b/i, "A thick paste of bread or flour with liquid."],
  ["To the ribbon", /\bribbon stage|\b(to|to the|to a|thick) ribbon\b/i, "Whisk until the mix falls from the whisk in a band that stays on top for a few seconds."],
  ["Soft peak", /\bsoft peak/i, "Whisk until the tip bends over when you lift the whisk."],
  ["Quenelle", /\bquenelle/i, "An oval shaped with two spoons. A spoonful is fine at home."],
  ["Macerate", /\bmacerat/i, "Leave in sugar or alcohol until the juice comes out."],
];
/** The kitchen words a method uses, in the order the cook meets them. */
export function plainWords(steps: string[]): { w: string; t: string }[] {
  const text = steps.join(" \n");
  return W.map(([w, re, t]) => ({ w, t, at: text.search(re) })).filter((x) => x.at >= 0).sort((a, b) => a.at - b.at).map(({ w, t }) => ({ w, t }));
}
/** What a word means, in the reader's language and region. */
export const plainText = (t: string) => { const s = usWords(tx(t)); return region() === "us" ? s.replace("20 °C", "35 °F") : s; };
/** The whole list, for the tests and the website (tools/export_site_data.mjs). */
export const PLAIN = W;
