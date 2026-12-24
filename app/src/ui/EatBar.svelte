<script lang="ts">
  import { t as tx, cap } from "../core/i18n.svelte";
  // One line above the sets: what this table does not eat, and the sheet to change it.
  import Icon from "./Icon.svelte";
  import Sheet from "./Sheet.svelte";
  import Button from "./Button.svelte";
  import EatPick from "./EatPick.svelte";
  import { ALG } from "../core/constants";
  import { EAT, eatsAll } from "../core/eat";
  import { eat } from "../core/weekState.svelte";
  let open = $state(false);
  const names = $derived([...EAT.filter(([k]) => eat.v.no.includes(k)).map((x) => tx(x[1])), ...eat.v.al.map((a) => tx((ALG as Record<number, string>)[a]))].map((x) => x.toLowerCase()).join(", "));
</script>
<button class="eb" onclick={() => (open = true)}><Icon name="filter" size={18} /><span>{#if eatsAll(eat.v)}<b>{tx("What don't you eat?")}</b><small>{tx("The sets change to fit you")}</small>{:else}<b>{tx("Without")}: {names}</b><small>{tx("Dishes that do not fit are replaced")}</small>{/if}</span><Icon name="fwd" size={16} /></button>
{#if open}<Sheet title={tx("What don't you eat?")} note={cap(tx("you or anyone at your table"))} onclose={() => (open = false)}><div class="p"><EatPick /></div>{#snippet foot()}<Button kind="pri" onclick={() => (open = false)}>{tx("Show the sets")}</Button>{#if !eatsAll(eat.v)}<Button onclick={() => eat.set({ no: "", al: [] })}>{tx("Clear")}</Button>{/if}{/snippet}</Sheet>{/if}
<style>
  .eb { width: 100%; display: flex; align-items: center; gap: 12px; padding: 12px 2px; margin-bottom: 16px; border: 0; background: none; color: var(--ink); text-align: left; box-shadow: inset 0 1px 0 var(--line), inset 0 -1px 0 var(--line); }
  span { flex: 1; min-width: 0; display: grid; gap: 1px; } b { font: 600 16px/1.3 var(--f-display); } small { font-size: 13.5px; color: var(--muted); } .p { padding-top: 14px; } .eb > :global(svg:last-child) { color: var(--muted); }
</style>
