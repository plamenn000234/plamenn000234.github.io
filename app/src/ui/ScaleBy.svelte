<script lang="ts">
  // Two more ways to scale a card (analysis 10.12, item 9):
  // by portion size ("80 guests × 120 g instead of 160 g") and from an ingredient on hand ("I have 2.4 kg of lamb").
  // Both end in a number of portions at the card's own size, so the rest of the screen (PDF, order, cook mode) stays the same.
  import { t as tx } from "../core/i18n.svelte";
  import { fmtG } from "../core/util";
  import type { Detail, Recipe } from "../core/catalog";
  import { untrack } from "svelte";

  let { r, d, onpick }: { r: Recipe; d: Detail; onpick: (p: number, why: string) => void } = $props();
  let mode = $state<"size" | "have">("size");
  let guests = $state(untrack(() => r.N)), size = $state(untrack(() => r.pg || 0)); // start from the card, then the cook edits
  const isY = (n: string) => /^(cooked |total )?yield/i.test(n);
  // ingredients with a weight, the heaviest first (the one a cook is most likely to have a fixed amount of)
  const ings = $derived(d.c.flatMap((c) => c[2]).filter((x) => typeof x[1] === "number" && (x[1] as number) > 0 && !isY(x[0])).sort((a, b) => (b[1] as number) - (a[1] as number)) as [string, number][]);
  let ing = $state(0), have = $state(0);
  $effect(() => { if (ings.length && !have) have = Math.round(ings[0][1] * 10) / 10; });
  const bySize = $derived(r.pg && size > 0 && guests > 0 ? Math.ceil((guests * size) / r.pg) : 0);
  const byHave = $derived(ings[ing] && have > 0 ? Math.max(1, Math.floor((r.N * have) / ings[ing][1])) : 0);
</script>

<div class="sb card">
  <div class="seg" role="tablist">
    <button role="tab" aria-selected={mode === "size"} onclick={() => (mode = "size")}>{tx("By portion size")}</button>
    <button role="tab" aria-selected={mode === "have"} onclick={() => (mode = "have")}>{tx("From what I have")}</button>
  </div>
  {#if mode === "size"}
    {#if r.pg}
      <div class="row">
        <label><span>{tx("Guests")}</span><input type="number" inputmode="numeric" min="1" bind:value={guests} /></label>
        <label><span>{tx("Portion")}, {r.pu || "g"}</span><input type="number" inputmode="decimal" min="1" bind:value={size} /></label>
      </div>
      <p class="note">{tx("The card portion is")} {r.pg} {r.pu || "g"}. {#if bySize}{tx("Same total food as")} <b>{bySize}</b> {tx("card portions")}.{/if}</p>
      <button class="go" disabled={!bySize} onclick={() => onpick(bySize, guests + " × " + size + " " + (r.pu || "g"))}>{tx("Scale to")} {bySize || "—"}</button>
    {:else}<p class="note">{tx("This card has no portion weight; scale by portions or from an ingredient.")}</p>{/if}
  {:else}
    {#if ings.length}
      <div class="row">
        <label class="wide"><span>{tx("Ingredient")}</span><select bind:value={ing} onchange={() => (have = Math.round(ings[ing][1] * 10) / 10)}>{#each ings as x, i}<option value={i}>{x[0]}</option>{/each}</select></label>
        <label><span>{tx("I have")}, g</span><input type="number" inputmode="decimal" min="1" bind:value={have} /></label>
      </div>
      <p class="note">{tx("The base batch uses")} {fmtG(ings[ing][1])} {tx("for")} {r.N}. {#if byHave}{tx("Enough for")} <b>{byHave}</b> {tx("portions (rounded down, so nothing runs short)")}.{/if}</p>
      <button class="go" disabled={!byHave} onclick={() => onpick(byHave, fmtG(have) + " " + ings[ing][0])}>{tx("Scale to")} {byHave || "—"}</button>
    {:else}<p class="note">{tx("No weighed ingredients on this card.")}</p>{/if}
  {/if}
</div>

<style>
  .sb { padding: 12px 14px; margin: -6px 0 16px; display: grid; gap: 10px; }
  .seg { display: flex; gap: 4px; background: var(--sunk); border-radius: 999px; padding: 3px; }
  .seg button { flex: 1; border: 0; border-radius: 999px; min-height: 38px; background: transparent; color: var(--ink-2); font: 600 14px var(--f-body, inherit); }
  .seg button[aria-selected="true"] { background: var(--surface); color: var(--ink); box-shadow: var(--sh-1); }
  .row { display: flex; flex-wrap: wrap; gap: 10px; }
  label { display: grid; gap: 4px; flex: 1 1 110px; min-width: 0; font-size: 12px; color: var(--muted); letter-spacing: .04em; text-transform: uppercase; }
  label.wide { flex: 2 1 200px; }
  /* width 100%: a number field's own width made the two fields spill past a 390 px phone screen */
  input, select { width: 100%; min-width: 0; box-sizing: border-box; border: 0; border-radius: var(--r-s); background: var(--sunk); padding: 10px 12px; font: 600 16px var(--f-body, inherit); color: var(--ink); min-height: 44px; text-transform: none; letter-spacing: 0; }
  .note { margin: 0; font-size: 14px; color: var(--ink-2); }
  .go { justify-self: start; border: 0; border-radius: 999px; min-height: 44px; padding: 0 18px; background: var(--accent); color: var(--accent-ink); font: 700 15px var(--f-body, inherit); }
  .go:disabled { opacity: .45; }
</style>
