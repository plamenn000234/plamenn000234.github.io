<script lang="ts">
  // Bottom-tab icons drawn for Toquebook (13.12): kitchen objects instead of stock glyphs — a calendar with today's date,
  // the scale, a pot on the flame, the recipe book with its ribbon, the toque. A closed tab is a line drawing in the muted
  // colour; the open tab is filled graphite with its one orange part (calendar header, scale needle, flame, ribbon, toque band).
  type G = { body: string[]; out: string[]; det: string[]; acc: string[]; needle?: string };
  // paths generated from design/icons/tab-icons-v1/src/geo.py (24 grid)
  const G: Record<string, G> = {
    today: {body: ["M3.5 8A2.8 2.8 0 0 1 6.3 5.2h11.4A2.8 2.8 0 0 1 20.5 8v9.7a2.8 2.8 0 0 1-2.8 2.8H6.3a2.8 2.8 0 0 1-2.8-2.8z"], out: ["M3.5 8A2.8 2.8 0 0 1 6.3 5.2h11.4A2.8 2.8 0 0 1 20.5 8v9.7a2.8 2.8 0 0 1-2.8 2.8H6.3a2.8 2.8 0 0 1-2.8-2.8z", "M8 3.2v3.6", "M16 3.2v3.6"], det: ["M3.5 10h17"], acc: ["M3.5 10V8A2.8 2.8 0 0 1 6.3 5.2h11.4A2.8 2.8 0 0 1 20.5 8v2z"]},
    tools: {body: ["M4.3 6.2h15.4c-.3 2.3-3.6 3.6-7.7 3.6S4.6 8.5 4.3 6.2z", "M11.1 9.4h1.8v1.6h-1.8z", "M7.4 10.6h9.2a1.1 1.1 0 0 1 1.06.8l2.1 7.6a1.2 1.2 0 0 1-1.16 1.5H5.4a1.2 1.2 0 0 1-1.16-1.5l2.1-7.6a1.1 1.1 0 0 1 1.06-.8z"], out: ["M4.3 6.2h15.4c-.3 2.3-3.6 3.6-7.7 3.6S4.6 8.5 4.3 6.2z", "M12 9.6v1", "M7.4 10.6h9.2a1.1 1.1 0 0 1 1.06.8l2.1 7.6a1.2 1.2 0 0 1-1.16 1.5H5.4a1.2 1.2 0 0 1-1.16-1.5l2.1-7.6a1.1 1.1 0 0 1 1.06-.8z"], det: ["M12 18.6a2.9 2.9 0 1 0 0-5.8 2.9 2.9 0 0 0 0 5.8z"], acc: [], needle: "M12 15.7l1.55-1.6"},
    kitchen: {body: ["M4.6 8.7c.3-1.75 3.4-2.9 7.4-2.9s7.1 1.15 7.4 2.9z", "M5.4 8.7h13.2v6.4a2.3 2.3 0 0 1-2.3 2.3H7.7a2.3 2.3 0 0 1-2.3-2.3z"], out: ["M4.6 8.7c.3-1.75 3.4-2.9 7.4-2.9s7.1 1.15 7.4 2.9z", "M5.4 8.7v6.4a2.3 2.3 0 0 0 2.3 2.3h8.6a2.3 2.3 0 0 0 2.3-2.3V8.7", "M5.4 10.9H3.3", "M18.6 10.9h2.1", "M12 5.8V4.4", "M10.6 4.3h2.8"], det: ["M5.4 8.7h13.2"], acc: ["M7.65 18.90C7.70 20.42 9.35 20.82 9.35 21.95A0.95 0.95 0 0 1 7.45 21.95C7.45 21.22 7.50 20.58 7.65 18.90z", "M12.35 18.30C12.40 20.05 13.05 20.51 13.05 21.85A1.05 1.05 0 0 1 10.95 21.85C10.95 20.97 12.20 20.23 12.35 18.30z", "M16.35 18.90C16.40 20.42 16.55 20.82 16.55 21.95A0.95 0.95 0 0 1 14.65 21.95C14.65 21.22 16.20 20.58 16.35 18.90z"]},
    recipes: {body: ["M5.5 19.7V5.7a2.2 2.2 0 0 1 2.2-2.2h10.8v18.4H7.7a2.2 2.2 0 0 1-2.2-2.2z"], out: ["M5.5 19.7V5.7a2.2 2.2 0 0 1 2.2-2.2h10.8v14.1H7.7a2.15 2.15 0 0 0 0 4.3h10.8v-4.3"], det: ["M9.2 7.7h5.8", "M9.2 10.5h3.8", "M18.5 17.6H7.7a2.15 2.15 0 0 0-2.15 2.15"], acc: ["M13.4 17.6h3.2v5.4l-1.6-1.3-1.6 1.3z"]},
    learn: {body: ["M7.5 15.8L7 12.7a3.25 3.25 0 0 1 1.3-6.3 4.2 4.2 0 0 1 7.4 0 3.25 3.25 0 0 1 1.3 6.3l-.5 3.1z", "M7.2 15.8h9.6v3.9a1.3 1.3 0 0 1-1.3 1.3H8.5a1.3 1.3 0 0 1-1.3-1.3z"], out: ["M7.5 15.8L7 12.7a3.25 3.25 0 0 1 1.3-6.3 4.2 4.2 0 0 1 7.4 0 3.25 3.25 0 0 1 1.3 6.3l-.5 3.1z", "M7.2 15.8h9.6v3.9a1.3 1.3 0 0 1-1.3 1.3H8.5a1.3 1.3 0 0 1-1.3-1.3z"], det: ["M10.3 15.8c-.3-1.5-.35-3-.1-4.6", "M13.7 15.8c.3-1.5.35-3 .1-4.6"], acc: ["M7.2 15.8h9.6v3.9a1.3 1.3 0 0 1-1.3 1.3H8.5a1.3 1.3 0 0 1-1.3-1.3z"]},
  };
  let { tab, active, size = 24 }: { tab: string; active: boolean; size?: number } = $props();
  const g = $derived(G[tab]);
  // the calendar shows today's day; it turns over at midnight and when the app comes back from the background
  let day = $state(new Date().getDate());
  $effect(() => {
    if (tab !== "today") return;
    const f = () => (day = new Date().getDate());
    const t = setInterval(f, 60000);
    document.addEventListener("visibilitychange", f);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", f); };
  });
</script>
<svg class="ti" class:on={active} viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
  {#if active}
    {#each g.body as d}<path class="fill" {d} />{/each}
    {#each g.out as d}<path class="edge" {d} />{/each}
    {#each g.acc as d}<path class="acc" {d} />{/each}
    {#if tab !== "today"}{#each g.det as d}<path class="cut" {d} />{/each}{/if}
    {#if g.needle}<path class="needle" d={g.needle} />{/if}
  {:else}
    {#if tab === "kitchen"}{#each g.acc as d}<path class="fill" {d} />{/each}{/if}
    {#each g.out as d}<path class="line" {d} />{/each}
    {#each g.det as d}<path class="line" {d} />{/each}
    {#if g.needle}<path class="line" d={g.needle} />{/if}
  {/if}
  {#if tab === "today"}<text x="12" y={active ? 18.45 : 18.35}>{day}</text>{/if}
</svg>
<style>
  .ti { display: block; overflow: visible; color: currentColor; }
  .line { fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
  .fill { fill: currentColor; }
  .edge { fill: none; stroke: currentColor; stroke-width: 1.4; stroke-linecap: round; stroke-linejoin: round; }
  .acc { fill: var(--accent); }
  /* inner details are cut out of the filled shape in the bar's own colour */
  .cut { fill: none; stroke: var(--tab-cut, var(--bg)); stroke-width: 1.3; stroke-linecap: round; stroke-linejoin: round; }
  .needle { fill: none; stroke: var(--accent); stroke-width: 1.5; stroke-linecap: round; }
  text { font: 650 7.2px var(--f-body); font-variant-numeric: tabular-nums; letter-spacing: -.2px; text-anchor: middle; fill: currentColor; }
  .on text { font-weight: 750; font-size: 7.4px; fill: var(--tab-cut, var(--bg)); }
</style>
