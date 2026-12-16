# Rive on toquebook.app

| File | What | Source |
|---|---|---|
| `fuego.riv` | Fuego for the site: the app's Fuego plus the holiday outfits (by date, `f.js`) and the scripted embers (`fxLive`) | Since 16.12.2026 the vector Fuego (same build as the app's `fuego.riv`), artboard Fuego only, images WebP q75 |
| `site.riv` | HeroTicket (home page ticket), Countdown (holiday countdown), Banquet (chef services) | Rive file "toquebook-ui" (2777605) artboards HeroTicket + Countdown; Banquet from design/rive-site |
| `f.js` | mounts every `.fgo` (Fuego); holiday outfit dates are filled in by `build_site.py` from `tools/site-data/seasons.json` | |
| `ui.js` | the ticket, the countdown, the banquet hall and Fuego walking the "How it works" steps | |
| `banquet-hall.webp` | still of the hall before Rive draws it (no WebGL2, reduced motion, slow connection) | |

The HTML under every Rive part stays in the page (search engines, screen readers, fallback). `<html>` gets the class
`rv` (and `rv-tk rv-print` on the home page) from a small inline script in `<head>` only when the browser has WebGL2,
no "reduce motion", no Data Saver and no 2G/3G connection.

Rebuild the .riv files with the Rive CLI from the editor sources (see the project files, design/mascot/rive and
design/rive-ui), then `python3 riv_webp.py in.riv out.riv 90` for the images. The vector Fuego (16.12.2026) is built with
the Rive CLI from its own project sources, which are kept outside this public repository. `fuego.webp`, `fuego-200.webp`
and `fuego-og.png` are stills of it, framed like the earlier ones (same burner position and size).
