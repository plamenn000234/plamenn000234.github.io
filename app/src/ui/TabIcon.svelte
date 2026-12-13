<script lang="ts">
  // Bottom-tab pictures for Toquebook (13.12): small kitchen objects on the pass, in three-quarter view — a calendar with
  // today's date, the scale, a stockpot, the recipe book, the toque. A closed tab stands in the shade of the pass (muted);
  // the open tab is lit by the heat lamp: warm porcelain, its one orange part, and one small change (the page curls, the
  // needle swings and flour lands in the bowl, the lid lifts and lets the steam out, the ribbon swings, the band lights).
  // Drawing in tabArt.ts, colours and motion in tab-art.css.
  import { art } from "./tabArt";
  import "./tab-art.css";
  let { tab, active, size = 28 }: { tab: string; active: boolean; size?: number } = $props();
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
<!-- eslint-disable-next-line svelte/no-at-html-tags -- our own drawing from tabArt.ts, only the day number is inserted -->
<svg class="ti ta" class:on={active} viewBox="0 0 28 28" width={size} height={size} aria-hidden="true">{@html art(tab, day)}</svg>
