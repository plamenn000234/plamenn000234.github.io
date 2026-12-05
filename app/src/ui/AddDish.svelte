<script lang="ts">
  import { t as tx } from "../core/i18n.svelte";
  // Search the library and add a dish to the current order without leaving the Kitchen.
  import Icon from "./Icon.svelte";
  import Dish from "./Dish.svelte";
  import { filtered, type Recipe } from "../core/catalog";
  import { addLine, inOrder } from "../core/kitchen.svelte";
  import { replan } from "../core/remind";
  let { onadd }: { onadd?: () => void } = $props();
  let q = $state("");
  const hits = $derived<Recipe[]>(q.trim().length < 2 ? [] : filtered({ q, coll: -1, diet: 0, free: new Set(), low: false, sort: "rel" }).slice(0, 6));
  function add(r: Recipe) { if (!inOrder(r.id)) addLine(r.id); replan(); q = ""; onadd?.(); }
</script>
<div class="add">
  <label class="box"><Icon name="search" size={17} /><input bind:value={q} aria-label={tx("Add a dish")} placeholder={tx("Add a dish: type a name")} autocomplete="off" /></label>
  {#if hits.length}<ul class="hits card">{#each hits as r (r.id)}<li><button onclick={() => add(r)} disabled={inOrder(r.id)}><Dish kind={r.ty[1]} size={32} /><span><b>{r.t}</b><small>{inOrder(r.id) ? tx("In the order") : r.N + " " + tx("portions on the card")}</small></span><Icon name={inOrder(r.id) ? "check" : "plus"} size={17} /></button></li>{/each}</ul>
  {:else if q.trim().length >= 2}<p class="note">{tx("Nothing found.")}</p>{/if}
</div>
<style>
  .add { display: grid; gap: 8px; margin-bottom: 12px; }
  .box { display: flex; align-items: center; gap: 8px; padding: 0 14px; border-radius: var(--r-s); background: var(--sunk); color: var(--muted); }
  .box input { flex: 1; min-width: 0; border: 0; background: transparent; padding: 12px 0; font-size: 16px; outline: none; color: var(--ink); }
  .box:focus-within { box-shadow: inset 0 0 0 2px var(--ink); background: var(--raised); }
  .hits { list-style: none; margin: 0; padding: 4px; }
  .hits button { width: 100%; display: flex; align-items: center; gap: 10px; padding: 8px 10px; border: 0; border-radius: 10px; background: transparent; text-align: left; color: var(--ink); }
  .hits button:hover:not(:disabled) { background: var(--sunk); }
  .hits button:disabled { opacity: .55; }
  .hits span { flex: 1; min-width: 0; display: grid; } .hits b { font: 600 14.5px var(--f-display); } .hits small { font-size: 12px; color: var(--muted); }
</style>
