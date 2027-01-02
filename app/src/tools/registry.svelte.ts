// Every tool has the same shape, so search, Today, pins and the recipe tool strip pick it up on their own.
import { who } from "../core/who.svelte";
import type { Component } from "svelte";
import type { Recipe, Detail } from "../core/catalog";
import { read, KEYS } from "../core/store.svelte";
import { fold } from "../core/util";
import { t as tx, lang } from "../core/i18n.svelte";

export interface FromRecipe { r: Recipe; d: Detail | null; portions: number; raw: number; cooked: number | null; costPortion: number | null }
export interface ToolDef {
  id: string; name: string; home?: string; group: string; icon: string; desc: string; kw: string;
  load: () => Promise<{ default: Component<any> }>;
  learn?: boolean;               // needs learn.json tables
  fromRecipe?: (x: FromRecipe) => Record<string, any> | null;
  hide?: () => boolean;          // not on the Tools screen (still opens by link, pin and search)
}
export const TOOL_GROUPS = ["Calculate", "Heat & time", "Salt & texture", "Money", "Safety", "Reference"];

export const TOOLS: ToolDef[] = [
  { id: "yield", name: "Yield & trim", group: "Calculate", icon: "tool-yield", desc: "Raw to cooked, gross to net, trim loss", kw: "loss shrink raw cooked trim weight", learn: true,
    load: () => import("./Yield.svelte"), fromRecipe: (x) => ({ raw: x.raw || 1000, need: "" }) },
  { id: "bakers", name: "Baker's percentage", group: "Calculate", icon: "wheat", desc: "Dough from pieces × weight", kw: "bread pizza pasta dough flour hydration", learn: true,
    load: () => import("./Bakers.svelte") },
  { id: "buffet", name: "Buffet planner", hide: () => true, group: "Calculate", icon: "buffet", desc: "Guests × grams × K", kw: "guests grams per person banquet quantity", learn: true,
    load: () => import("./Buffet.svelte") },
  { id: "doneness", name: "Doneness & resting", group: "Heat & time", icon: "thermo", desc: "Pull temperatures and resting times", kw: "steak temperature core rare medium well rest probe pork chicken poultry duck fish salmon tuna", learn: true,
    load: () => import("./Doneness.svelte") },
  { id: "sousvide", name: "Sous-vide", group: "Heat & time", icon: "tool-sousvide", desc: "Bath, time and salt by product", kw: "water bath vacuum bag low temperature", learn: true,
    load: () => import("./SousVide.svelte"), fromRecipe: (x) => ({ w: x.raw || 1000 }) },
  { id: "salt", name: "Salt & brine", group: "Salt & texture", icon: "tool-salt", desc: "Dry salt, brines and salt by dish", kw: "brine cure seasoning percent", learn: true,
    load: () => import("./Salt.svelte"), fromRecipe: (x) => ({ m: 1, i: 0, w: x.cooked || x.raw || 1000 }) },
  { id: "gel", name: "Gels & thickeners", group: "Salt & texture", icon: "tool-gel", desc: "Gelatin, agar, starch, roux, xanthan", kw: "gelatin gelatine sheets leaves bloom agar jelly panna cotta mousse terrine aspic starch cornstarch roux xanthan thicken sauce gel",
    load: () => import("./Gel.svelte"), fromRecipe: (x) => ({ w: x.cooked || x.raw || 1000 }) },
  { id: "cost", name: "Food cost & price", group: "Money", icon: "tool-price", desc: "Menu price from cost and target %", kw: "food cost menu price margin vat profit",
    load: () => import("./Cost.svelte"), fromRecipe: (x) => (x.costPortion ? { c: Math.round(x.costPortion * 100) / 100 } : null) },
  { id: "menu", name: "Menu engineering", hide: () => !read<any>(KEYS.stock, {}).on, group: "Money", icon: "tool-menu", desc: "Stars, plowhorses, puzzles and dogs from sales", kw: "menu engineering mix sales popularity profit margin contribution star dog puzzle plowhorse analysis",
    load: () => import("./MenuMix.svelte") },
  { id: "convert", name: "Unit converter", group: "Calculate", icon: "calc", desc: "Grams, cups, spoons, ounces, °F, eggs", kw: "convert conversion cup cups spoon tablespoon teaspoon ounce oz pound lb fahrenheit density volume ml egg",
    load: () => import("./Convert.svelte") },
  { id: "pans", name: "Pan & GN resize", home: "Change the tin size", group: "Calculate", icon: "kitchen", desc: "Scale a recipe to another pan or tin", kw: "gastronorm gn pan tray tin round square size scale area hotel pan",
    load: () => import("./Pans.svelte") },
  { id: "trim", name: "Yield & trim", hide: () => true, group: "Calculate", icon: "tool-trim", desc: "Trim loss, what to buy, cost of a net kilo", kw: "brutto netto gross net trim waste peel clean fillet bone yield purchase",
    load: () => import("./Trim.svelte"), fromRecipe: (x) => ({ m: 1, w: Math.round((x.raw || 1000) / 100) / 10 }) },
  { id: "subs", name: "Replacements", home: "What to use instead", group: "Calculate", icon: "instead", desc: "No buttermilk, no wine, no eggs: what to use and how much", kw: "substitute substitution replace replacement swap instead missing out of buttermilk cream egg wine butter milk vegan dairy free gluten free allergy",
    load: () => import("./Subs.svelte") },
  { id: "ratios", name: "Base ratios", group: "Calculate", icon: "book", desc: "Vinaigrette, roux, doughs, custards by weight", kw: "ratio ratios vinaigrette mayonnaise roux pasta dough choux shortcrust crepe custard anglaise brine pickle risotto polenta rice",
    load: () => import("./Ratios.svelte") },
  { id: "par", name: "Par level", hide: () => !read<any>(KEYS.stock, {}).on, group: "Calculate", icon: "stock", desc: "How much to prep or order", kw: "par level prep order stock safety mise en place forecast",
    load: () => import("./Par.svelte") },
  { id: "oven", name: "Oven converter", group: "Heat & time", icon: "tool-oven", desc: "Fan, conventional, °F, gas mark", kw: "oven fan convection combi conventional fahrenheit gas mark trays time",
    load: () => import("./Oven.svelte") },
  { id: "thaw", name: "Thawing", group: "Heat & time", icon: "timer", desc: "Safe times by product and weight", kw: "thaw thawing defrost frozen freezer turkey fridge water",
    load: () => import("./Thaw.svelte") },
  { id: "pastry", name: "Sugar & chocolate", group: "Salt & texture", icon: "tool-pastry", desc: "Brix, sugar stages, tempering", kw: "pastry sugar syrup brix sorbet caramel stages soft ball crack chocolate tempering temper",
    load: () => import("./Pastry.svelte") },
  { id: "cure", name: "Cure & nitrite", group: "Salt & texture", icon: "tool-salt", desc: "Curing salt for a safe nitrite dose", kw: "cure curing salt nitrite prague powder pink salt pokelsalz bacon ham sausage salami charcuterie brine equilibrium ppm mg/kg",
    load: () => import("./Cure.svelte"), fromRecipe: (x) => ({ w: x.raw || 1000 }) },
  { id: "gelato", name: "Gelato balance", group: "Salt & texture", icon: "tool-pastry", desc: "Solids, fat, sugars, PAC and POD", kw: "gelato ice cream sorbet pac pod balance sugar dextrose solids fat frozen dessert",
    load: () => import("./Gelato.svelte"), fromRecipe: () => ({}) },
  { id: "bar", name: "Drinks ABV & batch", group: "Calculate", icon: "calc", desc: "Strength after dilution, event batches", kw: "cocktail abv alcohol strength dilution batch punch bar units spirits",
    load: () => import("./Bar.svelte"), fromRecipe: () => ({}) },
  { id: "shelf", name: "Shelf life & labels", group: "Safety", icon: "tool-label", desc: "Use-by date, day dots, FIFO", kw: "shelf life use by expiry label fifo day dot date haccp storage",
    load: () => import("./Shelf.svelte") },
  { id: "glossary", name: "Kitchen glossary", hide: () => true, group: "Reference", icon: "learn-glossary", desc: "300+ terms · EN BG RU ES DE", kw: "translate bulgarian russian spanish german terms dictionary", learn: true,
    load: () => import("./Glossary.svelte") },
];
/** Some names are kitchen talk: a home cook sees the plain one. */
export const toolName = (t: ToolDef) => (who.home && t.home) || t.name;
/** What a Spanish kitchen types when it looks for a tool; the names and lines of the tools are searched in Spanish too. */
const KW_ES: Record<string, string> = {
  yield: "merma mermas rendimiento limpieza desperdicio crudo cocido peso bruto neto", bakers: "pan pizza masa madre harina hidratacion panadero porcentaje", buffet: "bufe invitados comensales gramos por persona cantidad banquete",
  doneness: "punto de la carne temperatura interna sonda poco hecho al punto muy hecho reposo filete chuleton solomillo cerdo pollo pavo pato salmon atun", sousvide: "vacio bano maria bolsa baja temperatura ronner", salt: "sal salmuera sazonar porcentaje salar",
  gel: "gelatina hojas laminas agar espesante espesar almidon maicena roux xantana panna cotta terrina", cost: "precio coste escandallo margen iva beneficio carta venta", menu: "ingenieria de menu ventas margen estrella popularidad carta",
  convert: "convertir conversion medidas tazas cucharadas cucharaditas onzas libras gramos mililitros huevos", pans: "molde bandeja gastronorm tamano redondo cuadrado escalar", trim: "merma bruto neto limpieza hueso compra kilo limpio",
  subs: "sustituir sustituto sustitutos reemplazar cambiar en lugar de sin huevo sin mantequilla nata", ratios: "proporcion proporciones basicas vinagreta mayonesa roux masa choux quebrada crepes natillas crema inglesa", par: "pedido existencias minimo cuanto preparar prevision",
  oven: "horno aire ventilador conveccion temperatura grados fahrenheit gas", thaw: "descongelar descongelacion congelado nevera pavo agua fria", pastry: "azucar almibar jarabe brix caramelo bola blanda templar chocolate atemperar cobertura",
  cure: "curado curar nitrito nitritos sal de cura bacon jamon salchichon chorizo embutido", gelato: "helado helados sorbete dextrosa solidos grasa", bar: "coctel cocteles alcohol graduacion dilucion ponche barra bebidas",
  shelf: "vida util caducidad consumo preferente etiqueta etiquetas fecha conservacion nevera", glossary: "glosario diccionario traducir terminos",
};
const PLAIN = /^(de|del|la|el|los|las|un|una|para|por|con|en|y|the|a|of|for|and|to|how)$/;
/** The tools that have every word of a search, in English and in the language of the app. */
export function findTools(q: string): ToolDef[] {
  const ws = fold(q).split(/\s+/).filter(Boolean), w = ws.filter((x) => !PLAIN.test(x)); if (!w.length) return [];
  const hit = TOOLS.filter((t) => { const en = fold([toolName(t), t.name, t.desc, t.kw, t.group].join(" ")), es = lang.v === "es" ? " " + fold([tx(toolName(t)), tx(t.name), tx(t.desc), tx(t.group), KW_ES[t.id] || ""].join(" ")) : ""; return w.every((k) => en.includes(k) || es.includes(" " + k)); });
  // Yield and Trim are two views of one tool with one name: one line for both
  return hit.some((t) => t.id === "yield") ? hit.filter((t) => t.id !== "trim") : hit;
}
export const toolById = (id: string) => TOOLS.find((t) => t.id === id);

/** Live inputs of each tool for this session, plus where they came from. */
export const TS: Record<string, any> = $state({});
export function openWith(id: string, x: FromRecipe) {
  const t = toolById(id); if (!t) return;
  const s = (TS[id] = TS[id] || {});
  Object.assign(s, t.fromRecipe?.(x) || {});
  s.from = x.r.id; s.fromN = x.portions;
}
