<script lang="ts">
  import { t as tx, lang } from "../core/i18n.svelte";
  // Replacements: what to use when a product is missing. The answers leave out what the table does not eat (Settings of My week).
  import { findSubs } from "../core/subs";
  import { withUS } from "../core/region";
  import { eatsAll } from "../core/eat";
  import { eat } from "../core/weekState.svelte";
  let { s }: { s: any } = $props();
  s.q ??= "";
  const G = $derived(findSubs(s.q, eat.v, lang.v));
</script>
<label class="f"><span>{tx("What is missing?")}</span><input type="search" bind:value={s.q} placeholder={tx("Buttermilk, egg, wine")} autocomplete="off" enterkeyhint="search" /></label>
{#if !eatsAll(eat.v)}<p class="note">{tx("Without what you do not eat.")}</p>{/if}
{#each G as { g, rows }, i (g)}<details open={!!s.q.trim() || !i}><summary><h2>{tx(g)}</h2><small>{rows.length}</small></summary><dl>{#each rows as r (r.name)}<div><dt>{r.name}</dt>{#each r.o as o (o)}<dd>{withUS(o)}</dd>{/each}</div>{/each}</dl></details>
{:else}<p class="none">{tx("We have no replacement for this one yet. Try one word, for example “cream”.")}</p>{/each}
<p class="note">{tx("Measures: 1 tsp = 5 ml, 1 tbsp = 15 ml. A replacement can bring another allergen: check the label.")}</p>
<style>
  .f { display: grid; grid-template-columns: minmax(0, 1fr); gap: 5px; } .f span { font-size: 13px; color: var(--muted); } input { width: 100%; min-width: 0; height: 48px; border: 0; border-radius: var(--r-c); background: var(--sunk); padding: 0 14px; font-size: 16px; color: var(--ink); }
  details { margin-top: 14px; } summary { display: flex; align-items: center; justify-content: space-between; min-height: 48px; cursor: pointer; list-style: none; box-shadow: inset 0 -1.5px 0 var(--ink); } summary::-webkit-details-marker { display: none; } summary small { font-size: 14px; color: var(--muted); } summary small::after { content: "+"; display: inline-block; width: 16px; margin-left: 10px; text-align: center; font-size: 20px; line-height: 1; color: var(--ink); } details[open] summary small::after { content: "−"; } h2 { margin: 0; font-size: 20px; } dl { margin: 0; } dl div { padding: 13px 0; box-shadow: inset 0 -1px 0 var(--line); display: grid; gap: 5px; } dt { font: 600 16.5px/1.25 var(--f-display); } dd { margin: 0; font-size: 15.5px; line-height: 1.45; color: var(--ink-2); max-width: 62ch; }
  @media (min-width: 760px) { dl div { grid-template-columns: minmax(0, 1fr) minmax(0, 2.4fr); column-gap: 24px; } dd { grid-column: 2; } } .note { margin-top: 12px; } .none { margin-top: 18px; font-size: 16px; }
</style>
