<script lang="ts">
  import { tp } from "../core/i18n.svelte";
  let { label, options, value = $bindable() }: { label: string; options: string[]; value: number } = $props();
</script>
<label class="fld"><span>{tp(label)}</span>
  <select value={String(value)} onchange={(e) => (value = Number((e.target as HTMLSelectElement).value))}>
    {#each options as o, i}<option value={String(i)}>{tp(o)}</option>{/each}
  </select>
</label>
<style>
.fld { display: grid; gap: 6px; min-width: 0; }
  .fld > span { font-size: 12.5px; color: var(--muted); font-weight: 500; }
  select { width: 100%; min-width: 0; border: 0; border-radius: var(--r-s); background: var(--sunk);
    padding: 13px 38px 13px 14px; font-size: 15px; outline: none; }
  select:focus { box-shadow: inset 0 0 0 2px var(--ink); }
</style>
