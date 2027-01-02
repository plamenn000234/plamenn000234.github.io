<script lang="ts">
  import { t as tx, lang, dloc, cap } from "../core/i18n.svelte";
  // One ready set: which evening gets which dish, for how many people, what to buy, and the start of the week.
  import Icon from "../ui/Icon.svelte";
  import Button from "../ui/Button.svelte";
  import Stepper from "../ui/Stepper.svelte";
  import Empty from "../ui/Empty.svelte";
  import BigDish from "../ui/BigDish.svelte";
  import CookDay from "../ui/CookDay.svelte";
  import DayDot from "../ui/DayDot.svelte";
  import { ROOT, D } from "../core/catalog";
  import { minText } from "../core/cardinfo";
  import { eat, home, nextStart, useSet, wk, table } from "../core/weekState.svelte";
  import { manyStocks, SET_DAYS, buyText, loc, session, shopping, prodName } from "../core/home";
  import { dayOf, isOver } from "../core/week";
  import { router } from "../core/router.svelte";
  import { settled } from "../core/backstack";
  import SwapSheet from "../ui/SwapSheet.svelte";
  import { eatsAll, fitSet, pickIds, usualSide } from "../core/eat";
  let { id }: { id: string } = $props();
  home.load().catch(() => {});
  const s = $derived(home.d?.sets.find((x) => x.id === id));
  // the set as written, changed for what this table does not eat, or changed by hand (kept in the address: ?d=a,b,c)
  const fit = $derived(s && home.d ? fitSet(home.d, s, table()) : null);
  const ids = $derived((home.d && pickIds(home.d, router.route.q.get("d"))) || fit?.r || []);
  const own = $derived(!!fit && ids.join() !== fit.r.join());
  const out = $derived(own || !fit ? [] : fit.out);
  const dishes = $derived(home.d ? ids.map((x) => home.d!.r[x]) : []);
  let swap = $state(-1);
  async function put(x: string) { const a = [...ids]; a[swap] = x; swap = -1; await settled(); router.swap("#set-" + id + (fit && a.join() === fit.r.join() ? "" : "?d=" + a.join())); }
  const S = $derived(session(dishes));
  let people = $state(wk.v.people || 2);
  let start = $state(nextStart());
  const plan = $derived(dishes.length ? SET_DAYS.flatMap((dd, i) => dd.map((d) => ({ d, x: dishes[i], lunch: i === 2 && d === 2 }))).sort((a, b) => a.d - b.d || (a.lunch ? -1 : 1)) : []);
  // the usual side is on the list too, as it will be in the week
  const sds = $derived(dishes.map((x) => home.d?.sd[usualSide(home.d, x, eat.v)]));
  const shop = $derived(shopping(dishes.flatMap((dish, i) => { const p = SET_DAYS[i].length * people, s = sds[i]; return s ? [{ dish, p }, { dish: s, p }] : [{ dish, p }]; })));
  const n = $derived(shop.secs.reduce((a, x) => a + x.length, 0));
  // a week with dishes in it is not thrown away on one tap
  let arm = $state(false);
  function use() {
    if (!s) return;
    if (wk.v.items.length && !isOver(wk.v) && (wk.v.set !== s.id || wk.v.items.map((x) => x.id).join() !== ids.join()) && !arm) { arm = true; setTimeout(() => (arm = false), 4000); return; }
    useSet(s, people, ids, start); router.go("#week");
  }
</script>
<div class="page">
  {#if home.d && !s}<Empty page art="search" title={tx("This set is not here")}><a href="#sets">{tx("Ready sets")}</a></Empty>
  {:else if s}
  <div class="mast"><a class="bk" href="#sets"><Icon name="back" size={16} />{tx("Ready sets")}</a><h1>{loc(s.n, lang.v)}</h1><p class="note">{own || out.length ? cap(dishes.map((x) => loc(x.n, lang.v)).join(", ")) : loc(s.x, lang.v)}</p>
    <div class="trio" aria-hidden="true">{#each dishes as x (x.k)}<BigDish art={x.art} />{/each}</div></div>
  <div class="duo">
  <section class="ticket hang tk">
    <p class="lead"><b>{minText(S.total)}</b> {tx("of cooking on")} {dayOf(start, 0).toLocaleDateString(dloc(), { weekday: "long" })}<small>{tx("hands-on")} {minText(S.hands)}</small></p>
    <ul class="days">{#each plan as { d, x, lunch } (d + (lunch ? "l" : ""))}<li><DayDot date={dayOf(start, d)} /><span><b>{loc(x.n, lang.v)}</b>{#if lunch}<small>{tx("lunch")}</small>{/if}</span></li>{/each}</ul>
    <CookDay bind:start />
    <div class="go"><label class="pp"><span>{tx("People")}</span><Stepper min={1} max={12} label="People" bind:value={people} /></label>
      <Button kind="pri" onclick={use}>{tx(arm ? "Replace the week you have" : "Put into my week")}</Button></div>
  </section>

  <section class="sec"><div class="sec-h"><h2>{tx("The dishes")}</h2></div>
    {#if out.length}<p class="chg">{tx("Changed for you")}: {#each out as [a, b], i (a)}{i ? "; " : ""}{loc(home.d!.r[b].n, lang.v)} {tx("in place of")} {loc(home.d!.r[a].n, lang.v)}{/each}.</p>{/if}
    {#if fit && !fit.ok && !eatsAll(eat.v)}<p class="chg bad">{tx("One of these dishes has something you do not eat, and we have nothing to put in its place yet.")}</p>{/if}
    <div class="dl">{#each dishes as x, i (x.k)}<div><a href="#h-{x.k}?p={SET_DAYS[i].length * people}"><img src="{ROOT}img/dish/{x.art}.webp" alt="" width="112" height="112" /><span><b>{loc(x.n, lang.v)}</b>{#if sds[i]}<small class="sd">+ {loc(sds[i]!.n, lang.v)}</small>{/if}<small>{x.nu[3]} kcal, {x.nu[0]} g {tx("protein")}</small><small>{tx(x.fz ? "Freezes well" : "Two days in the fridge")}</small></span></a><button aria-label="{tx('Swap')}: {loc(x.n, lang.v)}" onclick={() => (swap = i)}>{tx("Swap")}</button></div>{/each}</div>
    {#if own}<button class="undo" onclick={() => router.swap("#set-" + id)}>{tx("Back to the set as it was")}</button>{/if}
    <a class="ses" href="#session-{s.id}{own ? "?d=" + ids.join() : ""}"><Icon name="timer" size={20} /><span><b>{tx("See the cooking plan")}</b><small>{tx("Who goes on the stove first, minute by minute")}</small></span><Icon name="fwd" size={16} /></a>
  </section>
  </div>

  <section class="sec"><div class="sec-h"><h2>{tx("What to buy")}</h2><small class="muted">{n} {tx("products")}</small></div>
    <div class="shop">{#each shop.secs as x, i (i)}{#if x.length}<div><h3>{tx(D.sections[i])}</h3><ul>{#each x as e (e.k)}<li><span>{prodName(e, lang.v)}</span><b class="num">{buyText(e, lang.v)}</b></li>{/each}</ul></div>{/if}{/each}
      {#if shop.home.length}<div><h3>{tx("Check at home")}</h3><p>{shop.home.map((e) => prodName(e, lang.v)).join(", ")}</p></div>{/if}</div>
    {#if manyStocks(shop.secs)}<p class="note">{tx("There is more than one kind of stock here. Vegetable stock alone is enough for all the dishes.")}</p>{/if}
  </section>
  <p class="note ft">{tx("Written from our tech cards in plain words, for 4 portions. Calories are an estimate from the ingredients. Check the labels of what you buy for allergens.")}</p>
  {#if swap >= 0 && home.d}<SwapSheet d={home.d} was={ids[swap]} others={ids.filter((_, i) => i !== swap)} days={SET_DAYS[swap]} onpick={put} onclose={() => (swap = -1)} />{/if}
  {/if}
</div>
<style>
  /* the three dishes stand side by side on the rail */
  .mast:has(.trio) { padding-bottom: 5px; } .trio { position: relative; z-index: 1; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); grid-template-rows: 100%; gap: 10px; align-items: end; justify-items: center; height: clamp(84px, 25vw, 170px); max-width: 620px; margin: 4px 0 -7px; }
  .tk { padding: 38px 20px 22px; display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; max-width: 720px; }
  .lead { font-size: 16px; } .lead small { display: block; margin-top: 2px; } .lead b { font: 800 24px/1 var(--f-mark); }
  .days { list-style: none; margin: 0; padding: 0; } .days li { display: flex; align-items: center; gap: 12px; padding: 8px 0; box-shadow: inset 0 -1px 0 var(--line); } .days span:last-child { flex: 1; display: flex; justify-content: space-between; align-items: baseline; gap: 10px; } .days b { font-weight: 600; font-size: 16px; line-height: 1.25; } .days small { color: var(--muted); font-size: 13.5px; }
  /* on a phone the button stays above the tabs while the ticket is longer than the screen */
  @media (max-width: 739px) { .go { position: sticky; bottom: calc(var(--tabh) + var(--sab)); z-index: 2; margin: 0 -20px -22px; padding: 10px 20px 16px; background: var(--surface); box-shadow: 0 -1px 0 var(--line); } .go .pp > span { display: none; } .go.go { flex-wrap: nowrap; align-items: center; gap: 10px; } .go :global(.btn) { min-width: 0; white-space: normal; line-height: 1.15; } .go.go :global(.btn) { padding: 0 8px; font-size: 15.5px; } }
  .go { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 12px 16px; } .go :global(.btn) { flex: 1 1 130px; min-height: 48px; padding: 0 12px; font-size: 16px; } .pp { display: grid; gap: 5px; font-size: 13px; color: var(--muted); }
  .dl { display: grid; gap: 0 24px; } .dl > div { display: flex; align-items: center; gap: 8px; box-shadow: inset 0 -1px 0 var(--line); } .dl a, .ses { flex: 1; min-width: 0; display: flex; align-items: center; gap: 14px; padding: 8px 0; color: var(--ink); } .ses { box-shadow: inset 0 -1px 0 var(--line); }
  .dl button { flex: none; min-height: 44px; padding: 0 14px; border: 0; border-radius: var(--r-c); background: var(--sunk); color: var(--ink); font-size: 14.5px; font-weight: 600; } .undo { min-height: 44px; padding: 0; border: 0; background: none; color: var(--accent); font-size: 14.5px; font-weight: 600; } .chg { margin: 0 0 6px; font-size: 14.5px; line-height: 1.45; color: var(--ok); } .bad { color: var(--warn); } .dl span, .ses span { flex: 1; min-width: 0; display: grid; gap: 2px; } .dl img { width: 88px; height: 88px; object-fit: contain; filter: var(--dish-f); } .dl b { font: 600 18px/1.2 var(--f-display); } .dl .sd { color: var(--ink-2); font-size: 14.5px; } small { color: var(--muted); font-size: 13.5px; }
  .ses { padding: 16px 4px; } .ses > :global(svg:first-child) { color: var(--accent); } .ses b { font: 600 16px var(--f-display); }
  @media (min-width: 860px) { .dl { grid-template-columns: repeat(3, 1fr); } .shop { columns: 3; } } @media (min-width: 981px) { .dl { grid-template-columns: 1fr; } }
  .shop { column-gap: 32px; } .shop > div { break-inside: avoid; margin-bottom: 20px; } .shop h3 { font-size: 15px; margin-bottom: 2px; } .shop ul { list-style: none; margin: 0; padding: 0; } .shop li { display: flex; justify-content: space-between; gap: 14px; padding: 8px 0; box-shadow: inset 0 -1px 0 var(--hair); } .shop p { color: var(--ink-2); font-size: 14.5px; }
  .shop li b { font: 600 15px var(--f-body); letter-spacing: 0; text-align: right; white-space: nowrap; } .ft { margin-top: 8px; max-width: 62ch; }
</style>
