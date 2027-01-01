<script lang="ts">
  import { t as tx, lang } from "../core/i18n.svelte";
  // Every home dinner in one list: by a product in the fridge, by protein, by time. A tap on plus puts it into the week.
  import Icon from "../ui/Icon.svelte";
  import Seg from "../ui/Seg.svelte";
  import SortPick from "../ui/SortPick.svelte";
  import { ROOT, homeHits } from "../core/catalog";
  import { minText } from "../core/cardinfo";
  import { haptic, toast } from "../core/ui.svelte";
  import { homeTime, loc, type HomeDish } from "../core/home";
  import { eatsAll, fits } from "../core/eat";
  import { eat, home, inWeek, setHome, toggleExtra, toggleWeek, wk } from "../core/weekState.svelte";
  import { router } from "../core/router.svelte";
  home.load().catch(() => {});
  const SHOW: [string, (h: HomeDish, min: number) => boolean][] = [["Up to 30 minutes", (_, m) => m <= 30], ["Up to 1 hour", (_, m) => m <= 60], ["30 g of protein", (h) => h.nu[0] >= 30], ["Freezes well", (h) => h.fz > 0], ["Meat-free", (h) => h.dt > 0], ["Vegan", (h) => h.dt === 2], ["No oven", (h) => !h.s.some((s) => s[2]) && !/oven|grill/.test(h.e[0])]];
  const kept = router.keep;
  let q = $state<string>(kept.q ?? router.route.q.get("q") ?? ""), on = $state<number[]>(kept.on ?? []), part = $state<number>(kept.part ?? 0), sort = $state<number>(kept.sort ?? 0);
  const SORT = ["Quickest first", "Most protein first", "Fewest calories first", "A to Z"];
  type Row = { h: HomeDish; min: number };
  const order = (a: Row, b: Row) => (sort === 1 ? b.h.nu[0] - a.h.nu[0] : sort === 2 ? a.h.nu[3] - b.h.nu[3] : sort === 3 ? loc(a.h.n, lang.v).localeCompare(loc(b.h.n, lang.v), lang.v) : 0) || a.min - b.min;
  $effect(() => { kept.q = q; kept.on = [...on]; kept.part = part; kept.sort = sort; });
  const mine = $derived(Object.entries(home.d?.r || {}).filter(([, h]) => !!h.c === (part === 1) && fits(h, eat.v)));
  const found = $derived.by(() => { const d = home.d; return d ? homeHits(mine, q, lang.v).map((x) => ({ ...x, h: d.r[x.id], min: homeTime(d.r[x.id]).total })) : []; });
  // a search that came with the address and has no dinner in it: show the breakfasts and sweets at once
  home.load().then((d) => { if (!q || part) return; const hit = homeHits(Object.entries(d.r), q, lang.v); if (hit.length && hit.every((x) => d.r[x.id].c)) part = 1; }).catch(() => {});
  const pass = (x: (typeof found)[number], f: number[]) => f.every((i) => SHOW[i][1](x.h, x.min));
  const rows = $derived(found.filter((x) => pass(x, on)).sort(order));
  const n = $derived(wk.v.items.length);
  // nothing here, but the other tab has it: one tap instead of an empty list
  const there = $derived(home.d && q && !rows.length ? homeHits(Object.entries(home.d.r).filter(([, h]) => !!h.c !== (part === 1) && fits(h, eat.v)), q, lang.v).length : 0);
  const flip = (i: number) => { if (SHOW[i][0] === "30 g of protein" && sort < 2) sort = on.includes(i) ? 0 : 1; // who asks for protein reads the list from the most of it
    on = on.includes(i) ? on.filter((x) => x !== i) : [...on, i]; };
  function put(id: string, h: HomeDish) {
    haptic(8);
    if (h.c) toggleExtra(id); else if (toggleWeek(id)) setHome(id, true);
    toast.show(tx(inWeek(id) ? "Added to my week" : "Removed from my week"));
  }
</script>
<div class="page">
  <div class="mast"><a class="bk" href="#sets"><Icon name="back" size={16} />{tx("Ready sets")}</a><h1>{tx("All home dishes")}</h1><p class="note">{tx("Pick your own three. The shopping list and the cooking plan follow.")}</p>
    <label class="sq"><Icon name="search" size={18} /><input bind:value={q} type="search" enterkeyhint="search" autocomplete="off" aria-label={tx("Search by dish or product")} placeholder={tx("Chicken, beans, leek")} /></label></div>
  <Seg options={["Dinners", "Breakfast, lunch, sweet"]} value={part} onchange={(v) => { part = v; on = []; }} />
  {#if home.d}
    {#if part === 0}<div class="chips rowx" role="group" aria-label={tx("Show")}>{#each SHOW as [name], i (name)}{@const c = found.filter((x) => pass(x, on.includes(i) ? on : [...on, i])).length}{#if i || c || on.includes(0)}<button aria-pressed={on.includes(i)} disabled={!c && !on.includes(i)} onclick={() => flip(i)}>{tx(name)} <small>{c}</small></button>{/if}{/each}</div>{/if}
    <div class="cs"><p class="ct" role="status">{rows.length} {tx(rows.length === 1 ? "dish" : "dishes")}{#if !eatsAll(eat.v)}, {tx("without what you do not eat")}{/if}</p>{#if rows.length > 1}<SortPick options={SORT} bind:value={sort} />{/if}</div>
    <ul>{#each rows as { id, h, min, uses } (id)}{@const inw = inWeek(id)}<li><a href="#h-{h.k}"><img src="{ROOT}img/dish/{h.art}.webp" alt="" width="72" height="72" loading="lazy" decoding="async" /><span><b>{loc(h.n, lang.v)}</b><small>{minText(min)}, {h.nu[3]} kcal, {h.nu[0]} g {tx("protein")}</small>{#if uses.length}<small class="us">{tx("Uses")}: {uses.join(", ")}</small>{/if}</span></a>
      <button aria-pressed={inw} aria-label="{tx('My week')}: {loc(h.n, lang.v)}" onclick={() => put(id, h)}><Icon name={inw ? "check" : "plus"} size={20} /></button></li>{/each}</ul>
    {#if !rows.length}<div class="no"><p>{tx("No home dish has all of this.")}</p>{#if there}<button onclick={() => { part = 1 - part; on = []; }}>{tx(part ? "Dinners" : "Breakfast, lunch, sweet")}: {there} {tx(there === 1 ? "dish" : "dishes")}</button>{/if}{#if q}<a href="#recipes?q={encodeURIComponent(q)}">{tx("Search the whole library")}</a>{/if}</div>{/if}
  {/if}
</div>
{#if n}<a class="wb" href="#week"><span><b>{tx("My week")}</b> {n} {tx(n === 1 ? "dish" : "dishes")}</span><i>{tx("Open")}<Icon name="fwd" size={16} /></i></a>{/if}
<style>
  .sq { display: flex; align-items: center; gap: 10px; height: 50px; margin-top: 14px; padding: 0 16px; border-radius: var(--r-c); background: var(--fr-2); color: var(--fr-ink); } .sq input { flex: 1; min-width: 0; border: 0; background: transparent; color: inherit; font-size: 16px; outline: none; } .sq:focus-within { box-shadow: inset 0 0 0 2px var(--fr-ink); }
  .chips { margin-block: 14px 0; } .chips button { min-height: 44px; padding: 0 14px; border: 0; border-radius: var(--r-c); background: var(--surface); box-shadow: inset 0 0 0 1px var(--line); color: var(--ink); font-size: 14.5px; font-weight: 500; } .chips small { margin-left: 2px; font-size: 13px; color: var(--muted); } .chips button:disabled { opacity: .45; } .chips button[aria-pressed="true"] { background: var(--ink); color: var(--bg); box-shadow: none; } .chips button[aria-pressed="true"] small { color: inherit; opacity: .8; }
  .cs { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 44px; margin-top: 8px; } .ct { font-size: 14px; color: var(--muted); } ul { list-style: none; margin: 0; padding: 0 0 72px; box-shadow: inset 0 1.5px 0 var(--ink); } @media (min-width: 900px) { ul { display: grid; grid-template-columns: 1fr 1fr; column-gap: 40px; } }
  /* 190 dishes: what is off the screen is not drawn until it comes near */
  li { content-visibility: auto; contain-intrinsic-size: auto 93px; display: flex; align-items: center; gap: 10px; box-shadow: inset 0 -1px 0 var(--line); } li a { flex: 1; min-width: 0; display: flex; align-items: center; gap: 14px; padding: 10px 0; color: var(--ink); } img { flex: none; object-fit: contain; filter: var(--dish-f); } li span { min-width: 0; display: grid; gap: 2px; } li b { font: 600 17px/1.2 var(--f-display); } li small { font-size: 13.5px; line-height: 1.4; color: var(--muted); }
  .us { color: var(--ink-2); } li button { flex: none; width: 48px; height: 48px; display: grid; place-items: center; border: 0; border-radius: var(--r-c); background: var(--surface); box-shadow: inset 0 0 0 1px var(--line); color: var(--ink); } li button[aria-pressed="true"] { background: var(--ok); color: var(--surface); box-shadow: none; } @media (hover: hover) { li a:hover b { text-decoration: underline; text-underline-offset: 3px; } }
  .no { display: grid; gap: 10px; justify-items: start; margin-top: -56px; padding-bottom: 72px; } .no button { min-height: 48px; padding: 0 16px; border: 0; border-radius: var(--r-c); background: var(--ink); color: var(--surface); font-size: 15px; font-weight: 600; } .no a { min-height: 44px; display: inline-flex; align-items: center; color: var(--ink); font-weight: 600; text-decoration: underline; text-underline-offset: 3px; }
  .wb { position: fixed; z-index: 24; left: calc(var(--rl) + 12px); right: 12px; bottom: calc(var(--tabh) + var(--sab) + 16px); max-width: 560px; margin: 0 auto; display: flex; align-items: center; justify-content: space-between; min-height: 52px; padding: 0 16px; border-radius: var(--r-c); background: var(--ink); color: var(--surface); box-shadow: var(--sh-3); font-size: 15px; } .wb i { display: inline-flex; align-items: center; gap: 4px; font-style: normal; font-weight: 600; } @media (min-width: 981px) { .wb { bottom: 20px; } } :global(html.kb) .wb { display: none; }
  /* running timers sit in the same place: the bar goes above them, on a wide window to the other side */
  @media (max-width: 980px) { :global(body:has(.tbar)) .wb { bottom: calc(var(--tabh) + var(--sab) + 82px); } } @media (min-width: 981px) and (max-width: 1179px) { :global(body:has(.tbar)) .wb { left: 20px; margin-left: 0; } }
</style>
