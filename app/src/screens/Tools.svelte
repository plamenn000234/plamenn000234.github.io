<script lang="ts">
  import { t as tx } from "../core/i18n.svelte";
  import ToolTile from "../ui/ToolTile.svelte";
  import Icon from "../ui/Icon.svelte";
  import { TOOLS, TOOL_GROUPS, toolName } from "../tools/registry.svelte";
  import { toolFavs } from "../core/kitchen.svelte";
  import { fold } from "../core/util";
  import { who } from "../core/who.svelte";
  // a home cook asks about cups, the oven, a steak and a frozen bird: these come first, the rest stays below
  const HOME = ["subs", "convert", "oven", "doneness", "thaw", "pans", "ratios"];
  const first = $derived(who.home ? HOME.map((id) => TOOLS.find((t) => t.id === id)!) : []);
  let q = $state("");
  const toks = $derived(fold(q).split(/\s+/).filter(Boolean));
  const hit = $derived(TOOLS.filter((t) => toks.every((k) => fold(toolName(t) + " " + t.name + " " + t.desc + " " + t.kw + " " + t.group).includes(k))));
  const pinned = $derived(toolFavs.v.map((id) => TOOLS.find((t) => t.id === id)).filter(Boolean));
</script>
<div class="page">
  <div class="mast"><h1>{tx("Tools")}</h1><p class="note">{who.home ? tx("Calculators for the kitchen, they work offline.") : tx("Calculators that work offline. Open one from a recipe and it starts with that batch.")}</p>
    <label class="sq"><Icon name="search" size={18} /><input type="search" bind:value={q} placeholder={who.home ? tx("Cups, oven, steak, turkey…") : tx("Salt, yield, sous-vide, price…")} autocomplete="off" aria-label={tx("Search tools")} /></label>
  </div>
  {#if toks.length}
    <div class="grid sec">{#each hit as t (t.id)}<ToolTile {t} />{:else}<p class="note">{tx("No tool matches “")}{q}”.</p>{/each}</div>
  {:else}
    {#if pinned.length}<section class="sec"><div class="sec-h"><h2>{tx("Pinned")}</h2></div><div class="grid">{#each pinned as t (t!.id)}<ToolTile t={t!} />{/each}</div></section>{/if}
    {#if first.length}<section class="sec"><div class="sec-h"><h2>{tx("For a home kitchen")}</h2></div><div class="grid">{#each first as t (t.id)}<ToolTile {t} />{/each}</div></section>{/if}
    {#each TOOL_GROUPS as g}{@const list = TOOLS.filter((t) => t.group === g && !t.hide?.() && !first.includes(t))}{#if list.length}
      <section class="sec"><div class="sec-h"><h2>{tx(g)}</h2><small class="muted">{list.length}</small></div><div class="grid">{#each list as t (t.id)}<ToolTile {t} />{/each}</div></section>
    {/if}{/each}
  {/if}
</div>
<style>
  @media (max-width: 600px) { .page :global(.grid) { grid-template-columns: minmax(0, 1fr); gap: 8px; } }
  .sq { display: flex; align-items: center; gap: 10px; height: 48px; padding: 0 16px; border-radius: var(--r-c); background: var(--surface); box-shadow: var(--sh-1); color: var(--muted); }
  .sq:focus-within { box-shadow: var(--sh-2), inset 0 0 0 2px var(--ink); color: var(--ink); }
  .sq input { flex: 1; min-width: 0; border: 0; background: transparent; font-size: 16px; outline: none; color: var(--ink); }
</style>
