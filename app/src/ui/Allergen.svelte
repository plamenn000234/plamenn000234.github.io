<script lang="ts" module>
  // Graphite, not orange: orange is kept for actions and live things (frontend-design 09.12).
  // The 14 EU allergens (numbered as ALG in constants.ts: 12 sulphites, 14 molluscs) as small line pictograms on a 24 px grid, same stroke as the app icons.
  export const AP: Record<number, string> = {
    1: "M12 21V8M12 8c-2-1-3-3-3-5 2 1 3 2 3 5zm0 0c2-1 3-3 3-5-2 1-3 2-3 5zM12 12c-2-1-3-3-3-5M12 12c2-1 3-3 3-5M12 16c-2-1-3-3-3-5M12 16c2-1 3-3 3-5", // gluten: ear of wheat
    2: "M5 13c0-4 4-7 9-7 3 0 5 2 5 4s-2 3-4 3H9M9 13l-3 5M12 13l-1 5M15 13l1 4M14 6l2-3M17 7l3-2", // crustaceans: prawn
    3: "M12 3c3.5 0 6 5 6 10a6 6 0 0 1-12 0c0-5 2.5-10 6-10z", // eggs
    4: "M3 12c3-4 7-5 10-5s5 2 7 5c-2 3-4 5-7 5s-7-1-10-5zM20 12l2-3v6zM8 11h.01", // fish
    5: "M9 4a4 4 0 0 1 4 4 4 4 0 0 0 1 3 4 4 0 1 1-6 5 4 4 0 0 0-1-3 4 4 0 0 1 2-9zM9 8h.01M11 14h.01", // peanuts
    6: "M6 18c-2-4 0-9 5-12 4-2 8-1 9 1-1 5-6 11-14 11zM9 14a1.5 1.5 0 1 0 0 .01M12 11a1.5 1.5 0 1 0 0 .01M15 8a1.5 1.5 0 1 0 0 .01", // soy pod
    7: "M9 3h6M10 3v3l-3 4v10h10V10l-3-4V3M7 13h10", // milk bottle
    8: "M12 6c4 0 7 3 7 7a7 7 0 0 1-14 0c0-4 3-7 7-7zM12 6V3M8 8c1.5-1 6.5-1 8 0", // nuts: hazelnut
    9: "M10 21V9M14 21V9M8 9c0-3 2-5 4-6 2 1 4 3 4 6M7 5l3 3M17 5l-3 3", // celery
    10: "M8 8h8v12H8zM9 8V5h6v3M10 12h4", // mustard jar
    11: "M8 6c1.5 0 2 2 2 3.5S9.5 13 8 13s-2-2-2-3.5S6.5 6 8 6zM16 11c1.5 0 2 2 2 3.5s-.5 3.5-2 3.5-2-2-2-3.5.5-3.5 2-3.5zM13 4c1 0 1.5 1.5 1.5 2.5S14 9 13 9s-1.5-1.5-1.5-2.5S12 4 13 4z", // sesame seeds
    12: "M8 3h8l-1 7a3 3 0 0 1-6 0zM12 13v6M9 21h6", // sulphites: wine glass
    13: "M12 21V11M12 11c-2 0-3-1-3-3s1-3 3-5c2 2 3 3 3 5s-1 3-3 3zM9 15c-2 0-3-1-4-2M15 15c2 0 3-1 4-2", // lupin
    14: "M12 19c-5 0-8-4-8-8l8-6 8 6c0 4-3 8-8 8zM12 5v14M8 8l2 10M16 8l-2 10", // molluscs: scallop shell
  };
</script>
<script lang="ts">
  import { t as tx } from "../core/i18n.svelte";
  import { ALG } from "../core/constants";
  let { a, size = 18, label = true }: { a: number; size?: number; label?: boolean } = $props();
  const name = $derived(tx((ALG as Record<number, string>)[a] || ""));
</script>
<span class="alg" title={name}><b class="n">{a}</b><i><svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={AP[a]} /></svg></i>{#if label}<span>{name}</span>{/if}</span>
<style>
  /* one allergen strip for app and site: the EU number in mono, the pictogram and the word, outlined in the allergen colour (not the action orange) (deep analysis 10.12 item 10) */
  .alg { display: inline-flex; align-items: center; gap: 5px; min-height: 28px; padding: 3px 9px 3px 6px; border-radius: 4px; background: transparent; color: var(--alg); box-shadow: inset 0 0 0 1.5px var(--alg); font-size: 12.5px; font-weight: 650; line-height: 1; }
  .n { font: 700 11px var(--f-num); min-width: 13px; text-align: right; }
  i { display: grid; place-items: center; }
  .alg > span { color: var(--ink); }
</style>
