<script lang="ts">
  import { t as tx, tf } from "../core/i18n.svelte";
  // Suppliers: name and phone. In the order list, "By supplier" groups products and opens WhatsApp or Viber.
  import Icon from "../ui/Icon.svelte";
  import Button from "../ui/Button.svelte";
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
  <p class="note">{tx("Saved on this device. Write the phone in international format, e.g. +359 88 123 4567, so WhatsApp opens the right chat. Then in the order list switch to “By supplier” and pick a supplier for each product. The app remembers it for every next order.")}</p>
  <div class="group list">
    {#each s.list as x (x.id)}
      <div class="row"><input aria-label={tx("Supplier name")} bind:value={x.name} onchange={() => sup.save()} placeholder={tx("Supplier name")} /><input aria-label={tx("Phone")} type="tel" bind:value={x.phone} onchange={() => sup.save()} placeholder={tx("Phone")} />
        <button class="x" aria-label="Delete {x.name}" onclick={() => remove(x.id)}><Icon name="trash" size={18} /></button></div>
    {/each}
    <div class="row new"><input aria-label={tx("New supplier")} bind:value={name} placeholder={tx("New supplier, e.g. Metro")} maxlength="60" onkeydown={(e) => e.key === "Enter" && add()} /><input aria-label={tx("New supplier phone")} type="tel" bind:value={phone} placeholder={tx("Phone (optional)")} onkeydown={(e) => e.key === "Enter" && add()} />
      <button class="x add" aria-label={tx("Add supplier")} onclick={add}><Icon name="plus" size={18} /></button></div>
  </div>
  {#if s.list.length}<p class="note">{linked === 1 ? tx("1 product has a supplier.") : tf("{0} products have a supplier.", linked)}</p>{/if}
  <div class="acts" style="margin-top:16px"><Button href="#kitchen" kind="pri" icon="kitchen">{tx("Back to the order")}</Button></div>
</div>
<style>
  .list { margin-top: 16px; }
  .row { display: grid; grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr) 40px; gap: 8px; padding: 10px 12px; align-items: center; }
  .row input { min-width: 0; border: 0; border-radius: var(--r-s); background: var(--sunk); padding: 10px 12px; font-size: 15px; outline: none; }
  .row input:focus { box-shadow: inset 0 0 0 2px var(--ink); background: var(--raised); }
  .x { width: 40px; height: 40px; border: 0; border-radius: var(--r-c); background: transparent; color: var(--muted); display: grid; place-items: center; }
  .x.add { background: var(--pri); color: var(--pri-ink); }
  .note { margin-top: 10px; }
  /* phone: the name gets the whole first line, so "New supplier, e.g. Metro" is not cut off */
  @media (max-width: 480px) { .row { grid-template-columns: minmax(0, 1fr) 40px; } .row input:first-child { grid-column: 1 / -1; } }
</style>
