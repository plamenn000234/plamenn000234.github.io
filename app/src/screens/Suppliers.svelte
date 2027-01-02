<script lang="ts">
  import { t as tx, tf } from "../core/i18n.svelte";
  // Suppliers: name and phone. In the order list, "By supplier" groups products and opens WhatsApp or Viber.
  import Icon from "../ui/Icon.svelte";
  import Button from "../ui/Button.svelte";
  import Empty from "../ui/Empty.svelte";
  import { sup } from "../core/kitchen.svelte";
  import { undoable } from "../core/undo";
  import { toast } from "../core/ui.svelte";
  let name = $state(""), phone = $state("");
  const s = sup.v;
  function add() {
    const n = name.trim(); if (!n) { toast.show(tx("Add a supplier name")); return; }
    s.list.push({ id: "s" + Date.now().toString(36), name: n, phone: phone.trim() }); sup.save(); name = ""; phone = ""; toast.show(tx("Supplier added"));
  }
  function remove(id: string) {
    undoable("Supplier deleted", [sup], () => { s.list = s.list.filter((x) => x.id !== id); for (const k of Object.keys(s.map)) if (s.map[k] === id) delete s.map[k]; sup.save(); });
  }
  const linked = $derived(Object.keys(s.map).length);
</script>
<div class="page">
  <a class="back" href="#kitchen"><Icon name="back" size={16} />{tx("Kitchen")}</a>
  <div class="sub-h"><div><h1>{tx("Suppliers")}</h1></div></div>
  {#if !s.list.length}<Empty art="bag" title={tx("No suppliers yet")}>{tx("Add a name and a phone. Then choose “By supplier” in the order list: each supplier gets their own part of the order in WhatsApp or Viber.")}</Empty>
  {:else}<div class="card list">
    {#each s.list as x (x.id)}
      <div class="row"><input aria-label={tx("Supplier name")} bind:value={x.name} onchange={() => sup.save()} placeholder={tx("Supplier name")} /><input aria-label={tx("Phone")} type="tel" bind:value={x.phone} onchange={() => sup.save()} placeholder={tx("Phone")} />
        <button class="x" aria-label={tf("Delete {0}", x.name)} onclick={() => remove(x.id)}><Icon name="trash" size={18} /></button></div>
    {/each}
  </div><p class="note">{linked === 1 ? tx("1 product has a supplier.") : tf("{0} products have a supplier.", linked)} {tx("Choose “By supplier” in the order list and pick one for each product. The app remembers it for the next order.")}</p>{/if}
  <form class="card pad new" onsubmit={(e) => { e.preventDefault(); add(); }}><h2>{tx("New supplier")}</h2>
    <label class="tf"><span>{tx("Name")}</span><input aria-label={tx("New supplier")} bind:value={name} placeholder={tx("e.g. Metro")} maxlength="60" /></label>
    <label class="tf"><span>{tx("Phone with the country code, for WhatsApp")}</span><input aria-label={tx("New supplier phone")} type="tel" bind:value={phone} placeholder="+34 612 345 678" /></label>
    <div class="acts"><Button kind="pri" disabled={!name.trim()}>{tx("Add supplier")}</Button><Button href="#kitchen">{tx("Back to the order")}</Button></div>
  </form>
</div>
<style>
  .list { max-width: 720px; padding: 4px 0; } .list .row + .row { box-shadow: inset 0 1px 0 var(--hair); } .new { max-width: 720px; margin-top: 20px; display: grid; gap: 12px; } .new h2 { font: 600 18px var(--f-display); }
  .row { display: grid; grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr) 40px; gap: 8px; padding: 10px 12px; align-items: center; }
  .row input { min-width: 0; border: 0; border-radius: var(--r-s); background: var(--sunk); padding: 10px 12px; font-size: 15px; outline: none; }
  .row input:focus { box-shadow: inset 0 0 0 2px var(--ink); background: var(--raised); }
  .x { width: 40px; height: 40px; border: 0; border-radius: var(--r-c); background: transparent; color: var(--muted); display: grid; place-items: center; }
  .note { margin-top: 10px; }
  /* phone: the name gets the whole first line, so it is not cut off */
  @media (max-width: 480px) { .row { grid-template-columns: minmax(0, 1fr) 40px; } .row input:first-child { grid-column: 1 / -1; } }
</style>
