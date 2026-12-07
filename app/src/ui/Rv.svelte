<script lang="ts">
  // One Rive artboard (see core/rive.ts). What is inside the tag (an icon, a number, a picture) shows first and stays
  // with "reduce motion", without WebGL2, with animations off in Settings or if the file does not load;
  // the animation fades in over it when it is ready.
  // vm: bind the artboard's view model (off for artboards without one: the painted scenes).
  // box: keep the animation's size even while the fallback shows (for fallbacks smaller than the animation).
  // `setup` gets the view model when the artboard is ready: set values, listen; return a function to clean up.
  import { onMount, type Snippet } from "svelte";
  import { rive, rivFile, canRive, calm, type RivFile } from "../core/rive";
  import { animOn } from "../core/fuego.svelte";
  let { file = "ui", artboard, sm, w, h, setup, onevent, offscreen = true, box = false, vm = true, fit = "contain", label = "", cls = "", style = "", children }: {
    file?: RivFile; artboard: string; sm: string; w: number; h: number;
    setup?: (vm: any, r: any) => void | (() => void); onevent?: (name: string) => void;
    offscreen?: boolean; box?: boolean; vm?: boolean; fit?: "contain" | "cover"; label?: string; cls?: string; style?: string; children?: Snippet;
  } = $props();
  let cv: HTMLCanvasElement = $state()!;
  let shown = $state(false);
  // svelte-ignore state_referenced_locally
  const on = canRive() && !calm() && (file === "fuego" || animOn());

  onMount(() => {
    if (!on) return;
    let r: any = null, dead = false, undo: (() => void) | undefined;
    const stop: Array<() => void> = [];
    Promise.all([rive(), rivFile(file)]).then(([m, buf]) => {
      if (dead) return;
      r = new m.Rive({
        buffer: buf.slice(0), canvas: cv, artboard, stateMachines: sm, autoplay: true, autoBind: vm, useOffscreenRenderer: offscreen,
        layout: new m.Layout({ fit: fit === "cover" ? m.Fit.Cover : m.Fit.Contain, alignment: m.Alignment.Center }),
        onLoad: () => {
          if (dead) return;
          r.resizeDrawingSurfaceToCanvas();
          try { undo = setup?.(r.viewModelInstance, r) || undefined; } catch {}
          if (onevent) r.on(m.EventType.RiveEvent, (e: any) => { const n = e?.data?.name; if (n) onevent(n); });
          shown = true;
          // nothing is drawn while it is off screen
          const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) r.play(); else r.pause(); });
          io.observe(cv); stop.push(() => io.disconnect());
        },
        onLoadError: () => {},
      });
    }).catch(() => {});
    return () => { dead = true; stop.forEach((f) => f()); try { undo?.(); } catch {} try { r?.cleanup(); } catch {} };
  });
</script>
<span class="rv {cls}" class:shown style="{on && (box || !children) ? `width:${w}px;height:${h}px;` : ""}{style}" role={label ? "img" : undefined} aria-label={label || undefined} aria-hidden={label ? undefined : "true"}>
  <span class="fb">{@render children?.()}</span>
  {#if on}<canvas bind:this={cv} style="width:{w}px;height:{h}px"></canvas>{/if}
</span>
<style>
  .rv { position: relative; display: inline-grid; place-items: center; flex: none; }
  .fb { display: contents; }
  canvas { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); display: block; opacity: 0; transition: opacity .25s var(--ease, ease); pointer-events: none; }
  .shown canvas { opacity: 1; }
  .shown > .fb > :global(*) { visibility: hidden; }
</style>
