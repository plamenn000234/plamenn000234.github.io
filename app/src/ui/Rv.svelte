<script lang="ts">
  // One Rive artboard (see core/rive.ts). What is inside the tag (an icon, a number, a picture) shows first and stays
  // with "reduce motion", without WebGL2, with animations off in Settings or if the file does not load;
  // the animation fades in over it when it is ready.
  // vm: bind the artboard's view model (off for artboards without one: the painted scenes).
  // box: keep the animation's size even while the fallback shows (for fallbacks smaller than the animation).
  // keep: the fallback stays (hidden) under the animation; false drops it once the animation shows (a fallback that animates itself).
  // nap: stop drawing after 2 minutes with no touch, key or scroll (a painted scene on a phone left on the pass); the next touch wakes it.
  // `setup` gets the view model when the artboard is ready: set values, listen; return a function to clean up.
  import { untrack, type Snippet } from "svelte";
  import { rivShared, rivOwn, canRive, calm, type RivFile } from "../core/rive";
  import { animOn } from "../core/fuego.svelte";
  let { file = "ui", artboard, sm, w, h, setup, onevent, box = false, vm = true, fit = "contain", keep = true, nap = false, label = "", cls = "", style = "", children }: {
    file?: RivFile; artboard: string; sm: string; w: number; h: number;
    setup?: (vm: any, r: any) => void | (() => void); onevent?: (name: string) => void;
    box?: boolean; vm?: boolean; fit?: "contain" | "cover"; keep?: boolean; nap?: boolean; label?: string; cls?: string; style?: string; children?: Snippet;
  } = $props();
  let cv: HTMLCanvasElement = $state()!;
  let shown = $state(false);
  // follows Settings → Animated icons at once (the plain icon comes back, the animation goes)
  const can = canRive() && !calm();
  const on = $derived(can && (file === "fuego" || animOn()));

  $effect(() => {
    if (!on) return;
    return untrack(start);
  });
  function start() {
    shown = false;
    let r: any = null, dead = false, undo: (() => void) | undefined;
    const stop: Array<() => void> = [];
    (file === "fuego" ? rivOwn(file) : rivShared(file)).then(({ m, rf }) => {
      if (dead) return;
      r = new m.Rive({
        riveFile: rf, canvas: cv, artboard, stateMachine: sm, autoplay: true, autoBind: vm, useOffscreenRenderer: file !== "fuego",
        layout: new m.Layout({ fit: fit === "cover" ? m.Fit.Cover : m.Fit.Contain, alignment: m.Alignment.Center }),
        onLoad: () => {
          if (dead) return;
          r.resizeDrawingSurfaceToCanvas();
          try { undo = setup?.(r.viewModelInstance, r) || undefined; } catch {}
          if (onevent) r.on(m.EventType.RiveEvent, (e: any) => { const n = e?.data?.name; if (n) onevent(n); });
          shown = true;
          // nothing is drawn while it is off screen
          let seen = true, asleep = false, t: any = 0;
          const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && !asleep) r.play(); else r.pause(); });
          io.observe(cv); stop.push(() => io.disconnect());
          if (nap) {
            const wake = () => { clearTimeout(t); if (asleep) { asleep = false; if (seen) r.play(); } t = setTimeout(() => { asleep = true; r.pause(); }, 120000); };
            for (const ev of ["pointerdown", "keydown", "scroll"]) addEventListener(ev, wake, { passive: true });
            wake(); stop.push(() => { clearTimeout(t); for (const ev of ["pointerdown", "keydown", "scroll"]) removeEventListener(ev, wake); });
          }
        },
        onLoadError: () => {},
      });
    }).catch(() => {});
    return () => { dead = true; shown = false; stop.forEach((f) => f()); try { undo?.(); } catch {} try { r?.cleanup(); } catch {} };
  }
</script>
<span class="rv {cls}" class:shown style="{on && (box || !children) ? `width:${w}px;height:${h}px;` : ""}{style}" role={label ? "img" : undefined} aria-label={label || undefined} aria-hidden={label ? undefined : "true"}>
  <span class="fb">{#if keep || !shown}{@render children?.()}{/if}</span>
  {#if on}<canvas bind:this={cv} style="width:{w}px;height:{h}px"></canvas>{/if}
</span>
<style>
  .rv { position: relative; display: inline-grid; place-items: center; flex: none; }
  .fb { display: contents; }
  canvas { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); display: block; opacity: 0; transition: opacity .25s var(--ease, ease); pointer-events: none; }
  .shown canvas { opacity: 1; }
  .shown > .fb > :global(*) { visibility: hidden; }
</style>
