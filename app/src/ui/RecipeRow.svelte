<script lang="ts">
  import { t as tx, tp } from "../core/i18n.svelte";
  import Dish from "./Dish.svelte";
  import Icon from "./Icon.svelte";
  import { D, type Recipe } from "../core/catalog";
  import { ALG } from "../core/constants";
  import { favs } from "../core/kitchen.svelte";
  import { por } from "../core/util";
  // dense: long lists (a collection, search results) drop the dish mark, so 7–8 cards fit on a phone screen
  let { r, hint = "", dense = false }: { r: Recipe; hint?: string; dense?: boolean } = $props();
</script>
<a class="row" class:dense href="#r-{r.id}">
  {#if !dense}<Dish kind={r.ty[1]} size={56} />{/if}
  <span class="tx">
    {#if hint}<small class="hint">{hint}</small>{/if}
    <b>{r.t}</b>
    {#if r.s}<small class="s">{r.s}</small>{/if}
    <small class="meta"><span>{tx(D.folders[r.f][0])}</span><span>{tp(por(r.N))}</span>{#if r.kcal}<span>{r.kcal} kcal</span>{/if}{#if r.diet === 2}<span class="veg">{tx("Vegan")}</span>{:else if r.diet === 1}<span class="veg">{tx("Vegetarian")}</span>{/if}{#if r.algs.length}<span title={r.algs.map((a) => ALG[a]).join(", ")}>{r.algs.length} allergen{r.algs.length > 1 ? "s" : ""}</span>{/if}</small>
  </span>
  {#if favs.v.includes(r.id)}<span class="fav"><Icon name="star" size={16} /></span>{/if}<span class="chev"><Icon name="fwd" size={16} /></span>
</a>
<style>
  .hint { font-size: 12px; font-weight: 700; letter-spacing: .04em; text-transform: uppercase; color: var(--accent); }
/* a line on a ruled sheet: no box of its own, the press tints the line edge to edge */
.row { display: flex; align-items: center; gap: 14px; padding: 12px 2px; background: transparent; color: var(--ink); transition: background .15s, box-shadow .15s; }
  @media (hover: hover) { .row:hover b { color: var(--accent); } }
  .row:active { background: var(--sunk); box-shadow: -10px 0 0 var(--sunk), 10px 0 0 var(--sunk); }
  .tx { flex: 1; min-width: 0; display: grid; gap: 2px; }
  b { font: 600 16px/1.3 var(--f-display); letter-spacing: .01em; }
  .s { font-size: 13px; color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .meta { display: flex; flex-wrap: wrap; gap: 4px 12px; font-size: 12px; color: var(--muted); margin-top: 3px; }
  .veg { color: var(--ok); }
  .fav { color: var(--accent); }
  .fav :global(path) { fill: currentColor; }
  .chev { color: var(--line); }
  .row.dense { padding: 10px 2px; gap: 10px; } .row.dense b { font-size: 15.5px; } .row.dense .meta { margin-top: 1px; }
</style>
