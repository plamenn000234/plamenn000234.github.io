<script module lang="ts">
  /** `f` = the dishes that need it, when the week has several. */
  export interface Buy { k: string; n: string; a: string; f?: string }
</script>
<script lang="ts">
  import { t as tx } from "../core/i18n.svelte";
  // A shopping list by shop section, with your own lines: what the shop keeps with the cheese stands there, the rest under "Also buy". What is in the basket moves to the end, so the top is always what is left to find.
  import type { Snippet } from "svelte";
  import Icon from "./Icon.svelte";
  import { SECS } from "../core/listdiff";
  import { putOwn } from "../core/aisle";
  let { secs: needed, own, got, head, home, known, ontick, onadd, ondrop }: { secs: Buy[][]; own: Buy[]; got: Set<string>; head: Snippet; home?: Snippet; known?: (n: string) => number; ontick: (k: string) => void; onadd: (text: string) => void; ondrop: (n: string) => void } = $props();
  const put = $derived(putOwn(needed, own, known)), secs = $derived(put.secs), rest = $derived(put.rest.filter((x) => !got.has(x.k)));
  const all = $derived([...needed.flat(), ...own]), bought = $derived(all.filter((x) => got.has(x.k))), left = $derived(all.length - bought.length);
  let more = $state("");
  function add(e: SubmitEvent) { e.preventDefault(); if (more.trim()) { onadd(more); more = ""; } }
</script>
{#snippet row(it: Buy)}<li class:got={got.has(it.k)}><button aria-pressed={got.has(it.k)} onclick={() => ontick(it.k)}><i class="tk" aria-hidden="true"></i><i class="nm"><span>{it.n}</span>{#if it.f && !got.has(it.k)}<small>{it.f}</small>{/if}</i>{#if it.a}<b class="num">{it.a}</b>{/if}</button>{#if it.k.startsWith("o:")}<button class="rm" aria-label="{tx('Remove from the list')}: {it.n}" onclick={() => ondrop(it.n)}><Icon name="close" size={18} /></button>{/if}</li>{/snippet}
<section class="ticket paper shop"><div class="th"><div><h2>{tx("Shopping list")}</h2><p class="note" role="status">{left ? left + " " + tx("of") + " " + all.length + " " + tx("left to buy") : tx("Everything is in the basket")}</p></div>{@render head()}{#if bought.length}<div class="pg" aria-hidden="true"><i style:--p={bought.length / all.length}></i></div>{/if}</div>
  <form class="add" onsubmit={add}><input bind:value={more} maxlength="200" enterkeyhint="done" autocapitalize="sentences" aria-label={tx("Add to the list")} placeholder={tx("Add milk, coffee…")} /><button type="submit" disabled={!more.trim()}>{tx("Add")}</button></form>
  <div class="bl" class:two={left > 0}><div>
  {#each secs as x, i (i)}{@const y = x.filter((it) => !got.has(it.k))}{#if y.length}<h3>{tx(SECS[i] || "Other")}</h3><ul>{#each y as it (it.k)}{@render row(it)}{/each}</ul>{/if}{/each}
  </div><div>
  {#if rest.length}<h3>{tx("Also buy")}</h3><ul>{#each rest as it (it.k)}{@render row(it)}{/each}</ul>{/if}
  {@render home?.()}
  {#if bought.length}<h3 class="bk">{tx("In the basket")} <small>{bought.length}</small></h3><ul>{#each bought as it (it.k)}{@render row(it)}{/each}</ul>{/if}
  </div></div>
</section>
<style>
  .shop { padding: 18px 20px 20px; max-width: 720px; } .th { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px; } h2 { font: 800 27px/1.05 var(--f-mark); }
  .shop :global(h3) { font-size: 16px; margin: 20px 0 0; } .shop h3.bk { margin-top: 30px; } .bk small { font-weight: 500; color: var(--muted); } ul { list-style: none; margin: 6px 0 0; padding: 0; } .shop :global(p.note) { margin-top: 4px; }
  .pg { order: 1; flex: 1 0 100%; height: 4px; border-radius: 2px; background: var(--sunk); overflow: hidden; } .pg i { display: block; height: 100%; background: var(--ok); transform: scaleX(var(--p)); transform-origin: left; transition: transform .3s var(--ease); }
  .add { display: flex; gap: 8px; margin-top: 14px; } .add input { flex: 1; min-width: 0; min-height: 48px; padding: 0 14px; border: 0; border-radius: var(--r-s); background: var(--sunk); color: inherit; font-size: 16px; } .add button { min-height: 48px; padding: 0 18px; border: 0; border-radius: var(--r-c); background: none; box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--ink) 38%, transparent); color: inherit; font-size: 15px; font-weight: 600; } .add button:disabled { opacity: .5; }
  li { display: flex; align-items: center; box-shadow: inset 0 -1px 0 var(--hair); } li button { width: 100%; display: flex; align-items: center; gap: 12px; min-height: 48px; padding: 10px 0; border: 0; background: none; text-align: left; font-size: 16px; color: inherit; } li button.rm { flex: none; width: 44px; justify-content: flex-end; padding-right: 2px; color: var(--muted); } .nm { flex: 1; font-style: normal; min-width: 0; display: grid; } .nm span { overflow-wrap: anywhere; } .nm small { font-size: 13.5px; line-height: 1.35; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } li b { font: 600 15px var(--f-body); letter-spacing: 0; text-align: right; white-space: nowrap; }
  .tk { position: relative; flex: none; width: 24px; height: 24px; border-radius: 4px; box-shadow: inset 0 0 0 1.5px var(--muted); } .got .tk { background: var(--ok); box-shadow: none; } .got .tk::after { content: ""; position: absolute; left: 8px; top: 3px; width: 7px; height: 13px; border: solid var(--paper); border-width: 0 2.5px 2.5px 0; transform: rotate(42deg); } .got button { color: var(--muted); } .got .nm span { text-decoration: line-through; }
  @media (min-width: 981px) { .shop:has(.two) { max-width: none; } .bl.two { display: grid; grid-template-columns: minmax(0, 7fr) minmax(0, 5fr); gap: 0 40px; align-items: start; } }
</style>
