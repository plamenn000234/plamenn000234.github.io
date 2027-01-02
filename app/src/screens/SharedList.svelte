<script lang="ts">
  import { untrack } from "svelte";
  import { t as tx } from "../core/i18n.svelte";
  // A shopping list somebody sent (#list-<id>): tick it and add to it, no account needed.
  import BuyList, { type Buy } from "../ui/BuyList.svelte";
  import Button from "../ui/Button.svelte";
  import { SECS } from "../core/listdiff";
  import { haptic } from "../core/ui.svelte";
  import { router } from "../core/router.svelte";
  import { ownLines, wk } from "../core/weekState.svelte";
  import { guest, guestEdit, listNet, openList, watchList } from "../core/slist.svelte";
  let { id = "" }: { id?: string } = $props();
  const g = $derived(guest.v?.id === id ? guest.v : null);
  let asked = $state(false);
  // your own list, opened from your own link
  const self = () => wk.v.sh?.id === id;
  $effect(() => { if (untrack(self)) { router.swap("#week?v=2"); return; } if (!id) { asked = true; return; } let stop: (() => void) | undefined, on = true; openList(id).then(() => { asked = true; if (on && guest.v?.id === id) stop = watchList("guest"); }); return () => { on = false; stop?.(); }; });
  const secs = $derived(SECS.map((_, i): Buy[] => (g?.l || []).filter((x) => x[1] === i).map(([k, , n, a]) => ({ k, n, a }))));
  const own = $derived((g?.own || []).map((n): Buy => ({ k: "o:" + n, n, a: "" }))), got = $derived(new Set(g?.done || []));
  function tick(k: string) { haptic(8); guestEdit((x) => { x.done = x.done.includes(k) ? x.done.filter((y) => y !== k) : [...x.done, k]; }); }
  const add = (text: string) => guestEdit((x) => { const r = ownLines(text, x.own); x.own = r.own; x.done = x.done.filter((k) => !r.back.includes(k)); });
  const drop = (n: string) => guestEdit((x) => { x.own = x.own.filter((y) => y !== n); x.done = x.done.filter((k) => k !== "o:" + n); });
</script>
<div class="page"><div class="mast"><h1>{tx("Shared list")}</h1></div>
  {#if g}{#snippet head()}<p class="st" role="status">{tx(listNet.s === "off" ? "No connection. Your ticks are kept and sent later" : "What you tick, the other phone sees too.")}</p>{/snippet}
    <BuyList {secs} {own} {got} {head} ontick={tick} onadd={add} ondrop={drop} />
    <section class="more"><p>{tx("This list was made with Toquebook: pick three dishes, cook them once and eat all week. It is free.")}</p><Button href="#sets">{tx("See the ready sets")}</Button></section>
  {:else if asked}<section class="ticket no"><h2>{tx(listNet.s === "gone" ? "This list is closed" : "The list did not open")}</h2><p>{tx(listNet.s === "gone" ? "Its owner stopped sharing it, or nobody used it for 60 days. Ask for a new link." : "Check the connection and try again.")}</p>
      {#if listNet.s === "gone"}<Button href="#sets">{tx("See the ready sets")}</Button>{:else}<Button kind="pri" onclick={() => { asked = false; openList(id).then(() => (asked = true)); }}>{tx("Try again")}</Button>{/if}</section>
  {:else}<div class="skel" aria-busy="true"></div>{/if}
</div>
<style>
  .st { flex: 1 0 100%; font-size: 14.5px; color: var(--muted); } .more { max-width: 720px; margin-top: 26px; display: grid; gap: 12px; justify-items: start; font-size: 15px; }
  .no { display: grid; gap: 10px; justify-items: start; padding: 20px; max-width: 720px; } .no h2 { font: 800 26px/1.05 var(--f-mark); } .skel { height: 240px; border-radius: var(--r); background: var(--sunk); }
</style>
