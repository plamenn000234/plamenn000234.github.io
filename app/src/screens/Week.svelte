<script lang="ts">
  import { t as tx, dloc, lang } from "../core/i18n.svelte";
  // My week: cook once, eat for days. The plan from the shopping to the last evening, the dishes to change, one shopping list.
  import Button from "../ui/Button.svelte";
  import Icon from "../ui/Icon.svelte";
  import Seg from "../ui/Seg.svelte";
  import { favs, toggleFav } from "../core/kitchen.svelte";
  import Stepper from "../ui/Stepper.svelte";
  import SetCard from "../ui/SetCard.svelte";
  import WeekPlan from "../ui/WeekPlan.svelte";
  import WeekDishes from "../ui/WeekDishes.svelte";
  import WeekShop from "../ui/WeekShop.svelte";
  import { router } from "../core/router.svelte";
  import { wk, edit, loadWeek, newWeek, cookAgain, eat, home, nextStart, south, thisWeek } from "../core/weekState.svelte";
  import { fitSets } from "../core/eat";
  import { lifeWeek } from "../core/life";
  import { plusDays, yearWeeks } from "../core/year";
  import { loc } from "../core/home";
  import { dayOf, isOver, plainName, type WeekDish } from "../core/week";
  const w = $derived(wk.v);
  home.load().catch(() => {}); lifeWeek("open");
  // #week?v=1 opens the dishes, v=2 the shopping list; the tabs change it from there
  let view = $derived(Math.min(2, Number(router.route.q.get("v")) || 0));
  let L = $state.raw<WeekDish[] | null>(null);
  $effect(() => { void JSON.stringify(wk.v.items); void lang.v; let live = true; loadWeek().then((x) => { if (live) L = x; }); return () => { live = false; }; });
  const has = $derived(w.items.length > 0), over = $derived(has && isOver(w));
  // the week is over: the set of the coming week is the next step
  const next = $derived(over && home.d ? yearWeeks(home.d, plusDays(nextStart(), 1), south.v, eat.v)[0] : undefined);
  const show = (i: number) => { view = i; scrollTo({ top: 0, behavior: "instant" }); };
  let set = $state(false), arm = $state(false);
  function fresh() { if (!arm) { arm = true; setTimeout(() => (arm = false), 3000); return; } arm = false; newWeek(); view = 0; }
</script>
<div class="page">
  <div class="mast"><h1>{tx("My week")}</h1>
    {#if set || !has}<div class="set"><div class="tf"><span>{tx("People")}</span><Stepper min={1} max={12} label="People" bind:value={() => w.people, (v) => edit(() => { w.people = v; })} /></div>
      <label class="tf"><span>{tx("Cooking day")}</span><input type="date" value={w.start} onchange={(e) => { const v = (e.target as HTMLInputElement).value; if (v) { w.start = v; w.done = w.done.filter((k) => /^[hbo]:/.test(k)); wk.save(); } }} /></label></div>
    {:else}<button class="sum" onclick={() => (set = true)}><span>{w.people} {tx(w.people === 1 ? "person" : "people")}, {tx("cooking on")} {dayOf(w.start, 0).toLocaleDateString(dloc(), { weekday: "long", day: "numeric", month: "long" })}</span><b>{tx("Change")}</b></button>{/if}
  </div>
  {#if has}<div class="segw"><Seg options={["Plan", "Dishes", "Shopping"]} value={view} onchange={show} /></div>{/if}
  {#if over && view === 0}<section class="ticket ov"><h2>{tx("This week is over")}</h2>{#if next}<p>{tx(thisWeek(nextStart()) ? "This week" : "Next week")}: <b>{loc(next.s.n, lang.v)}</b>. {next.f.r.map((id) => loc(home.d!.r[id].n, lang.v)).join(", ")}.</p>{:else}<p>{tx("Choose three dishes for the next one. The shopping list starts again.")}</p>{/if}<div class="ovb">{#if next}<Button kind="pri" href="#set-{next.s.id}">{tx("Open the set")}</Button><Button href="#sets">{tx("Another set")}</Button>{:else}<Button kind="pri" href="#sets">{tx("Choose a set")}</Button>{/if}<Button onclick={() => { cookAgain({ ...w }); view = 0; }}>{tx("Cook this week again")}</Button></div>
    {#if L?.length}<div class="lk"><p class="note">{tx("Star what you would cook again. It comes first when you swap a dish.")}</p>{#each L as { r } (r.id)}<button aria-pressed={favs.v.includes(r.id)} onclick={() => toggleFav(r.id)}><span>{plainName(r)[0]}</span><Icon name="star" size={22} /></button>{/each}</div>{/if}</section>{/if}

  {#if !has || view === 1}
    {#if !has && home.d}{@const d = home.d}{@const S = fitSets(d, eat.v).slice(0, 4)}{#if S.length}<section class="first"><div class="sec-h"><h2>{tx("Start with a ready set")}</h2><a href="#sets">{tx("All sets")}</a></div><div class="gr">{#each S as { s } (s.id)}<SetCard {s} {d} />{/each}</div></section>{/if}{/if}
    {#if has || home.ready}<WeekDishes onfirst={() => (view = 1)} />{/if}
    {#if has}<div class="acts nw"><Button href="#sets">{tx("Ready sets")}</Button><Button onclick={fresh}>{tx(arm ? "Tap again to clear" : "New week")}</Button></div>{/if}
  {:else if view === 0}{#if L}<WeekPlan {L} onshop={() => show(2)} />{:else}<div class="skel"></div>{/if}
  {:else}<WeekShop />{/if}
</div>
<style>
  .set { display: grid; grid-template-columns: auto minmax(0, 190px); gap: 16px; align-items: end; justify-content: start; margin-top: 8px; --sunk: var(--fr-2); --raised: var(--fr); --sh-1: 0 0 0 0; color-scheme: dark; }
  @media (max-width: 345px) { .set { grid-template-columns: minmax(0, 190px); gap: 10px; } }
  .sum { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 12px; min-height: 44px; padding: 8px 0; border: 0; background: none; color: var(--fr-ink); font-size: 15.5px; text-align: left; } .sum b { font-weight: 600; text-decoration: underline; text-underline-offset: 3px; }
  .first { margin-bottom: 14px; } .gr { display: grid; gap: 12px; grid-template-columns: repeat(auto-fill, minmax(min(100%, 310px), 1fr)); } @media (min-width: 994px) { .gr > :global(:nth-child(4)) { display: none; } }
  .nw { margin-top: 24px; } .segw { margin: 0 0 12px; } .ov { display: grid; gap: 10px; justify-items: start; padding: 18px 20px 20px; margin-bottom: 20px; max-width: 720px; } .ov h2 { font: 800 26px/1 var(--f-mark); }
  .ovb { display: flex; flex-wrap: wrap; gap: 10px; } .lk { justify-self: stretch; margin-top: 8px; } .lk button { width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 50px; padding: 8px 0; border: 0; background: none; box-shadow: inset 0 1px 0 var(--hair); color: var(--ink); font-size: 16px; font-weight: 600; text-align: left; } .lk button :global(svg) { flex: none; color: var(--muted); } .lk [aria-pressed="true"] :global(svg) { color: var(--ink); fill: currentColor; }
  .skel { height: 240px; border-radius: var(--r); background: var(--sunk); }
</style>
