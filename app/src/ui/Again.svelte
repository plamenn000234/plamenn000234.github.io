<script lang="ts">
  import { t as tx } from "../core/i18n.svelte";
  // "Would you cook it again?": one tap, kept in the diary; the first screen offers the good ones again and leaves out the others.
  import { history, type Mark } from "../core/diary";
  import { diary, markDish } from "../core/diary.svelte";
  import { haptic } from "../core/ui.svelte";
  let { id, name = "", day, ondone }: { id: string; name?: string; /** when it was cooked, if the diary does not know it yet */ day?: string; ondone?: (m: Mark) => void } = $props();
  const m = $derived(history(diary.v, id).m);
  const ALL: [Mark, string][] = [[1, "Yes"], [0, "Maybe"], [-1, "No"]];
  const pick = (x: Mark) => { haptic(8); markDish(id, x, day); ondone?.(x); };
</script>
<div class="ag" role="group" aria-label="{tx('Would you cook it again?')} {name}">{#each ALL as [x, t] (x)}<button aria-pressed={m === x} onclick={() => pick(x)}>{tx(t)}</button>{/each}</div>
<style>
  .ag { display: flex; flex-wrap: wrap; gap: 8px; } button { min-height: 44px; min-width: 72px; padding: 0 16px; border: 0; border-radius: var(--r-c); background: none; color: var(--ink); box-shadow: inset 0 0 0 1.5px var(--line); font-size: 14.5px; font-weight: 600; }
  button[aria-pressed="true"] { background: var(--ink); color: var(--surface); box-shadow: none; } button:active { transform: scale(.97); }
</style>
