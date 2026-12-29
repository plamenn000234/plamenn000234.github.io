<script lang="ts">
  import { t as tx, lang } from "../core/i18n.svelte";
  // A sheet with home dishes to choose from: another dinner, a side, a breakfast. Six at first, the rest on a tap.
  import type { Snippet } from "svelte";
  import Sheet from "./Sheet.svelte";
  import Icon from "./Icon.svelte";
  import { ROOT } from "../core/catalog";
  import { minText } from "../core/cardinfo";
  import { homeTime, loc, type HomeDish } from "../core/home";
  interface Row { id: string; h: HomeDish; good?: string; on?: boolean }
  let { title, note = "", groups, multi = false, empty = "", onpick, onclose, foot }: { title: string; note?: string; groups: { t?: string; rows: Row[] }[]; multi?: boolean; empty?: string; onpick: (id: string) => void; onclose: () => void; foot?: Snippet } = $props();
  const all = $derived(groups.reduce((a, g) => a + g.rows.length, 0));
  let n = $state(8);
</script>
<Sheet {title} {note} {onclose} {foot}>
  {#each groups as g, k (g.t || k)}{#if g.rows.length}{#if g.t}<h3>{g.t}</h3>{/if}
    <ul>{#each groups.length > 1 ? g.rows : g.rows.slice(0, n) as { id, h, good, on } (id)}<li><button aria-pressed={multi || on !== undefined ? !!on : undefined} onclick={() => onpick(id)}>
      <img src="{ROOT}img/dish/{h.art}.webp" alt="" width="72" height="72" loading="lazy" decoding="async" />
      <span><b>{loc(h.n, lang.v)}</b><small>{minText(homeTime(h).total)}, {h.nu[3]} kcal, {h.nu[0]} g {tx("protein")}</small>{#if good}<small class="sm">{good}</small>{/if}</span>
      {#if on}<i class="ok"><Icon name="check" size={18} /></i>{:else if multi}<i><Icon name="plus" size={18} /></i>{/if}</button></li>{/each}</ul>{/if}{/each}
  {#if !all}<p class="note">{empty}</p>{/if}
  {#if groups.length === 1 && all > n}<button class="mo" onclick={() => (n = all)}>{tx("Show all")} ({all})</button>{/if}
</Sheet>
<style>
  h3 { margin: 18px 0 2px; font-size: 16px; } ul { list-style: none; margin: 0; padding: 0; } li { box-shadow: inset 0 -1px 0 var(--line); }
  li button { width: 100%; display: flex; align-items: center; gap: 14px; padding: 10px 0; border: 0; background: none; color: var(--ink); text-align: left; } li button:active b { color: var(--accent); }
  img { flex: none; object-fit: contain; filter: var(--dish-f); } span { flex: 1; min-width: 0; display: grid; gap: 2px; } b { font: 600 17px/1.2 var(--f-display); } small { font-size: 13.5px; line-height: 1.4; color: var(--muted); } .sm { color: var(--ok); }
  i { flex: none; width: 40px; height: 40px; display: grid; place-items: center; border-radius: var(--r-c); background: var(--sunk); color: var(--ink); } .ok { background: var(--ok); color: var(--surface); }
  .mo { width: 100%; min-height: 48px; margin-top: 10px; border: 0; border-radius: var(--r-c); background: var(--sunk); color: var(--ink); font-size: 15px; font-weight: 600; } .note { padding: 18px 0; }
  @media (hover: hover) { li button:hover b { text-decoration: underline; text-underline-offset: 3px; } }
</style>
