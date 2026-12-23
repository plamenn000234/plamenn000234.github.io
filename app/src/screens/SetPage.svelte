<script lang="ts">
  import { t as tx, lang, dloc } from "../core/i18n.svelte";
  // One ready set: which evening gets which dish, for how many people, what to buy, and the start of the week.
  import Icon from "../ui/Icon.svelte";
  import Button from "../ui/Button.svelte";
  import Stepper from "../ui/Stepper.svelte";
  import Empty from "../ui/Empty.svelte";
  import DayDot from "../ui/DayDot.svelte";
  import { ROOT, D } from "../core/catalog";
  import { minText } from "../core/cardinfo";
  import { home, useSet, wk } from "../core/weekState.svelte";
  import { SET_DAYS, buyText, loc, session, shopping } from "../core/home";
  import { dayOf, nextSunday } from "../core/week";
  import { router } from "../core/router.svelte";
  import { toast } from "../core/ui.svelte";
  let { id }: { id: string } = $props();
  home.load().catch(() => {});
  const s = $derived(home.d?.sets.find((x) => x.id === id));
  const dishes = $derived(s && home.d ? s.r.map((x) => home.d!.r[x]) : []);
  const S = $derived(session(dishes));
  let people = $state(wk.v.people || 2);
  const start = nextSunday();
  const plan = $derived(dishes.length ? SET_DAYS.flatMap((dd, i) => dd.map((d) => ({ d, x: dishes[i], lunch: i === 2 && d === 2 }))).sort((a, b) => a.d - b.d || (a.lunch ? -1 : 1)) : []);
  const shop = $derived(shopping(dishes.map((dish, i) => ({ dish, p: SET_DAYS[i].length * people }))));
  const n = $derived(shop.secs.reduce((a, x) => a + x.length, 0));
  // a week with dishes in it is not thrown away on one tap
  let arm = $state(false);
  function use() {
    if (!s) return;
    if (wk.v.items.length && wk.v.set !== s.id && !arm) { arm = true; setTimeout(() => (arm = false), 4000); return; }
    useSet(s, people); toast.show(tx("Your week is set")); router.go("#week");
  }
</script>
<div class="page">
  {#if home.d && !s}<Empty title={tx("This set is not here")}><a href="#sets">{tx("Ready sets")}</a></Empty>
  {:else if s}
  <div class="mast"><a class="bk" href="#sets"><Icon name="back" size={16} />{tx("Ready sets")}</a><h1>{loc(s.n, lang.v)}</h1><p class="note">{loc(s.x, lang.v)}</p></div>
  <section class="ticket hang tk">
    <p class="lead"><b>{minText(S.total)}</b> {tx("of cooking on")} {dayOf(start, 0).toLocaleDateString(dloc(), { weekday: "long" })}<small>{tx("hands-on")} {minText(S.hands)}</small></p>
    <ul class="days">{#each plan as { d, x, lunch } (d + (lunch ? "l" : ""))}<li><DayDot date={dayOf(start, d)} /><span><b>{loc(x.n, lang.v)}</b>{#if lunch}<small>{tx("lunch")}</small>{/if}</span></li>{/each}</ul>
    <div class="go"><label class="pp"><span>{tx("People")}</span><Stepper min={1} max={12} label="People" bind:value={people} /></label>
      <Button kind="pri" onclick={use}>{tx(arm ? "Replace the week you have" : "Use this week")}</Button></div>
  </section>

  <section class="sec"><div class="sec-h"><h2>{tx("The dishes")}</h2></div>
    <div class="dl">{#each dishes as x, i (x.k)}<a href="#h-{x.k}?p={SET_DAYS[i].length * people}"><img src="{ROOT}img/dish/{x.art}.webp" alt="" width="112" height="112" /><span><b>{loc(x.n, lang.v)}</b><small>{x.nu[3]} kcal, {x.nu[0]} g {tx("protein")}</small><small>{tx(x.fz ? "Freezes well" : "Two days in the fridge")}</small></span><Icon name="fwd" size={16} /></a>{/each}</div>
    <a class="ses" href="#session-{s.id}"><Icon name="timer" size={20} /><span><b>{tx("See the cooking plan")}</b><small>{tx("Who goes on the stove first, minute by minute")}</small></span><Icon name="fwd" size={16} /></a>
  </section>

  <section class="sec"><div class="sec-h"><h2>{tx("What to buy")}</h2><small class="muted">{n} {tx("products")}</small></div>
    <div class="shop">{#each shop.secs as x, i (i)}{#if x.length}<div><h3>{tx(D.sections[i])}</h3><ul>{#each x as e (e.k)}<li><span>{lang.v === "es" ? e.es : e.en}</span><b class="num">{buyText(e, lang.v)}</b></li>{/each}</ul></div>{/if}{/each}
      {#if shop.home.length}<div><h3>{tx("Check at home")}</h3><p>{shop.home.map((e) => (lang.v === "es" ? e.es : e.en)).join(", ")}</p></div>{/if}</div>
  </section>
  <p class="note ft">{tx("Written from our tech cards in plain words, for 4 portions. Calories are an estimate from the ingredients. Check the labels of what you buy for allergens.")}</p>
  {/if}
</div>
<style>
  .tk { padding: 38px 20px 22px; display: grid; gap: 16px; max-width: 720px; }
  .lead { font-size: 16px; } .lead small { display: block; margin-top: 2px; } .lead b { font: 800 24px/1 var(--f-mark); }
  .days { list-style: none; margin: 0; padding: 0; } .days li { display: flex; align-items: center; gap: 12px; padding: 8px 0; box-shadow: inset 0 -1px 0 var(--line); } .days span:last-child { flex: 1; display: flex; justify-content: space-between; align-items: baseline; gap: 10px; } .days b { font-weight: 600; font-size: 16px; line-height: 1.25; } .days small { color: var(--muted); font-size: 13.5px; }
  .go { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 12px 16px; } .go :global(.btn) { flex: 1 1 130px; min-height: 48px; padding: 0 12px; font-size: 16px; } .pp { display: grid; gap: 5px; font-size: 13px; color: var(--muted); }
  .dl { display: grid; gap: 0 24px; } .dl a, .ses { display: flex; align-items: center; gap: 14px; padding: 8px 0; color: var(--ink); box-shadow: inset 0 -1px 0 var(--line); } .dl span, .ses span { flex: 1; min-width: 0; display: grid; gap: 2px; } .dl img { width: 88px; height: 88px; object-fit: contain; filter: var(--dish-f); } .dl b { font: 600 18px/1.2 var(--f-display); } small { color: var(--muted); font-size: 13.5px; }
  .ses { padding: 16px 4px; } .ses > :global(svg:first-child) { color: var(--accent); } .ses b { font: 600 16px var(--f-display); }
  @media (min-width: 860px) { .dl { grid-template-columns: repeat(3, 1fr); } .shop { columns: 3; } }
  .shop { column-gap: 32px; } .shop > div { break-inside: avoid; margin-bottom: 20px; } .shop h3 { font-size: 15px; margin-bottom: 2px; } .shop ul { list-style: none; margin: 0; padding: 0; } .shop li { display: flex; justify-content: space-between; gap: 14px; padding: 8px 0; box-shadow: inset 0 -1px 0 var(--hair); } .shop p { color: var(--ink-2); font-size: 14.5px; }
  .shop li b { font-size: 14px; text-align: right; } .ft { margin-top: 8px; max-width: 62ch; }
</style>
