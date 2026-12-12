<script lang="ts">
  // Header of module, lesson, test and review screens: a ticket of the training record (deep analysis 10.12 item 11).
  import type { Snippet } from "svelte";
  // ic: module id; its engraved icon (public/learn/ic/<id>.webp) sits on a paper disc at the top right
  let { crumb, title, stats = [], ic = "", children }: { crumb: string; title: string; stats?: [string, string | number][]; ic?: string; children?: Snippet } = $props();
  const BASE = import.meta.env.BASE_URL;
</script>
<header class="lh ticket" class:wi={!!ic}>
  {#if ic}<span class="mi" aria-hidden="true"><img src="{BASE}learn/ic/{ic}.webp" alt="" width="64" height="64" decoding="async" onerror={(e) => ((e.currentTarget as HTMLElement).parentElement!.hidden = true)} /></span>{/if}
  <p class="eyebrow">{crumb}</p>
  <h1>{title}</h1>
  {#if stats.length}<dl>{#each stats as [k, v]}<div><dt>{k}</dt><dd class="num">{v}</dd></div>{/each}</dl>{/if}
  {#if children}<div class="la">{@render children()}</div>{/if}
</header>
<style>
  .lh { display: grid; gap: 10px; padding: 18px 20px 22px; margin-bottom: 14px; }
  .eyebrow { color: var(--hero-muted); font-family: var(--f-num); letter-spacing: .06em; }
  h1 { font-size: 32px; color: var(--hero-ink); }
  .mi { position: absolute; top: 14px; right: 16px; width: 72px; height: 72px; border-radius: 50%; background: #F6F1E7; display: grid; place-items: center; box-shadow: inset 0 0 0 1px rgba(0, 0, 0, .08); }
  .mi img { width: 60px; height: 60px; display: block; }
  .wi .eyebrow, .wi h1 { padding-right: 84px; }
  dl { display: flex; flex-wrap: wrap; gap: 24px; margin: 6px 0 0; }
  dt { font-size: 12px; color: var(--hero-muted); } dd { margin: 2px 0 0; font: 700 20px var(--f-num); }
  .la { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 6px; }
  .la :global(.btn:not(.pri)) { background: transparent; color: var(--hero-ink); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--hero-ink) 30%, transparent); }
  .la :global(.btn.pri) { background: var(--hero-ink); color: var(--hero); box-shadow: none; }
</style>
