<script lang="ts">
  // The large drawing of a dish (img/dish-l, up to 520 px, no empty margin), for the one place of a screen where the dish is the picture.
  // It is fetched when it is first shown and kept; without a network the small drawing, which every list has shown already, stands in.
  import { ROOT } from "../core/catalog";
  let { art }: { art: string } = $props();
  let failed = $state("");
  const less = $derived(failed === art);
</script>
{#key art}<img class:less src="{ROOT}img/{less ? `dish/${art}.webp` : `dish-l/${art}.avif`}" alt="" decoding="async" onerror={() => { if (!less) failed = art; }} />{/key}
<style>
  img { display: block; max-width: min(100%, 400px); width: auto; height: 100%; object-fit: contain; object-position: 50% 100%; filter: var(--dish-f); animation: put .24s var(--ease-out); }
  /* the small file has an empty margin around the drawing */
  .less { margin-bottom: -6%; }
  @keyframes put { from { opacity: 0; transform: translateY(8px); } }
  @media (prefers-reduced-motion: reduce) { img { animation: none; } }
</style>
