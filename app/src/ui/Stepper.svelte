<script lang="ts">
  import { t as tx } from "../core/i18n.svelte";
  let { value = $bindable(), min = 1, max = 5000, label = "Portions" }: { value: number; min?: number; max?: number; label?: string } = $props();
  const set = (v: number) => (value = Math.max(min, Math.min(max, Math.round(v) || min)));
  // the field always shows the number the grams are counted for (typing "-5" leaves 1, not "-5")
  function typed(el: HTMLInputElement) { set(Number(el.value)); el.value = String(value); }
</script>
<div class="stp">
  <button type="button" aria-label={tx("Fewer " + label.toLowerCase())} onclick={() => set(value - 1)}>−</button>
  <input type="number" inputmode="numeric" aria-label={tx(label)} {min} {max} value={value} onchange={(e) => typed(e.target as HTMLInputElement)} />
  <button type="button" aria-label={tx("More " + label.toLowerCase())} onclick={() => set(value + 1)}>+</button>
</div>
<style>
.stp { display: inline-flex; align-items: center; gap: 2px; padding: 3px; border-radius: var(--r-c); background: var(--sunk); }
  .stp:has(input:focus-visible) { box-shadow: inset 0 0 0 2px var(--ink); }
  button { width: 40px; height: 40px; border: 0; border-radius: var(--r-c); background: var(--raised); box-shadow: var(--sh-1); font-size: 20px; line-height: 1; transition: transform .15s var(--ease); }
  button:active { transform: scale(.9); }
  input { width: 64px; border: 0; background: transparent; text-align: center; font: 700 20px var(--f-num); padding: 6px 0; -moz-appearance: textfield; appearance: textfield; font-variant-numeric: tabular-nums; outline: none; }
  input::-webkit-inner-spin-button { display: none; }
</style>
