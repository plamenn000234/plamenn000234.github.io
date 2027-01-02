// "Milk" typed by hand stands with the cheese and the eggs, not at the bottom of the list. Words only, so the other phone, without the recipe library, sorts the same way.
import { fold } from "./util";

/** By shop section (SECS): words in English | words in Spanish. Two words win over one ("coconut milk" is a can). `-1` = not food. */
const W: [sec: number, en: string, es: string][] = [
  [0, "meat,beef,steak,mince,pork,lamb,veal,chicken,turkey,duck,bacon,ham,sausage,chorizo,salami,prosciutto,pancetta,burger,rib,hot dog,meatball", "carne,ternera,filete,cerdo,cordero,pollo,pavo,pato,beicon,bacon,jamon,salchicha,chorizo,salchichon,costilla,hamburguesa,albondiga,lomo,panceta,picada,fuet"],
  [1, "fish,salmon,tuna,cod,haddock,trout,sea bass,mackerel,sardine,prawn,shrimp,mussel,squid,crab,lobster,octopus,anchovy,hake,fish finger,tuna steak,salmon steak", "pescado,salmon,atun,bacalao,merluza,trucha,lubina,caballa,sardina,gamba,langostino,mejillon,calamar,cangrejo,pulpo,anchoa,boqueron,dorada"],
  [2, "milk,cheese,butter,yogurt,yoghurt,cream,egg,cheddar,mozzarella,parmesan,feta,halloumi,ricotta,mascarpone,quark,skyr,kefir,margarine,ice cream,sour cream,chocolate milk,cream cheese,brie,paneer,gruyere", "leche,queso,mantequilla,yogur,nata,huevo,mozzarella,parmesano,feta,requeson,kefir,margarina,helado,cuajada,batido,bebida de avena,bebida de soja,leche de avena"],
  [3, "apple,banana,orange,lemon,lime,pear,grape,berry,strawberry,blueberry,raspberry,melon,watermelon,mango,pineapple,kiwi,peach,plum,avocado,tomato,potato,onion,garlic,carrot,celery,cucumber,pepper,chilli,courgette,zucchini,aubergine,eggplant,broccoli,cauliflower,cabbage,spinach,lettuce,salad,rocket,kale,leek,mushroom,pea,green bean,sweetcorn,beetroot,radish,pumpkin,squash,ginger,asparagus,fennel,spring onion,shallot,fruit,vegetable,veg,tofu,red pepper,green pepper,yellow pepper,grapefruit,cherry,fig,artichoke,frozen berry,parsnip,turnip,swede,chard,pomegranate,pomegranate seed,cranberry,edamame,okra,lemongrass,pak choi,apricot,nectarine,papaya,celeriac,jalapeno",
    "manzana,platano,naranja,limon,lima,pera,uva,fresa,arandano,frambuesa,melon,sandia,mango,pina,kiwi,melocoton,ciruela,aguacate,tomate,patata,cebolla,ajo,zanahoria,apio,pepino,pimiento,calabacin,berenjena,brocoli,coliflor,repollo,col,espinaca,lechuga,ensalada,rucula,puerro,champinon,seta,guisante,judia verde,maiz,remolacha,rabano,calabaza,jengibre,esparrago,hinojo,cebolleta,chalota,fruta,verdura,tofu,mandarina,pomelo,cereza,higo,alcachofa,boniato,chile,acelga,nabo,granada,frutos rojo,albaricoque,nectarina,papaya,chirivia"],
  [4, "basil,parsley,coriander,cilantro,dill,mint,chive,thyme,rosemary,sage,tarragon,herb", "albahaca,perejil,cilantro,eneldo,menta,hierbabuena,cebollino,tomillo,romero,salvia,estragon,hierba"],
  [5, "bread,roll,bagel,wrap,tortilla,pitta,pita,toast,baguette,croissant,pasta,spaghetti,noodle,rice,couscous,bulgur,quinoa,lentil,chickpea,bean,flour,sugar,yeast,oat,cereal,muesli,granola,porridge,biscuit,cookie,cracker,crisp,chip,popcorn,chocolate,sweet,candy,cake,nut,almond,walnut,cashew,peanut,seed,raisin,honey,jam,passata,coconut milk,peanut butter,almond butter,can,tin,tinned,canned,tinned tuna,canned tuna,tinned tomato,chopped tomato,tomato paste,tomato puree,potato crisp,potato chip,baking powder,baking soda,breadcrumb,panko,cornflour,cornstarch,syrup,milk chocolate,stuffing,marmalade,tortilla chip,hot chocolate,cocoa,protein powder,gnocchi,potato gnocchi,lasagne,lasagna,lasagne sheet,penne,macaroni,cannelloni,tagliatelle,polenta,pastry,hazelnut,pistachio,pecan,chestnut,date,sultana,prune,dried fruit,dried apricot,dried mushroom,barley,bun,burger bun,gelatine,miso,sauerkraut,molasse,treacle,split pea,tea cake,rice cake,water chestnut,bicarbonate of soda,corn flake",
    "pan,bollo,tortita,tostada,baguette,cruasan,pasta,espagueti,macarron,fideo,arroz,cuscus,bulgur,quinoa,lenteja,garbanzo,alubia,judia,harina,azucar,levadura,avena,cereal,galleta,palomita,chocolate,caramelo,chuche,bizcocho,nuez,almendra,anacardo,cacahuete,semilla,pipa,pasa,miel,mermelada,leche de coco,crema de cacahuete,lata,conserva,bote,atun en lata,tomate frito,tomate triturado,patata frita,pan rallado,maicena,sirope,cacao,turron,noqui,lasana,penne,polenta,hojaldre,masa quebrada,avellana,pistacho,castana,datil,orejon,gelatina,miso,bicarbonato,cebada,tomate troceado,concentrado de tomate,tomate concentrado"],
  [6, "oil,vinegar,salt,black pepper,white pepper,spice,cumin,paprika,turmeric,cinnamon,nutmeg,oregano,curry powder,bay leaf,garam masala,chilli powder,chilli flake,sauce,ketchup,mayonnaise,mayo,mustard,pesto,soy sauce,hot sauce,tahini,harissa,salsa,hummus,gravy,coffee,tea,juice,water,beer,wine,cola,coke,lemonade,soda,squash drink,dried herb,dried basil,dried mint,dried thyme,dried parsley,dried rosemary,dried sage,dried dill,garlic powder,onion powder,ground ginger,ground coriander,tomato ketchup,fish sauce,caper,olive,gherkin,pickle,vanilla,vanilla extract,tea bag,clove,allspice,caraway,marjoram,cardamom,star anise,bay leave,curry paste,fennel seed,cumin seed,mustard seed,coriander seed,chilli paste,chilli oil,peppercorn,seasoning,mirin,salad dressing,dressing,ras el hanout,mulled wine,kombucha,smoothie,squash juice,saffron",
    "aceite,vinagre,sal,pimienta,especia,comino,pimenton,curcuma,canela,nuez moscada,oregano,curry,laurel,salsa,ketchup,mayonesa,mostaza,pesto,tahini,hummus,cafe,te,infusion,zumo,agua,cerveza,vino,refresco,cola,limonada,gaseosa,aceituna,alcaparra,pepinillo,vainilla,tomillo seco,ajo en polvo,guindilla seca,copos de chile,chile en polvo,clavo,cardamomo,anis,curri,menta seca,jengibre molido,cilantro molido,azafran,romero seco,te verde,te negro"],
  [7, "stock,broth,bouillon,stock cube,stock pot", "caldo,cubito,fumet"],
  [-1, "paper,foil,cling film,liquid,soap,shampoo,detergent,sponge,bag,battery,cat,dog,bin,toothpaste,wipe,tissue,nappy,napkin,candle,bulb,cleaner,bleach,tablet,medicine,toilet,frying pan,kitchen roll,toilet roll,food", "papel,aluminio,film,jabon,champu,detergente,esponja,bolsa,pila,gato,perro,basura,dentifrico,toallita,panuelo,panal,servilleta,vela,bombilla,limpiador,lejia,pastilla,medicina,lavavajillas,suavizante"],
];
/** One form for "tomatoes" and "tomato", "limones" and "limón". */
const one = (w: string) => w.replace(/(ies)$/, "y").replace(/(?<=(o|ch|sh|ss|x|[aeiou][lnrdzc]))es$/, "").replace(/(?<=[a-z]{2}[^s])s$/, "");
const stem = (s: string) => fold(s).replace(/[^a-z ]+/g, " ").trim().split(/\s+/).map(one).join(" ");
let maps: Map<string, number>[] | null = null;
const words = () => (maps ||= [1, 2].map((i) => new Map(W.flatMap((r) => String(r[i]).split(",").map((x) => [stem(x), r[0]] as [string, number])))));

/** The shop section of a product typed by hand, -1 = none. `known` = what the recipes say about a name. */
export function aisle(name: string, known?: (n: string) => number): number {
  const w = stem(name).split(" "), [en, es] = words();
  for (let n = Math.min(3, w.length); n; n--) {
    // the last English word names the thing (orange juice), in Spanish the first one does (zumo de naranja)
    for (let i = w.length - n; i >= 0; i--) { const s = en.get(w.slice(i, i + n).join(" ")); if (s !== undefined) return s; }
    for (let i = 0; i + n <= w.length; i++) { const s = es.get(w.slice(i, i + n).join(" ")); if (s !== undefined) return s; }
  }
  return known?.(name) ?? -1;
}
/** Your own lines among the sections of the shop; `rest` = what has no section here. */
export function putOwn<T extends { n: string }>(secs: T[][], own: T[], known?: (n: string) => number): { secs: T[][]; rest: T[] } {
  const out = secs.map((s) => [...s]), rest: T[] = [];
  for (const x of own) { const i = aisle(x.n, known); (out[i] || rest).push(x); }
  return { secs: out, rest };
}
