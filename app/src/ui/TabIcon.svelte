<script lang="ts">
  // Bottom-tab icons drawn for Toquebook (13.12): kitchen objects instead of stock glyphs — a calendar with today's date,
  // the scale, a pot on the flame, the recipe book with its ribbon, the toque. A closed tab is a line drawing in the muted
  // colour; the open tab is filled graphite with its one orange part (calendar header, scale needle, flame, ribbon, toque band).
  type G = { body: string[]; out: string[]; det: string[]; acc: string[]; needle?: string };
  const flame = (x: number) => `M${x} 19c.8.85 1.2 1.5 1.2 2.1a1.2 1.2 0 0 1-2.4 0c0-.6.4-1.25 1.2-2.1z`;
  const CAL = "M3.5 7.8A2.8 2.8 0 0 1 6.3 5h11.4a2.8 2.8 0 0 1 2.8 2.8v9.9a2.8 2.8 0 0 1-2.8 2.8H6.3a2.8 2.8 0 0 1-2.8-2.8z";
  const SCALE = "M7.2 10h9.6a1 1 0 0 1 .97.76l2.06 8.24a1.2 1.2 0 0 1-1.16 1.5H5.33a1.2 1.2 0 0 1-1.16-1.5l2.06-8.24A1 1 0 0 1 7.2 10z";
  const BOWL = "M4.5 5.5h15a7.5 3 0 0 1-15 0z";
  const LID = "M4.8 9.2c.4-1.6 3.4-2.6 7.2-2.6s6.8 1 7.2 2.6z";
  const BAND = "M7.3 15.4h9.4v4.4a1.3 1.3 0 0 1-1.3 1.3H8.6a1.3 1.3 0 0 1-1.3-1.3z";
  const G: Record<string, G> = {
    today: { body: [CAL], out: [CAL, "M8 3v3.6", "M16 3v3.6"], det: ["M3.5 9.7h17"], acc: ["M3.5 9.7V7.8A2.8 2.8 0 0 1 6.3 5h11.4a2.8 2.8 0 0 1 2.8 2.8v1.9z"] },
    tools: { body: [BOWL, "M11.2 8.4h1.6v1.8h-1.6z", SCALE], out: [BOWL, "M12 8.5V10", SCALE], det: ["M12 18.3a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"], acc: [], needle: "M12 15.3l1.6-1.7" },
    kitchen: { body: [LID, "M5.5 9.2h13v6.6a2.2 2.2 0 0 1-2.2 2.2H7.7a2.2 2.2 0 0 1-2.2-2.2z"], out: [LID, "M5.5 9.2v6.6a2.2 2.2 0 0 0 2.2 2.2h8.6a2.2 2.2 0 0 0 2.2-2.2V9.2", "M5.5 11.4H3.4", "M18.5 11.4h2.1", "M12 6.6V5.2", "M10.7 5.1h2.6"], det: ["M5.5 11.4h13"], acc: [flame(8.4), flame(12), flame(15.6)] },
    recipes: { body: ["M5.5 19.7V5.8A2.3 2.3 0 0 1 7.8 3.5h10.7v18.4H7.7a2.2 2.2 0 0 1-2.2-2.2z"], out: ["M5.5 19.7V5.8A2.3 2.3 0 0 1 7.8 3.5h10.7v14H7.7a2.2 2.2 0 0 0 0 4.4h10.8v-4.4"], det: ["M9.4 7.6h5.6", "M9.4 10.4h3.6"], acc: ["M13.2 17.5h3.4v5.3l-1.7-1.35-1.7 1.35z"] },
    learn: { body: ["M7.3 15.4v-3.1a3.4 3.4 0 0 1 .3-6.6 4.6 4.6 0 0 1 8.8 0 3.4 3.4 0 0 1 .3 6.6v3.1z", BAND], out: ["M7.3 15.4v-3.1a3.4 3.4 0 0 1 .3-6.6 4.6 4.6 0 0 1 8.8 0 3.4 3.4 0 0 1 .3 6.6v3.1", BAND], det: ["M10.4 15.4c-.3-1.3-.3-2.6 0-3.9", "M13.6 15.4c.3-1.3.3-2.6 0-3.9"], acc: [BAND] },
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
  {#if tab === "today"}<text x="12" y={active ? 18.3 : 18.2}>{day}</text>{/if}
</svg>
<style>
  .ti { display: block; overflow: visible; color: currentColor; }
  .line { fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
  .fill { fill: currentColor; }
  .edge { fill: none; stroke: currentColor; stroke-width: 1.4; stroke-linecap: round; stroke-linejoin: round; }
  .acc { fill: var(--accent); }
  /* inner details are cut out of the filled shape in the bar's own colour */
  .cut { fill: none; stroke: var(--bg); stroke-width: 1.3; stroke-linecap: round; stroke-linejoin: round; }
  .needle { fill: none; stroke: var(--accent); stroke-width: 1.5; stroke-linecap: round; }
  text { font: 650 7.2px var(--f-body); font-variant-numeric: tabular-nums; letter-spacing: -.2px; text-anchor: middle; fill: currentColor; }
  .on text { font-weight: 750; font-size: 7.4px; fill: var(--bg); }
</style>
