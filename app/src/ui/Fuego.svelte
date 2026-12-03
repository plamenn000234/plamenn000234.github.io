<script lang="ts">
  // Fuego, the kitchen flame (Rive). Eyes follow the finger or mouse, a tap makes him bounce,
  // app events (fuego.cue) make him nod, jump, look proud or angry. `mood` is his resting face on this screen
  // (0 calm, 1 unimpressed, 2 focused). Loads the runtime only when shown.
  import { onMount } from "svelte";
  import { fuego, still, slang, type Cue } from "../core/fuego.svelte";
  import { toast } from "../core/ui.svelte";
  import { rive, rivBytes } from "../core/rive";
  // asleep: starts dozing (the cook has been away for days) and wakes up with a nod on the first touch
  let { size = 88, cue = undefined, sleepy = false, asleep = false, mood: rest = 0 }: { size?: number; cue?: Cue; sleepy?: boolean; asleep?: boolean; mood?: number } = $props();
  let onRest: ((m: number) => void) | null = null;
  $effect(() => { const m = rest; onRest?.(m); });
  // the 1024 artboard has room around Fuego for sparks and "zzz": draw it larger and centre the flame and burner in the box
  const K = 1.38, CX = 520 / 1024, CY = 505 / 1024;
  let cv: HTMLCanvasElement;
  let shown = $state(false);

  onMount(() => {
    let r: any = null, dead = false, visible = true;
    const stop: Array<() => void> = [];
    const calm = still();
    Promise.all([rive(), rivBytes()]).then(([m, buf]) => {
      if (dead) return;
      r = new m.Rive({
        buffer: buf.slice(0), canvas: cv, artboard: "Fuego", stateMachine: "Fuego", autoplay: !calm,
        layout: new m.Layout({ fit: m.Fit.Contain, alignment: m.Alignment.Center }),
        onLoad: () => { if (dead) return; r.resizeDrawingSurfaceToCanvas(); shown = true; wire(); },
        onLoadError: () => {},
      });
    }).catch(() => {});

    function wire() {
      const inp: Record<string, any> = {};
      for (const i of r.stateMachineInputs("Fuego") || []) inp[i.name] = i;
      const set = (n: string, v: number | boolean) => { if (inp[n]) inp[n].value = v; };
      const fire = (n: string) => inp[n]?.fire();
      const later = (f: () => void, ms: number) => { const t = setTimeout(f, ms); stop.push(() => clearTimeout(t)); };
      let mood = rest, base = rest, back: any = 0;
      const setMood = (v: number, hold = 0) => { mood = v; set("mood", v); clearTimeout(back); back = hold ? setTimeout(() => setMood(base), hold) : 0; };
      set("mood", base); set("follow", false);
      // the resting face changes with the screen's state; a reaction or a nap finishes first
      onRest = (m) => { base = m; if (!back && mood !== 6) setMood(m); };
      if (calm) return;

      // app events
      const act = (c: Cue) => {
        if (c === "nod") fire("nod");
        else if (c === "tap") fire("tap");
        else if (c === "alarm") { fire("scare"); setMood(4, 4000); }
        else if (c === "proud") { setMood(5, 4500); later(() => fire("wink"), 600); }
        else if (c === "angry") setMood(3, 4000);
      };
      stop.push(fuego.listen(act));
      if (cue) later(() => act(cue), 250);

      // eyes follow the pointer while it moves, then look around on their own again
      let raf = 0, idle: any = 0, px = 0, py = 0;
      const look = () => {
        raf = 0; if (!visible) return;
        const b = cv.getBoundingClientRect(), cx = b.left + b.width / 2, cy = b.top + b.height * 0.45;
        const k = (v: number) => Math.max(-100, Math.min(100, v));
        set("lookX", k(((px - cx) / Math.max(160, b.width * 2)) * 100));
        set("lookY", k(((py - cy) / Math.max(160, b.height * 2)) * 100));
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
        let nap: any = 0;
        let away = asleep;
        const awake = () => {
          if (mood === 6) { setMood(base); if (away) { away = false; fire("nod"); toast.show("Back on the line, chef"); } else fire("tap"); }
          clearTimeout(nap); nap = setTimeout(() => setMood(6), 120000);
        };
        for (const ev of ["pointerdown", "keydown", "scroll"]) addEventListener(ev, awake, { passive: true });
        if (asleep) setMood(6); else awake();
        stop.push(() => { clearTimeout(nap); for (const ev of ["pointerdown", "keydown", "scroll"]) removeEventListener(ev, awake); });
      }

      // no drawing while he is off screen
      const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) r.play(); else r.pause(); });
      io.observe(cv); stop.push(() => io.disconnect());
    }

    return () => { dead = true; onRest = null; stop.forEach((f) => f()); try { r?.cleanup(); } catch {} };
  });
</script>
<span class="fuego" class:shown style="width:{size}px;height:{size}px" role="img" aria-label="Fuego, the kitchen flame"><canvas bind:this={cv} style="width:{size * K}px;height:{size * K}px;left:{size * (0.5 - CX * K)}px;top:{size * (0.5 - CY * K)}px"></canvas></span>
<style>
  .fuego { display: block; flex: none; opacity: 0; transition: opacity .35s var(--ease, ease); }
  .fuego { position: relative; }
  .fuego canvas { position: absolute; display: block; touch-action: manipulation; }
  .fuego.shown { opacity: 1; }
</style>
