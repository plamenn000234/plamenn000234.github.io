<script lang="ts">
  import { t as tx } from "../core/i18n.svelte";
  // The order of a list, on the line of its count: the phone's own list of choices opens on a tap.
  import Icon from "./Icon.svelte";
  let { options, value = $bindable() }: { options: string[]; value: number } = $props();
</script>
<label class="so"><span>{tx(options[value])}</span><Icon name="down" size={14} /><select aria-label={tx("Sort")} value={String(value)} onchange={(e) => (value = Number(e.currentTarget.value))}>{#each options as o, i (o)}<option value={String(i)}>{tx(o)}</option>{/each}</select></label>
<style>
  .so { position: relative; flex: none; display: inline-flex; align-items: center; gap: 6px; min-height: 44px; font-size: 14.5px; font-weight: 600; color: var(--ink); }
  select { position: absolute; inset: 0; width: 100%; opacity: 0; font-size: 16px; cursor: pointer; }
  .so:focus-within { outline: 2px solid var(--ink); outline-offset: 2px; border-radius: var(--r-s); }
</style>
