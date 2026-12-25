<script lang="ts">
  import { t as tx, dloc } from "../core/i18n.svelte";
  // The cooking day of a set: today or one of the six days after it. Sunday is only the suggestion; whoever opens the app on a Monday can start the same evening.
  import { cookDays, dayOf } from "../core/week";
  let { start = $bindable() }: { start: string } = $props();
  const days = $derived(cookDays(start));
  const w = (d: string, o: Intl.DateTimeFormatOptions) => dayOf(d, 0).toLocaleDateString(dloc(), o).replace(".", "");
</script>
<div class="cd"><p>{tx("Cooking day")}: <b>{w(start, { weekday: "long", day: "numeric", month: "long" })}</b></p>
  <div class="row" role="group" aria-label={tx("Cooking day")}>{#each days as d (d)}<button type="button" aria-pressed={d === start} aria-label={w(d, { weekday: "long", day: "numeric", month: "long" })} onclick={() => (start = d)}><small>{w(d, { weekday: "short" })}</small><b class="num">{dayOf(d, 0).getDate()}</b></button>{/each}</div></div>
<style>
  .cd { display: grid; gap: 8px; } p { font-size: 15px; }
  .row { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 4px; max-width: 420px; }
  button { min-height: 50px; padding: 0; display: grid; place-content: center; justify-items: center; gap: 1px; border: 0; border-radius: var(--r-c); background: var(--sunk); color: var(--ink); } small { font-size: 12.5px; line-height: 1.2; color: var(--ink-2); text-transform: capitalize; } button b { font: 600 17px/1.1 var(--f-display); }
  [aria-pressed="true"] { background: var(--ink); color: var(--surface); } [aria-pressed="true"] small { color: inherit; }
</style>
