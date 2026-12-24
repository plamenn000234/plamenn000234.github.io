<script lang="ts">
  import { t as tx } from "../core/i18n.svelte";
  // Ready sets: three dishes cooked in one go for a week of dinners.
  import Icon from "../ui/Icon.svelte";
  import SetCard from "../ui/SetCard.svelte";
  import { home } from "../core/weekState.svelte";
  import { R } from "../core/catalog";
  import { session, type HomeData, type HomeSet } from "../core/home";
  import { router } from "../core/router.svelte";
  home.load().catch(() => {});
  // what decides the choice at home: no meat, how long the Sunday takes, whether there is an oven
  const dishes = (d: HomeData, s: HomeSet) => s.r.map((id) => d.r[id]);
  const SHOW: [string, (d: HomeData, s: HomeSet) => boolean][] = [["All", () => true], ["Up to 2 hours", (d, s) => session(dishes(d, s)).total <= 120], ["Meat-free", (d, s) => dishes(d, s).every((x) => x.dt > 0)],
    ["No oven", (d, s) => dishes(d, s).every((x) => !x.s.some((y) => y[2]) && !/oven|grill/.test(x.e[0]))]];
  const kept = router.keep;
  let on = $state<number>(kept.on ?? 0);
  $effect(() => { kept.on = on; });
  const lists = $derived.by(() => { const d = home.d; return d ? SHOW.map(([, f]) => d.sets.filter((s) => f(d, s))) : []; });
</script>
<div class="page">
  <div class="mast"><a class="bk" href="#week"><Icon name="back" size={16} />{tx("My week")}</a><h1>{tx("Ready sets")}</h1>
    <p class="note">{tx("Three dishes, one shopping list, one cooking session. Dinner is ready for five evenings and one lunch.")}</p></div>
  {#if home.d}{@const d = home.d}<div class="chips" role="group" aria-label={tx("Show")}>{#each SHOW as [name], i (name)}<button aria-pressed={on === i} onclick={() => (on = i)}>{tx(name)} <small>{lists[i].length}</small></button>{/each}</div>
    <div class="gr">{#each lists[on] as s (s.id)}<SetCard {s} {d} />{/each}</div>{/if}
  <a class="lib" href="#recipes"><span><b>{tx("Build your own week")}</b><small>{tx("Any of the")} {R.length.toLocaleString("en")} {tx("recipes can go into a week")}</small></span><Icon name="fwd" size={16} /></a>
</div>
<style>
  .chips { display: flex; flex-wrap: wrap; gap: 8px; margin: 0 0 14px; }
  .chips button { min-height: 44px; padding: 0 14px; border: 0; border-radius: var(--r-c); background: var(--surface); box-shadow: inset 0 0 0 1px var(--line); color: var(--ink); font-size: 14.5px; font-weight: 500; }
  .chips small { margin-left: 2px; font-size: 13px; color: var(--muted); }
  .chips button[aria-pressed="true"] { background: var(--ink); color: var(--bg); box-shadow: none; } .chips button[aria-pressed="true"] small { color: inherit; opacity: .8; }
  .gr { display: grid; gap: 12px; grid-template-columns: repeat(auto-fill, minmax(min(100%, 310px), 1fr)); }
  .lib { display: flex; align-items: center; gap: 12px; margin-top: 20px; padding: 16px 0; color: var(--ink); box-shadow: inset 0 1.5px 0 var(--ink), inset 0 -1px 0 var(--line); } .lib span { flex: 1; display: grid; } .lib b { font: 600 17px var(--f-display); } .lib small { font-size: 13.5px; color: var(--muted); }
</style>
