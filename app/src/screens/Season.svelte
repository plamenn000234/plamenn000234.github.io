<script lang="ts">
  // One holiday pack: the hero, then its recipes by course, then links to the related collections.
  import SeasonCard from "../ui/SeasonCard.svelte";
  import RecipeRow from "../ui/RecipeRow.svelte";
  import Empty from "../ui/Empty.svelte";
  import Icon from "../ui/Icon.svelte";
  import { byId } from "../core/catalog";
  import { seasonById } from "../core/seasons";
  let { id }: { id: string } = $props();
  const s = $derived(seasonById(id));
</script>
<div class="page">
  <div class="head"><a class="back" href="#recipes"><Icon name="back" size={16} />Recipes</a><h1>{s ? s.name : "Holiday pack"}</h1></div>
  {#if !s}<Empty art="search" title="This pack is not here">It may have ended. Holiday packs come back every season.</Empty>
  {:else}
    <SeasonCard {s} link={false} />
    {#each s.secs as [t, ids]}
      {@const rs = ids.map((x) => byId.get(x)).filter(Boolean)}
      {#if rs.length}<section class="sec"><div class="sec-h"><h2>{t}</h2><span class="note">{rs.length}</span></div>
        <div class="list group">{#each rs as r (r!.id)}<RecipeRow r={r!} />{/each}</div></section>{/if}
    {/each}
    {#if s.links?.length}<section class="sec"><div class="sec-h"><h2>More for the season</h2></div>
      <div class="list group">{#each s.links as [t, x, h]}<a class="lk" href={h}><span><b>{t}</b><small>{x}</small></span><Icon name="fwd" size={16} /></a>{/each}</div></section>{/if}
  {/if}
</div>
<style>
  .head { margin: 0 0 18px; }
  .sec-h .note { font-variant-numeric: tabular-nums; }
  .lk { display: flex; align-items: center; gap: 12px; padding: 14px 16px; color: var(--ink); }
  .lk span { flex: 1; display: grid; } .lk b { font: 600 15px var(--f-display); } .lk small { font-size: 13px; color: var(--muted); }
</style>
