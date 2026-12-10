<script lang="ts">
  // Header of module, lesson, test and review screens: a ticket of the training record (deep analysis 10.12 item 11).
  import type { Snippet } from "svelte";
  let { crumb, title, stats = [], children }: { crumb: string; title: string; stats?: [string, string | number][]; children?: Snippet } = $props();
</script>
<header class="lh ticket">
  <p class="eyebrow">{crumb}</p>
  <h1>{title}</h1>
  {#if stats.length}<dl>{#each stats as [k, v]}<div><dt>{k}</dt><dd class="num">{v}</dd></div>{/each}</dl>{/if}
  {#if children}<div class="la">{@render children()}</div>{/if}
</header>
<style>
  .lh { display: grid; gap: 10px; padding: 18px 20px 22px; margin-bottom: 14px; }
  .eyebrow { color: var(--hero-muted); font-family: var(--f-num); letter-spacing: .06em; }
  h1 { font-size: 32px; color: var(--hero-ink); }
  dl { display: flex; flex-wrap: wrap; gap: 24px; margin: 6px 0 0; }
  dt { font-size: 12px; color: var(--hero-muted); } dd { margin: 2px 0 0; font: 700 20px var(--f-num); }
  .la { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 6px; }
  .la :global(.btn:not(.pri)) { background: transparent; color: var(--hero-ink); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--hero-ink) 30%, transparent); }
  .la :global(.btn.pri) { background: var(--hero-ink); color: var(--hero); box-shadow: none; }
</style>
