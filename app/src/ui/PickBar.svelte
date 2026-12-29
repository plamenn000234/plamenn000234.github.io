<script lang="ts">
  // While dishes are picked for the order: how many are in it, and the way back to the order.
  import Icon from "./Icon.svelte";
  import { picking, timers } from "../core/ui.svelte";
  import { ord } from "../core/kitchen.svelte";
  import { router } from "../core/router.svelte";
  import { t as tx } from "../core/i18n.svelte";
  const n = $derived(ord.v.lines.length);
  const show = $derived(picking.on && router.route.tab === "recipes" && !timers.list.length);
  $effect(() => { document.documentElement.classList.toggle("picking", show); });
  $effect(() => { if (picking.on && router.route.tab !== "recipes") picking.on = false; });
</script>
{#if show}
  <div class="pk" role="status">
    <button class="x" aria-label={tx("Stop picking")} onclick={() => (picking.on = false)}><Icon name="close" size={18} /></button>
    <span class="t"><b>{tx("Order")}</b> · {n} {n === 1 ? tx("dish") : tx("dishes")}{#if n && ord.v.pax} · {ord.v.pax} {tx("guests")}{/if}</span>
    <button class="go" onclick={() => { picking.on = false; router.go("#kitchen"); }}>{tx("Done")}<Icon name="fwd" size={16} /></button>
  </div>
{/if}
<style>
  .pk { position: fixed; z-index: 24; left: calc(var(--rl) + 12px); right: 12px; bottom: calc(var(--tabh) + var(--sab) + 20px); max-width: 560px; margin: 0 auto; display: flex; align-items: center; gap: 8px; padding: 6px 6px 6px 6px; border-radius: var(--r-c); background: var(--ink); color: var(--surface); box-shadow: var(--sh-3, var(--sh-2)); animation: up .3s var(--ease-out) both; }
  @keyframes up { from { transform: translateY(16px); opacity: 0; } }
  .t { flex: 1; font-size: 15px; } .t b { font-weight: 700; }
  .x, .go { border: 0; min-height: 44px; border-radius: var(--r-c); display: inline-flex; align-items: center; justify-content: center; gap: 4px; font: 600 15px var(--f-body, inherit); }
  .x { width: 44px; background: transparent; color: inherit; opacity: .75; }
  .go { padding: 0 16px 0 18px; background: var(--accent); color: #fff; }
  @media (min-width: 981px) { .pk { bottom: 20px; } }
</style>
