# Rive in the app: runtime notes

The app uses `@rive-app/webgl2` pinned at **2.51.0** (exact version in app/package.json). Two files ship with the app:
`app/src/assets/fuego.riv` (Fuego, watercolour, scenes, toy, station pick) and `app/src/assets/ui.riv` (small vector animations).

Since 16.12.2026 `fuego.riv` holds the vector Fuego: the same watercolour look and the same state machine, inputs and view model
as before (mood, heat, rank, season, particles, follow, lookX/lookY, all triggers, fxLive), the same artboards (Fuego, the five
Empty scenes, StationPick, FuegoToy). 1.58 MB (was 0.92). Measured on a mid Android phone at the Today size (84): 90 of 90 fps,
no dropped frames, like the old file; its GPU cost per frame is about 2.5x the old one. In headless Chromium (software GL) it
draws at about 14 fps instead of 60, which is why the rest test only checks that Fuego is drawing, not how fast.

## How the files are loaded (core/rive.ts)
- `ui.riv`: read into Rive once per session (`rivShared`), shared by every small animation, all drawn through Rive's one
  offscreen WebGL context. Before 07.12 each icon copied and parsed the whole file (32 copies on a 20-step recipe).
- `fuego.riv`: one copy per big animation (`rivOwn`) with its own WebGL context. These animate all the time; through the
  offscreen context every frame would be copied (the empty Kitchen scene went from 4.9 s to 0.3 s of script per 5 s).
  `deferDecoding` decodes only the artboards an animation shows. The pictures in the file are untouched.
- A fallback that animates itself (the round Fuego under a painted scene) is dropped once the scene shows (`keep={false}`).
- Weak phones (`navigator.deviceMemory <= 2` or data saver): "Animated icons" start off and Fuego uses the keyframed
  sparks instead of the Luau embers. The user can turn icons on in Settings → Look.
- Remote switch: `/v3/ok.json` `{"rive": false}` turns all Rive off from the next start (plain icons). Remove the key to undo.

## Before upgrading the runtime past 2.51
Two deprecated APIs are still used and their warnings are suppressed in `rive()`:
1. **State machine inputs** (Fuego's `Fuego` state machine: mood, follow, lookX/lookY, heat, rank, season, particles and the
   triggers). Move to the `FuegoData` view model (see the Rive thread notes) and bind properties instead of inputs.
2. **Rive events** (Service!'s `ding`). Add a trigger property to the `Service` view model and listen to it.
Both are changes in the Rive files, which need Plamen's OK on the look (Fuego must render the same).

## Known gaps
- The word "Service!" is drawn as outlines in the `Service` artboard, so Spanish users see it in English inside the
  animation (the text fallback says "¡Servicio!"). A Spanish word needs a text run or a second artboard in ui.riv.
