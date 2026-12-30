<script lang="ts">
  import { t as tx, rt } from "../core/i18n.svelte";
  // Search the library and add a dish to the current order without leaving the Kitchen; My week passes its own add and texts.
  import Icon from "./Icon.svelte";
  import Dish from "./Dish.svelte";
  import { search, type Recipe, dishPic } from "../core/catalog";
  import { addLine, inOrder } from "../core/kitchen.svelte";
  import { replan } from "../core/remind";
  import { who } from "../core/who.svelte";
  interface To { add: (r: Recipe) => void; has: (id: string) => boolean; title: (r: Recipe) => string; note: (r: Recipe) => string; ph: string }
  let { onadd, to }: { onadd?: () => void; to?: To } = $props();
  let q = $state("");
  const hits = $derived<Recipe[]>(q.trim().length < 2 ? [] : search({ q, coll: -1, diet: 0, free: new Set(), low: false, sort: "rel", home: who.home }).list.slice(0, 6));
  const has = (id: string) => (to ? to.has(id) : inOrder(id));
  function add(r: Recipe) { if (to) { to.add(r); q = ""; return; } if (!inOrder(r.id)) addLine(r.id); replan(); q = ""; onadd?.(); }
</script>
<div class="add">
  <label class="box"><Icon name="search" size={17} /><input bind:value={q} aria-label={tx("Add a dish")} placeholder={tx(to?.ph ?? "Add a dish: type a name")} autocomplete="off" /></label>
  {#if hits.length}<ul class="hits card">{#each hits as r (r.id)}<li><button onclick={() => add(r)} disabled={has(r.id)}><Dish kind={dishPic(r)} size={32} /><span><b>{to ? to.title(r) : rt(r)}</b><small>{to ? to.note(r) : inOrder(r.id) ? tx("In the order") : r.N + " " + tx("portions on the card")}</small></span><Icon name={has(r.id) ? "check" : "plus"} size={17} /></button></li>{/each}</ul>
  {:else if q.trim().length >= 2}<p class="note">{tx("Nothing found.")}</p>{/if}
</div>
<style>
  .add { display: grid; grid-template-columns: minmax(0, 1fr); gap: 8px; margin-bottom: 12px; }
  .box { display: flex; align-items: center; gap: 8px; padding: 0 14px; border-radius: var(--r-s); background: var(--sunk); color: var(--muted); }
  .box input { flex: 1; min-width: 0; border: 0; background: transparent; padding: 12px 0; font-size: 16px; outline: none; color: var(--ink); }
  .box:focus-within { box-shadow: inset 0 0 0 2px var(--ink); background: var(--raised); }
  .hits { list-style: none; margin: 0; padding: 4px; }
  .hits button { width: 100%; display: flex; align-items: center; gap: 10px; padding: 8px 10px; border: 0; border-radius: var(--r-c); background: transparent; text-align: left; color: var(--ink); }
  .hits button:hover:not(:disabled) { background: var(--sunk); }
  .hits button:disabled { opacity: .55; }
  .hits span { flex: 1; min-width: 0; display: grid; } .hits b { font: 600 14.5px var(--f-display); } .hits small { font-size: 12px; color: var(--muted); }
</style>
