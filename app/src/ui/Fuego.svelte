<script lang="ts">
  import { t as tx } from "../core/i18n.svelte";
  // Fuego, the kitchen flame (Rive). Eyes follow the finger or mouse, a tap makes him bounce,
  // app events (fuego.cue) make him nod, jump, look proud or angry, or answer a kitchen call ("Heard!", "86!").
  // `mood` is his resting face on this screen (0 calm, 1 unimpressed, 2 focused). Loads the runtime only when shown.
  // On holiday dates he wears the outfit of the holiday pack; the embers and smoke around him are drawn by a script in the file.
  // Small Fuegos (timer, toast) are FuegoMini.svelte: a vector one from the small UI file.
  import { onMount } from "svelte";
  import { fuego, still, slang, holiday, weak, type Cue } from "../core/fuego.svelte";
  import { toast } from "../core/ui.svelte";
  import { rivOwn, canRive, rest as restAfter, REST_FUEGO } from "../core/rive";
  import { rank as myRank, gamesOn } from "../core/game.svelte";
  // asleep: starts dozing (the cook has been away for days) and wakes up with a nod on the first touch
  // rank: what he wears (0 nothing, 1 commis badge, 2 neckerchief, 3 toque, 4 tall toque); by default the cook's Learn rank.
  // Tiny Fuegos (timer, toast) stay bare. heat: the burner (0 pilot, 1 low, 2 normal, 3 full).
  // ready: gets fire(trigger) and set(input, value) for a screen that directs him itself (the rank-up ceremony)
  let { size = 88, cue = undefined, sleepy = false, asleep = false, mood: rest = 0, rank = undefined, heat = 2, ready = undefined }:
    { size?: number; cue?: Cue; sleepy?: boolean; asleep?: boolean; mood?: number; rank?: number; heat?: number;
      ready?: (f: { fire: (n: string) => void; set: (n: string, v: number | boolean) => void }) => void } = $props();
  const RK = [1, 1, 2, 3, 4]; // Commis, Demi, Chef de partie, Sous-chef, Head chef → accessories
  const wear = () => rank ?? (size >= 48 && gamesOn() ? RK[myRank().i] ?? 1 : 0);
  let onHeat: ((h: number) => void) | null = null;
  $effect(() => { const h = heat; onHeat?.(h); });
  // the rank-up ceremony sets the new rank, then fires rankUp: the new item lands on him
  let onRank: ((k: number) => void) | null = null;
  $effect(() => { const k = rank; if (k !== undefined) onRank?.(k); });
  let onRest: ((m: number) => void) | null = null;
  $effect(() => { const m = rest; onRest?.(m); });
  // The artboard is 1024 wide and 1384 tall: the old 1024 square (room for sparks and "zzz") plus 360 above it for the tall toque.
  // Draw it larger and centre the flame and burner in the box; a toque rises above the box.
  const K = 1.38, AR = 1384 / 1024, CX = 520 / 1024, CY = (360 + 505) / 1384;
  let cv: HTMLCanvasElement;
  let shown = $state(false);

  onMount(() => {
    let r: any = null, dead = false, visible = true;
    const stop: Array<() => void> = [];
    const calm = still();
    if (!canRive()) return; // no WebGL2, or Rive switched off remotely: no Fuego
    rivOwn("fuego", () => !dead).then(({ m, rf }) => {
      if (dead) return;
      r = new m.Rive({
        riveFile: rf, canvas: cv, artboard: "Fuego", stateMachine: "Fuego", autoplay: true, autoBind: true,
        layout: new m.Layout({ fit: m.Fit.Contain, alignment: m.Alignment.Center }),
        onLoad: () => { if (dead) return; r.resizeDrawingSurfaceToCanvas(); wire(); if (calm) pose(); else shown = true; },
        onLoadError: () => {},
      });
    }).catch(() => {});

    // "reduce motion": the first frame of the file has eyes and no flame yet, so he burns up unseen for a moment and is
    // then shown standing still
    function pose() { const t = setTimeout(() => { r.pause(); shown = true; }, 900); stop.push(() => clearTimeout(t)); }
    function wire() {
      const inp: Record<string, any> = {};
      for (const i of r.stateMachineInputs("Fuego") || []) inp[i.name] = i;
      const set = (n: string, v: number | boolean) => { if (inp[n]) inp[n].value = v; };
      const fire = (n: string) => inp[n]?.fire();
      const later = (f: () => void, ms: number) => { const t = setTimeout(f, ms); stop.push(() => clearTimeout(t)); };
      let mood = rest, base = rest, back: any = 0;
      const setMood = (v: number, hold = 0) => { mood = v; set("mood", v); clearTimeout(back); back = hold ? setTimeout(() => setMood(base), hold) : 0; };
      const hol = size >= 48 ? holiday() : { season: 0, particles: 0 };
      set("mood", base); set("follow", false); set("rank", wear()); set("heat", heat); set("season", hol.season); set("particles", hol.particles);
      onHeat = (h) => set("heat", h);
      onRank = (k) => set("rank", k);
      // the scripted embers and smoke instead of the keyframed sparks (off with "reduce motion": he stands still then;
      // a weak phone keeps the lighter keyframed sparks)
      if (!calm && !weak) { try { const fx = r.viewModelInstance?.boolean("fxLive"); if (fx) fx.value = true; } catch {} }
      // the resting face changes with the screen's state; a reaction or a nap finishes first
      onRest = (m) => { base = m; if (!back && mood !== 6) setMood(m); };
      ready?.({ fire, set });
      if (calm) return;
      // with nobody touching the phone for 20 s he stops drawing and keeps his last frame; a touch or an app cue wakes
      // him at once (core/rive.ts rest). The rank-up ceremony directs him itself, so there he never rests.
      const nap = ready ? null : restAfter(REST_FUEGO, () => r.pause(), () => { if (visible) r.play(); });
      if (nap) stop.push(nap.stop);

      // app events
      const act = (c: Cue) => {
        nap?.nudge();
        if (c === "nod") fire("nod");
        else if (c === "tap") fire("tap");
        else if (c === "alarm") { fire("scare"); setMood(4, 4000); }
        else if (c === "proud") { setMood(5, 4500); later(() => fire("wink"), 600); }
        else if (c === "angry") setMood(3, 4000);
        else if (c === "celebrate") { fire("celebrate"); setMood(5, 4500); }
        else fire(c); // heard, eightysix, behind, hot: his own animations
      };
      stop.push(fuego.listen(act));
      if (cue) later(() => act(cue), 250);

      // eyes follow the pointer while it moves, then look around on their own again
      let raf = 0, idle: any = 0, px = 0, py = 0;
      const look = () => {
        raf = 0; if (!visible) return;
        // measured on the box, not the canvas (the canvas is taller: room for a toque)
        const b = cv.parentElement!.getBoundingClientRect(), cx = b.left + b.width / 2, cy = b.top + b.height * 0.44;
        const k = (v: number) => Math.max(-100, Math.min(100, v));
        set("lookX", k(((px - cx) / Math.max(160, b.width * K * 2)) * 100));
        set("lookY", k(((py - cy) / Math.max(160, b.height * K * 2)) * 100));
        set("follow", true);
        clearTimeout(idle); idle = setTimeout(() => set("follow", false), 2500);
      };
      const move = (e: PointerEvent) => { px = e.clientX; py = e.clientY; if (!raf) raf = requestAnimationFrame(look); };
      // typing into a field (a temperature, a weight): he watches the field
      const focus = (e: FocusEvent) => {
        const t = e.target as HTMLElement; if (!t?.matches?.("input,textarea,select")) return;
        const b = t.getBoundingClientRect(); px = b.left + Math.min(b.width / 2, 60); py = b.top + b.height / 2; if (!raf) raf = requestAnimationFrame(look);
      };
      addEventListener("pointermove", move, { passive: true });
      addEventListener("pointerdown", move, { passive: true });
      addEventListener("focusin", focus);
      // a long press on him: a line of kitchen slang
      let hold: any = 0;
      const down = () => { clearTimeout(hold); hold = setTimeout(() => { fire("wink"); toast.show(slang()); }, 600); };
      const up = () => clearTimeout(hold);
      cv.addEventListener("pointerdown", down); for (const ev of ["pointerup", "pointerleave", "pointercancel"]) cv.addEventListener(ev, up);
      cv.addEventListener("contextmenu", (e) => e.preventDefault());
      stop.push(() => { removeEventListener("pointermove", move); removeEventListener("pointerdown", move); removeEventListener("focusin", focus); clearTimeout(hold); cancelAnimationFrame(raf); clearTimeout(idle); clearTimeout(back); });

      // nobody around for a while: he dozes off, and wakes up on the next touch or key
      if (sleepy) {
        let nap: any = 0, still: any = 0;
        let away = asleep;
        // asleep for a while: the drawing stops too (a tablet in cook mode can stay on for hours)
        const doze = () => { setMood(6); clearTimeout(still); still = setTimeout(() => r.pause(), 10000); };
        const awake = () => {
          clearTimeout(still); if (visible) r.play();
          if (mood === 6) { setMood(base); if (away) { away = false; fire("nod"); toast.show(tx("Back on the line, chef")); } else fire("tap"); }
          clearTimeout(nap); nap = setTimeout(doze, 120000);
        };
        for (const ev of ["pointerdown", "keydown", "scroll"]) addEventListener(ev, awake, { passive: true });
        if (asleep) doze(); else awake();
        stop.push(() => { clearTimeout(nap); clearTimeout(still); for (const ev of ["pointerdown", "keydown", "scroll"]) removeEventListener(ev, awake); });
      }

      // no drawing while he is off screen
      const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !nap?.asleep()) r.play(); else r.pause(); });
      io.observe(cv); stop.push(() => io.disconnect());
    }

    return () => { dead = true; onRest = null; onHeat = null; onRank = null; stop.forEach((f) => f()); try { r?.cleanup(); } catch {} };
  });
</script>
<span class="fuego" class:shown style="width:{size}px;height:{size}px" role="img" aria-label={tx("Fuego, the kitchen flame")}><canvas bind:this={cv} style="width:{size * K}px;height:{size * K * AR}px;left:{size * (0.5 - CX * K)}px;top:{size * (0.5 - CY * K * AR)}px"></canvas></span>
<style>
  .fuego { display: block; flex: none; opacity: 0; transition: opacity .35s var(--ease, ease); }
  .fuego { position: relative; }
  .fuego canvas { position: absolute; display: block; touch-action: manipulation; }
  .fuego.shown { opacity: 1; }
</style>
