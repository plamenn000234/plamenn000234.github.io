# Drawings of the home dishes

One engraving per home dish, drawn by the same Google image model as the first icon set, with ten of our icons as the style reference.

1. `prompts.txt`: `dish key | vessel | what is on it | the one orange part`. `sheets.py` puts four dishes on a sheet and writes the prompts to `sheets.json`.
2. Google Flow, Nano Banana, 1:1, 2k, reference = a sheet with ten icons from `img/dish/`.
3. `split.py` cuts a sheet into four cells; `cut.py cell.png out.webp` makes the paper transparent, pulls the colours to the palette of the old set and gives dark pans a thin pale rim for the dark theme (needs Pillow, numpy, scipy).
   Paper seen through a handle: `HOLE="x,y;x,y"`, points inside the holes in parts of the width and height. Wipe steam above the rim first: on the dark theme it breaks into specks.
4. `install.py DIR` copies the ready drawings to `img/dish` and names them in `tools/sets/*.txt`; then `tools/build_sets.py` and the app build.

After install: `node tools/export_site_data.mjs` too (the site reads the drawings from `tools/site-data`).
