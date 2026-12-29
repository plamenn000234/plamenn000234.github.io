# Drawings of the home dishes

One engraving per home dish, drawn by the same Google image model as the first icon set, with ten of our icons as the style reference.

1. `prompts.txt`: `dish key | vessel | what is on it | the one orange part`. `sheets.py` puts four dishes on a sheet and writes the prompts to `sheets.json`.
2. Google Flow, Nano Banana, 1:1, 2k, reference = a sheet with ten icons from `img/dish/`.
3. `split.py` cuts a sheet into four cells; `cut.py cell.png out.webp` makes the paper transparent, pulls the colours to the palette of the old set and gives dark pans a thin pale rim for the dark theme (needs Pillow, numpy, scipy).
