<script lang="ts">
  import { t as tx, lang, titles } from "../core/i18n.svelte";
  // What the week is made of: swap a dish, choose its evenings and its side, add a breakfast or any recipe of the library.
  import Icon from "./Icon.svelte";
  import Button from "./Button.svelte";
  import Dish from "./Dish.svelte";
  import DayDot from "./DayDot.svelte";
  import AddDish from "./AddDish.svelte";
  import SwapSheet from "./SwapSheet.svelte";
  import PickSheet from "./PickSheet.svelte";
  import { D, R, type Recipe, dishPic } from "../core/catalog";
  import { undoable } from "../core/undo";
  import { toast } from "../core/ui.svelte";
  import { loc, homeTime } from "../core/home";
  import { cardFits, fits, options, sides } from "../core/eat";
  import { minText } from "../core/cardinfo";
  import { dropDish, eat, edit, home, inWeek, setHome, setSide, swapDish, table, loved, recentIds, toggleExtra, toggleWeek, weekDishes, wk } from "../core/weekState.svelte";
  import { DAYS, dayOf, keepHours, mealsOf, plainName, reach, weekKit } from "../core/week";
  import { dayName, notEaten, sideOf } from "../core/weekText";
  let { onfirst }: { onfirst?: () => void } = $props();
  const w = $derived(wk.v), d = $derived(home.d);
  const list = $derived.by(() => { void JSON.stringify(w.items); return weekDishes(); });
  let open = $state(""), swap = $state(""), side = $state(""), extra = $state(false);
  function day(id: string, n: number) {
    const it = w.items.find((x) => x.id === id); if (!it) return;
    if (it.days.includes(n) && it.days.length === 1) { toast.show(tx("Keep at least one evening, or remove the dish")); return; }
    edit(() => { it.days = it.days.includes(n) ? it.days.filter((x) => x !== n) : [...it.days, n].sort((a, b) => a - b); });
  }
  function remove(r: Recipe) { undoable("Removed from my week", [wk], () => dropDish(r.id)); }
  function add(r: Recipe) { if (inWeek(r.id)) return; const first = !w.items.length; toggleWeek(r.id); if (first) onfirst?.(); if (d?.r[r.id]) setHome(r.id, true); toast.show(tx("Added to my week")); }
  const nDays = (h: number) => { const n = Math.floor(h / 24); return n + " " + tx(n === 1 ? "day" : "days"); };
  /** One line under a recipe: what it means for the week. */
  function fit(r: Recipe) {
    const [m, , fz] = r.w, h = keepHours(r);
    return m === 2 ? tx("Cook ahead") + (h >= 24 ? ", " + tx("keeps") + " " + nDays(h) : "") + (fz ? ", " + tx("freezes") : "") : m === 1 ? tx("Parts ahead, finish that evening") : tx("Cook that evening");
  }
  /** "Mon from the fridge, Thu from the freezer" */
  const HOW = { cook: "cook", fridge: "from the fridge", freezer: "from the freezer", finish: "finish and serve" } as const;
  const story = (r: Recipe, dd: number[]) => { const M = mealsOf(r, dd); return (["cook", "fridge", "freezer", "finish"] as const).map((how) => [M.filter((m) => m.how === how).map((m) => dayName(w.start, m.day)).join(", "), tx(HOW[how])]).filter((x) => x[0]).map(([a, b]) => a + ": " + b).join(". "); };
  const twice = (r: Recipe, dd: number[]) => r.w[0] === 2 && new Set(mealsOf(r, dd).map((m) => m.made)).size > 1;
  const it = (id: string) => w.items.find((x) => x.id === id);

  // ideas: home recipes that share the shopping first, then library dishes that keep, need no special equipment and use easy products
  const near = $derived(d ? options(d, w.items.map((x) => x.id), [1, 3], table(), "", recentIds(), loved()).slice(0, 4).map((id) => ({ id, h: d.r[id] })) : []);
  const common = (() => { const n = new Map<number, number>(); for (const r of R) for (const [pi] of r.lines) n.set(pi, (n.get(pi) || 0) + 1); return n; })();
  const names = D.products.map((x) => x[0]);
  const pool = $derived(R.filter((r) => r.w[0] === 2 && (r.w[1] >= 48 || r.w[2]) && !r.w[3] && (r.tg[0] === 4 || r.tg[0] === 3) && r.kcal >= 250 && r.kcal <= 900 && !r.mine && r.lines.length > 4 && cardFits(r, names, eat.v) && r.lines.every(([pi]) => (common.get(pi) || 0) >= 30)));
  let seed = $state(Math.floor(Date.now() / 864e5));
  const ideas = $derived.by(() => { const es = lang.v === "es" && titles.v ? pool.filter((r) => titles.v![r.id]) : [], P = es.length >= 12 ? es : pool, n = P.length; if (!n) return []; const s = new Set<Recipe>(); for (let i = 0; s.size < Math.min(6, n) && i < 60; i++) { const r = P[(seed * 7919 + i * 1427) % n]; if (!inWeek(r.id)) s.add(r); } return [...s]; });
  const xs = $derived(d ? (["b", "s"] as const).map((c) => ({ t: tx(c === "b" ? "Breakfast" : "Something sweet"), rows: Object.entries(d.r).filter(([, h]) => h.c === c && fits(h, eat.v)).map(([id, h]) => ({ id, h, on: inWeek(id), good: h.kp && h.kp >= 72 ? tx("keeps") + " " + nDays(h.kp) : "" })) })) : []);
</script>
{#if list.length}<div class="lines">{#each list as { r, days } (r.id)}{@const [n1, n2] = plainName(r)}{@const kit = weekKit(r)}{@const sd = sideOf(d, w, r.id)}
  <div class="ln card">
    <div class="lt"><Dish kind={dishPic(r)} art={r.home?.art} size={64} /><a href={r.home ? `#h-${r.home.k}?p=${days.length * w.people}` : `#r-${r.id}?p=${days.length * w.people}`}><b>{n1}</b>{#if n2}<small>{n2}</small>{/if}</a>
      <button class="x" aria-label="{tx('Remove')} {n1}" onclick={() => remove(r)}><Icon name="close" size={16} /></button></div>
    <div class="dy">{#each days as x (x)}<DayDot date={dayOf(w.start, x)} size={30} />{/each}<button class="lk" aria-expanded={open === r.id} onclick={() => (open = open === r.id ? "" : r.id)}>{tx(open === r.id ? "Close" : "Change days")}</button></div>
    {#if open === r.id}<div class="dd" role="group" aria-label={tx("Evenings")}>{#each DAYS as x (x)}<button aria-pressed={days.includes(x)} class:dk={[2, 6].includes(dayOf(w.start, x).getDay())} style:--c="var(--d{dayOf(w.start, x).getDay()})" onclick={() => day(r.id, x)}>{dayName(w.start, x)}</button>{/each}</div>{#if d?.r[r.id]}<button class="lk pc" onclick={() => setHome(r.id, !r.home)}>{tx(r.home ? "Use the professional card" : "Use the plain home recipe")}</button>{/if}{/if}
    <p class="st">{story(r, days)}</p>
    {#if notEaten(r)}<p class="no">{tx("You said you do not eat")}: {notEaten(r)}.</p>{/if}
    {#if twice(r, days)}<p class="note">{tx("It keeps")} {reach(r) ? nDays(keepHours(r)) : tx("only in the freezer")}: {tx("later evenings need a second batch.")}</p>{/if}
    {#if kit.length}<p class="note">{tx("The method uses")}: {kit.map((k) => tx(k)).join(", ")}</p>{/if}
    <div class="ac">{#if d && !r.home?.c}<button onclick={() => (swap = r.id)}><Icon name="shuffle" size={15} />{tx("Swap dish")}</button><button class:on={!!sd} onclick={() => (side = r.id)}><Icon name={sd ? "check" : "plus"} size={15} />{sd ? loc(sd.n, lang.v) : tx("Add a side")}</button>{/if}</div>
  </div>{/each}</div>{/if}
{#if d}<button class="ex" onclick={() => (extra = true)}><Icon name="plus" size={20} /><span><b>{tx("Breakfast or something sweet")}</b><small>{tx("Cooked in the same session, on the same shopping list")}</small></span></button>{/if}
<section class="sec"><div class="sec-h"><h2>{tx("Add any recipe")}</h2></div>
  <AddDish to={{ add, has: inWeek, title: (r) => plainName(r)[0], note: fit, ph: "Any recipe: type a name" }} />
  {#if near.length}<ul class="nr">{#each near as { id, h } (id)}<li><a href="#h-{h.k}"><Dish kind="" art={h.art} size={56} /><span><b>{loc(h.n, lang.v)}</b><small>{minText(homeTime(h).total)}, {h.nu[3]} kcal</small></span></a><button aria-label="{tx('Add')} {loc(h.n, lang.v)}" onclick={() => { const r = R.find((x) => x.id === id); if (r) add(r); }}><Icon name="plus" size={18} /></button></li>{/each}</ul><a class="al" href="#dinners">{tx("All home dishes")} <small>{Object.keys(d?.r || {}).length}</small><Icon name="fwd" size={16} /></a>{/if}
  <div class="sec-h sm"><h3>{tx("From the whole library")}</h3><button class="lk" onclick={() => (seed += 1)}>{tx("More ideas")}</button></div>
  <ul class="nr">{#each ideas as r (r.id)}<li><a href="#r-{r.id}"><Dish kind={dishPic(r)} size={48} /><span><b>{plainName(r)[0]}</b><small>{fit(r)}</small></span></a><button aria-label="{tx('Add')} {plainName(r)[0]}" onclick={() => add(r)}><Icon name="plus" size={18} /></button></li>{/each}</ul>
</section>
{#if d && swap && it(swap)}<SwapSheet {d} was={swap} others={w.items.map((x) => x.id).filter((x) => x !== swap && !d.r[x]?.c)} days={it(swap)!.days} onpick={(id) => { swapDish(swap, id); swap = ""; toast.show(tx("Swapped. The shopping list is new too")); }} onclose={() => (swap = "")} />{/if}
{#if d && side && it(side)}{@const cur = it(side)?.sd}<PickSheet title={tx("What goes with it")} note={tx("Cooked that evening while the dinner warms up")} groups={[{ rows: sides(d, d.r[side], eat.v).map((k) => ({ id: k, h: d.sd[k], on: k === cur, good: k === d.r[side]?.sd?.[0] ? tx("goes best with it") : "" })) }]} onpick={(k) => { setSide(side, k === cur ? "" : k); side = ""; }} onclose={() => (side = "")}>
  {#snippet foot()}{#if cur}<Button onclick={() => { setSide(side, ""); side = ""; }}>{tx("No side")}</Button>{/if}{/snippet}</PickSheet>{/if}
{#if extra}<PickSheet title={tx("Breakfast or something sweet")} note={tx("Tap to put it into the week or take it out")} multi groups={xs} empty={tx("Nothing here fits what you do not eat.")} onpick={(id) => { const first = !w.items.length; toggleExtra(id); if (first) onfirst?.(); }} onclose={() => (extra = false)}>{#snippet foot()}<Button kind="pri" onclick={() => (extra = false)}>{tx("Done")}</Button>{/snippet}</PickSheet>{/if}
<style>
  .al { display: flex; align-items: center; gap: 6px; min-height: 48px; color: var(--ink); font-size: 15px; font-weight: 600; } .al small { flex: 1; font-size: 13px; font-weight: 500; color: var(--muted); }
  .lines { display: grid; gap: 12px; } @media (min-width: 800px) { .lines { grid-template-columns: 1fr 1fr; align-items: start; } }
  .ln { padding: 14px 16px; display: grid; gap: 10px; min-width: 0; }
  .lt { display: flex; align-items: center; gap: 12px; min-width: 0; } .lt a { flex: 1; min-width: 0; display: grid; gap: 2px; color: var(--ink); } .lt b { font: 600 18px/1.2 var(--f-display); } small { font-size: 13.5px; color: var(--muted); }
  .x { flex: none; align-self: flex-start; width: 44px; height: 44px; margin: -6px -10px 0 0; border: 0; border-radius: var(--r-c); background: none; color: var(--muted); display: grid; place-items: center; }
  .dy { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; } .lk { flex: none; border: 0; background: none; min-height: 44px; padding: 0 6px; color: var(--accent); font-size: 14.5px; font-weight: 600; }
  .pc { justify-self: start; padding: 0; } .dd { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 4px; }
  .dd button { min-height: 44px; padding: 0; border: 0; border-radius: var(--r-c); background: var(--sunk); color: var(--ink-2); font-size: 13px; font-weight: 600; transition: background .2s, color .2s; }
  .dd button[aria-pressed="true"] { background: var(--c); color: #fff; box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .2); } .dd .dk[aria-pressed="true"] { color: #1A1C1F; }
  .no { font-size: 14px; font-weight: 600; color: var(--warn); line-height: 1.45; }
  .st { font-size: 14px; color: var(--ink-2); line-height: 1.45; }
  .ac { display: flex; flex-wrap: wrap; gap: 8px; } .ac button:not(.lk) { display: inline-flex; align-items: center; gap: 7px; min-height: 44px; padding: 0 14px; border: 0; border-radius: var(--r-c); background: var(--sunk); color: var(--ink); font-size: 14.5px; font-weight: 600; } .ac .on > :global(svg) { color: var(--ok); }
  .ex { width: 100%; display: flex; align-items: center; gap: 14px; margin-top: 16px; padding: 16px 4px; border: 0; background: none; color: var(--ink); text-align: left; box-shadow: inset 0 1.5px 0 var(--ink), inset 0 -1px 0 var(--line); } .ex span { display: grid; gap: 2px; } .ex b { font: 600 17px var(--f-display); } .ex > :global(svg) { color: var(--accent); }
  ul { list-style: none; margin: 0; padding: 0; } .nr li { display: flex; align-items: center; gap: 8px; box-shadow: inset 0 -1px 0 var(--line); } .nr a { flex: 1; min-width: 0; min-height: 60px; display: flex; align-items: center; gap: 12px; padding: 6px 0; color: var(--ink); } .nr a > span:last-child { min-width: 0; display: grid; gap: 1px; } .nr b { font: 600 16px/1.25 var(--f-display); }
  .nr button { flex: none; width: 44px; height: 44px; border: 0; border-radius: var(--r-c); background: var(--sunk); color: var(--ink); display: grid; place-items: center; } .sm { margin-top: 18px; } .sm h3 { font-size: 16px; }
  @media (min-width: 800px) { .nr { display: grid; grid-template-columns: 1fr 1fr; gap: 0 28px; } }
</style>
