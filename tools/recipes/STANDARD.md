# Toquebook tech card standard

Every tech card (TTK) in Toquebook follows this standard: the existing library and every future addition.
Toquebook is a tool for working chefs (hotel, banquet, restaurant), so a card reads like a professional
kitchen document, never like a home recipe. Text is written fresh, never copied from books or sites,
and never names a hotel, employer or client.

New cards are added with `tools/add_recipes.py` (format in its docstring). They are NOT duplicated to
Google Drive any more (Plamen, 04.12.2026): run it without `--html`.

## Name
- `Dish · English descriptor · garnish`, for example `Ali Nazik · Smoky Aubergine & Garlic Yoghurt · Sautéed Lamb Cubes & Chilli Butter`.
- A native name always gets an English descriptor after ` · ` (no brackets).
- Two cards never share the same base name without a distinguishing descriptor. Run `tools/uniq.py` on
  native and English names and grep `add_recipes.py` output for `warning` before committing.

## Header
- Yield line `Yield: N × pg g · Portion: pg g`. Batches for kitchens: 10+ portions (single base preps
  such as stocks or sauces give the batch weight instead of "1 portion").
- N × pg must match the Yield rows (nutrition per portion = batch total / N).
- Every card sits in a collection AND a subsection.

## Components
- Component names in CAPS (`AUBERGINE BASE`, `LAMB`, `SAUCE`, `GARNISH`).
- Ingredient amounts in grams (or ml for liquids), never cups, pieces without weight, "a pinch",
  "a little" or "to taste" (salt to taste = an exact gram starting point).
- Each component ends with a `Yield` row; a note line may give raw → cooked weight.

## Method (one detailed style for all cards)
Every component has its own steps. Steps are short imperative sentences, one action block each, and give:
1. Mise en place: cut sizes in cm/mm, soaking, marinating times.
2. Heat and time: pan/oven temperature in °C (combi mode and humidity where relevant), minutes, visual cue
   ("until golden", "until the fat renders").
3. Core temperature for meat, poultry, fish, eggs and reheating: chicken and turkey ≥ 75 °C, minced meat
   and sausages ≥ 75 °C, pork loin and chops 63–65 °C + 5 min rest, whole beef/lamb/venison cuts to the
   stated doneness, reheat ≥ 75 °C. Exception: duck breast, pigeon, quail and game-bird breasts may be served
   pink (52–57 °C core) as whole muscle cooked to order, never minced, never held; say so in the step.
4. HACCP points: cool from 60 °C to below 10 °C within 90 min (blast chiller), hot hold ≥ 63 °C
   max 2 h, raw/cooked separation, label and date.
5. Holding for service: how to keep each component until the pass.
6. The last step of the card starts with `To serve:` and gives the plating: portion grams per component,
   plate/bowl, position, garnish, temperature at the pass.
Single-component cards may put the whole method in one component; buffet-style cards may use a final
`METHOD` component. Either way the full sequence above is there.

## Storage
- `st` gives the real shelf life first: storage temperature and hours/days (e.g. `0–4 °C 72 h`),
  then cook-chill, freezing and reheating (≥ 75 °C core). It never starts with a hot-hold or reheat line.
- Cooked and par-cooked rice: 0–4 °C 24 h, reheat once. A stew served with rice gives the rice its own line.
- Herb and vegetable oils, raw fish and dressed salads: short lives (24–96 h).

## Allergens and nutrition
- `al` lists EU 14 allergens with numbers and the ingredient in brackets: `7 Milk (butter)`.
- Nutrition per portion and per 100 g comes from `tools/nutrition.py`. An unknown ingredient gets a new,
  narrow regex row that does not change older cards.

## Checks before commit
`python3 tools/check_cards.py`, then rebuild v3 (`cd app && npm run build`) if index.json changed.
