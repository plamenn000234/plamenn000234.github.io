<script lang="ts">
  // Header of module, lesson, test and review screens: a ticket of the training record (deep analysis 10.12 item 11).
  import type { Snippet } from "svelte";
  import { moduleArt } from "../core/cardArt";
  import BigDish from "./BigDish.svelte";
  // art, or the drawing of the module `ic`: it stands on the steel rail at the right, like the dish of a recipe
  let { crumb, title, stats = [], ic = "", art = "", children }: { crumb: string; title: string; stats?: [string, string | number][]; ic?: string; art?: string; children?: Snippet } = $props();
  const pic = $derived(art || moduleArt(ic));
</script>
<div class="lw">{#if pic}<span class="mi" data-hero aria-hidden="true"><BigDish art={pic} /></span>{/if}
<header class="lh ticket">
  <p class="eyebrow">{crumb}</p>
  <h1>{title}</h1>
  {#if stats.length}<dl>{#each stats as [k, v]}<div><dt>{k}</dt><dd class="num">{v}</dd></div>{/each}</dl>{/if}
  {#if children}<div class="la">{@render children()}</div>{/if}
</header></div>
<style>
  .lh { display: grid; gap: 10px; padding: 18px 20px 22px; margin-bottom: 14px; }
  .eyebrow { color: var(--hero-muted); font-family: var(--f-num); letter-spacing: .06em; }
  h1 { font-size: 32px; color: var(--hero-ink); }
  /* room for the drawing beside the way back */
  :global(.page .back:has(+ .lw > .mi)) { min-height: 92px; align-items: flex-start; line-height: 1.2; } :global(.page .back:has(+ .lw > .mi) > svg) { margin-top: 1px; }
  @media (min-width: 700px) { :global(.page .back:has(+ .lw > .mi)) { min-height: 116px; } }
  .lw { position: relative; } .lw > .ticket { margin-top: -30px; padding-top: 34px; border-radius: 0; z-index: 0; }
  .mi { position: absolute; z-index: 2; bottom: calc(100% - 3px); right: 2px; width: 150px; height: 84px; display: flex; justify-content: flex-end; } .mi :global(img) { width: auto; height: 100%; object-position: 100% 100%; }
  @media (min-width: 700px) { .mi { width: 190px; height: 106px; } }
  dl { display: flex; flex-wrap: wrap; gap: 24px; margin: 6px 0 0; }
  dt { font-size: 12px; color: var(--hero-muted); } dd { margin: 2px 0 0; font: 700 20px var(--f-num); }
  .la { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 6px; }
  .la :global(.btn:not(.pri)) { background: transparent; color: var(--hero-ink); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--hero-ink) 30%, transparent); }
  .la :global(.btn.pri) { background: var(--hero-ink); color: var(--hero); box-shadow: none; }
</style>
