<script lang="ts">
  import { t as tx } from "../core/i18n.svelte";
  // Ready sets: three dishes cooked in one go for a week of dinners.
  import Icon from "../ui/Icon.svelte";
  import SetCard from "../ui/SetCard.svelte";
  import { home } from "../core/weekState.svelte";
  import { R } from "../core/catalog";
  home.load().catch(() => {});
</script>
<div class="page">
  <div class="mast"><a class="bk" href="#week"><Icon name="back" size={16} />{tx("My week")}</a><h1>{tx("Ready sets")}</h1>
    <p class="note">{tx("Three dishes, one shopping list, one cooking session. Dinner is ready for five evenings and one lunch.")}</p></div>
  {#if home.d}{@const d = home.d}<div class="gr">{#each d.sets as s (s.id)}<SetCard {s} {d} />{/each}</div>{/if}
  <a class="lib" href="#recipes"><span><b>{tx("Build your own week")}</b><small>{tx("Any of the")} {R.length.toLocaleString("en")} {tx("recipes can go into a week")}</small></span><Icon name="fwd" size={16} /></a>
</div>
<style>
  .gr { display: grid; gap: 12px; grid-template-columns: repeat(auto-fill, minmax(min(100%, 310px), 1fr)); }
  .lib { display: flex; align-items: center; gap: 12px; margin-top: 20px; padding: 16px 0; color: var(--ink); box-shadow: inset 0 1.5px 0 var(--ink), inset 0 -1px 0 var(--line); } .lib span { flex: 1; display: grid; } .lib b { font: 600 17px var(--f-display); } .lib small { font-size: 13.5px; color: var(--muted); }
</style>
