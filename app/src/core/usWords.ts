// The home recipes are written in British English. In the US the same text uses the names people see in their shop:
// eggplant, zucchini, ground beef, cilantro, broiler. Only what is shown changes: keys, matching and the data stay as they are.
import { region } from "./region";

// Order matters: the longer names come before the words inside them.
const W: [RegExp, string][] = [
  [/aubergines? \((eggplants?)\)/gi, "$1"], [/courgettes? \((zucchini)\)/gi, "$1"], [/cornflour \((cornstarch)\)/gi, "$1"], [/butter beans \((lima beans)\)/gi, "$1"],
  [/aubergines/gi, "eggplants"], [/aubergine/gi, "eggplant"], [/courgettes?/gi, "zucchini"], [/cornflour/gi, "cornstarch"], [/butter beans/gi, "lima beans"],
  [/mince, half beef, half pork/gi, "ground meat, half beef, half pork"], [/\b(beef|turkey|lamb|pork|chicken) mince\b/gi, "ground $1"], [/scottish mince\b/gi, "Scottish ground beef"], [/\bmince\b/gi, "ground meat"],
  [/(?<!ground )\bcoriander\b/gi, "cilantro"], [/spring onion/gi, "green onion"],
  [/tomato passata/gi, "strained tomatoes (passata)"], [/(?<!\()\bpassata\b/gi, "strained tomatoes"],
  [/^chilli powder/gi, "pure chile powder"], [/\b(beef|bean|potato) chilli\b/gi, "$1 chili"], [/\bchilli\b/gi, "chile"],
  [/\b(red|green) pepper(s?)\b/gi, "$1 bell pepper$2"], [/with peppers\b/gi, "with bell peppers"], [/chile flakes/gi, "red pepper flakes"],
  [/yoghurt/gi, "yogurt"], [/soured cream/gi, "sour cream"], [/^cream, 35% fat/gi, "heavy cream"], [/mature cheddar/gi, "sharp cheddar"],
  [/sweetcorn/gi, "corn"], [/floury potatoes/gi, "russet potatoes"], [/mixed salad leaves/gi, "mixed salad greens"], [/beef shin/gi, "beef shank"], [/gherkins/gi, "dill pickles"], [/\bgherkin\b/gi, "dill pickle"], [/\bprawns\b/gi, "shrimp"], [/giant couscous/gi, "pearl couscous"],
  [/flaked almonds/gi, "sliced almonds"], [/ground almonds/gi, "almond flour"], [/sultanas/gi, "golden raisins"], [/wholegrain/gi, "whole-grain"], [/\bfilo\b/gi, "phyllo"], [/, stoned/gi, ", pitted"],
  [/\bsoya\b/gi, "soy"], [/lasagne/gi, "lasagna"], [/oat flapjacks/gi, "chewy oat bars"], [/^chips\b/gi, "fries"], [/\bhot grill\b/gi, "hot broiler"],
  [/\btray(s?)\b/gi, "sheet pan$1"], [/\btin\b/gi, "pan"], [/lengthways/gi, "lengthwise"], [/favourite/gi, "favorite"], [/coeliac/gi, "celiac"], [/icing sugar/gi, "powdered sugar"], [/paper cases/gi, "paper liners"], [/desiccated coconut/gi, "unsweetened shredded coconut"], [/\bpitta\b/gi, "pita"], [/colour/gi, "color"], [/flavour/gi, "flavor"], [/sulphite/gi, "sulfite"],
  [/\b1-litre\b/gi, "1-quart"], [/\bboth minces\b/gi, "both ground meats"], [/\bto the boil\b/gi, "to a boil"], [/black treacle or molasses/gi, "molasses"], [/\b(black )?treacle\b/gi, "molasses"], [/shortcrust pastry, ready-rolled/gi, "pie crust, store-bought"], [/shortcrust pastry/gi, "pie crust"], [/puff pastry, ready-rolled/gi, "puff pastry, store-bought sheet"], [/ready-rolled/gi, "store-bought"],
];
const seen = new Map<string, string>();
/** An English home text for this kitchen: unchanged in Europe and the UK, in American words in the US. */
export function usWords(text: string): string {
  if (!text || region() !== "us") return text;
  let t = seen.get(text);
  if (t === undefined) {
    t = W.reduce((a, [re, to]) => a.replace(re, (m, ...g) => {
      const s = to.replace(/\$(\d)/g, (_, i) => g[Number(i) - 1] ?? "").replace(/^(ground|strained) (Beef|Turkey|Lamb|Pork|Chicken)/, (_, x, y) => x + " " + y.toLowerCase());
      return /^\p{Lu}/u.test(m) ? s[0].toUpperCase() + s.slice(1) : s;
    }), text);
    seen.set(text, t);
  }
  return t;
}
