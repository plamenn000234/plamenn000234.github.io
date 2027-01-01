<script lang="ts">
  import { t as tx, tp, rt, rs } from "../core/i18n.svelte";
  import Dish from "./Dish.svelte";
  import Icon from "./Icon.svelte";
  import { D, type Recipe, dishPic } from "../core/catalog";
  import { ALG } from "../core/constants";
  import { favs } from "../core/kitchen.svelte";
  import { por } from "../core/util";
  // dense: long lists (a collection, search results) have a small drawing of the dish type, no taller than the three lines beside it
  // place: the subsection, when the list is one collection ("" = nothing). Without it a card without a second line names its collection
  // p: the portions named in the search ("beef for 100 guests"): the card opens at that number
  let { r, hint = "", dense = false, place, p = 0 }: { r: Recipe; hint?: string; dense?: boolean; place?: string; p?: number } = $props();
</script>
<a class="row" class:dense href="#r-{r.id}{p ? `?p=${p}` : ``}">
  <Dish kind={dishPic(r)} size={dense ? 44 : 56} />
  <span class="tx">
    {#if hint}<small class="hint">{hint}</small>{/if}
    <b>{rt(r)}</b>
    {#if r.s || place !== ""}<small class="s">{r.s ? rs(r) : tx(place ?? D.folders[r.f][0])}</small>{/if}
    <small class="meta"><span>{p ? tp(por(p)) : tp(por(r.N))}</span>{#if r.kcal}<span>{r.kcal} kcal</span>{/if}{#if r.diet === 2}<span class="veg">{tx("Vegan")}</span>{:else if r.diet === 1}<span class="veg">{tx("Vegetarian")}</span>{/if}{#if r.algs.length}<span title={r.algs.map((a) => tx(ALG[a])).join(", ")}>{r.algs.length} {tx(r.algs.length > 1 ? "allergens" : "allergen")}</span>{/if}{#if place && r.s}<span>{tx(place)}</span>{/if}</small>
  </span>
  {#if favs.v.includes(r.id)}<span class="fav"><Icon name="star" size={16} /></span>{/if}<span class="chev"><Icon name="fwd" size={16} /></span>
</a>
<style>
  .hint { font-size: 12px; font-weight: 700; color: var(--accent); }
/* a line on a ruled sheet: no box of its own, the press tints the line edge to edge */
.row { display: flex; align-items: center; gap: 14px; padding: 12px 2px; background: transparent; color: var(--ink); transition: background .15s, box-shadow .15s; }
  @media (hover: hover) { .row:hover b { color: var(--accent); } }
  .row:active { background: var(--sunk); box-shadow: -10px 0 0 var(--sunk), 10px 0 0 var(--sunk); }
  .tx { flex: 1; min-width: 0; display: grid; gap: 2px; }
  b { font: 600 16px/1.3 var(--f-display); letter-spacing: .01em; }
  .s { font-size: 13px; color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  /* one line: what has no room drops out whole, never cut in the middle of a word */
  .meta { display: flex; flex-wrap: wrap; gap: 0 12px; height: 18px; line-height: 18px; white-space: nowrap; overflow: hidden; }
  :global(html.bigtext) .meta { height: auto; white-space: normal; }
  .meta { font-size: 12.5px; color: var(--muted); margin-top: 3px; }
  .veg { color: var(--ok); }
  .fav { color: var(--accent); }
  .fav :global(path) { fill: currentColor; }
  .chev { color: var(--line); }
  .row.dense { padding: 10px 2px; gap: 10px; } .row.dense b { font-size: 15.5px; } .row.dense .meta { margin-top: 1px; }
</style>
