<script lang="ts">
  // Another artboard of Fuego's file drawn in the same frame as Fuego.svelte (same size, the flame centred, a toque
  // rising above the box): StationPick (the welcome tour's last card: he dresses for the station you pick) and
  // FuegoToy (Settings: turn the knob on his burner). `setup` gets the view model; `touch` lets the finger reach the file.
  import { onMount } from "svelte";
  import { rivOwn, canRive, calm, rest, REST_FUEGO } from "../core/rive";
  import { t as tx } from "../core/i18n.svelte";
  let { artboard, sm, size = 104, touch = false, setup }: { artboard: string; sm: string; size?: number; touch?: boolean; setup?: (vm: any) => void | (() => void) } = $props();
  const K = 1.38, AR = 1384 / 1024, CX = 520 / 1024, CY = (360 + 505) / 1384;
  let cv: HTMLCanvasElement = $state()!;
  let shown = $state(false);
  const on = canRive() && !calm();
  onMount(() => {
    if (!on) return;
    let r: any = null, dead = false, undo: (() => void) | undefined, io: IntersectionObserver | null = null, nap: ReturnType<typeof rest> | null = null;
    rivOwn("fuego", () => !dead).then(({ m, rf }) => {
      if (dead) return;
      r = new m.Rive({
        riveFile: rf, canvas: cv, artboard, stateMachine: sm, autoplay: true, autoBind: true,
        layout: new m.Layout({ fit: m.Fit.Contain, alignment: m.Alignment.Center }),
        onLoad: () => {
          if (dead) return;
          r.resizeDrawingSurfaceToCanvas();
          try { undo = setup?.(r.viewModelInstance) || undefined; } catch {}
          shown = true;
          // rests after 20 s with no touch, like Fuego (core/rive.ts rest)
          let seen = true;
          nap = rest(REST_FUEGO, () => r.pause(), () => { if (seen) r.play(); });
          io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && !nap?.asleep()) r.play(); else r.pause(); }); io.observe(cv);
        },
        onLoadError: () => {},
      });
    }).catch(() => {});
    return () => { dead = true; io?.disconnect(); nap?.stop(); try { undo?.(); } catch {} try { r?.cleanup(); } catch {} };
  });
</script>
{#if on}<span class="fa" class:shown class:touch style="width:{size}px;height:{size}px" role="img" aria-label={tx("Fuego, the kitchen flame")}><canvas bind:this={cv} style="width:{size * K}px;height:{size * K * AR}px;left:{size * (0.5 - CX * K)}px;top:{size * (0.5 - CY * K * AR)}px"></canvas></span>{/if}
<style>
  .fa { position: relative; display: block; flex: none; opacity: 0; transition: opacity .35s var(--ease, ease); }
  .fa.shown { opacity: 1; }
  .fa canvas { position: absolute; display: block; pointer-events: none; }
  .fa.touch canvas { pointer-events: auto; touch-action: none; }
</style>
