<script lang="ts">
  import { pn, rs, rt, t as tx } from "../core/i18n.svelte";
  // Two tech cards of one dish side by side: what goes in, how much for a portion or in a kilo of the mix, and what only one of them has.
  import Icon from "../ui/Icon.svelte";
  import Seg from "../ui/Seg.svelte";
  import Dish from "../ui/Dish.svelte";
  import AddDish from "../ui/AddDish.svelte";
  import Empty from "../ui/Empty.svelte";
  import { D, R, byId, detail, dishPic, leadOf, type Recipe } from "../core/catalog";
  import { cardTime, minText, versions } from "../core/cardinfo";
  import { compare, eggs, more, type Pair } from "../core/compare";
  import { ALG } from "../core/constants";
  import { money, recipeCost } from "../core/kitchen.svelte";
  import { router } from "../core/router.svelte";
  import { similar } from "../core/similar";
  import { fmtG } from "../core/util";
  let { ids }: { ids: string } = $props();
  const [ia, ib] = $derived(ids.split(",")), a = $derived(byId.get(ia)), b = $derived(ib && ib !== ia ? byId.get(ib) : undefined);
  const vers = $derived(a ? versions(a, R) : []), near = $derived(a && !b ? similar(a, R, 6, (x) => vers.some((v) => v.id === x.id)) : []);
  let per = $state(0), pick = $state(false);
  const put = (r: Recipe) => { pick = false; if (a && r.id !== a.id) router.swap(`#compare-${a.id},${r.id}`); };
  const lead = (p: number) => { const e = eggs(D.products[p][0]), i = e ? D.products.findIndex((x) => x[0] === e) : -1; return leadOf(i < 0 ? p : i); };
  const c = $derived(a && b ? compare(a.lines, b.lines, lead, per ? "kilo" : "portion") : null);
  let time = $state.raw<Record<string, number>>({});
  $effect(() => { for (const r of [a, b]) if (r) detail(r).then((d) => { if (d) time = { ...time, [r.id]: cardTime(d).total }; }).catch(() => {}); });
  const facts = $derived.by(() => {
    if (!a || !b) return []; const two = (f: (r: Recipe) => string) => [f(a), f(b)], ca = recipeCost(a), cb = recipeCost(b);
    return ([["Portion", ...two((r) => `${r.pg} ${r.pu}`)], ["Energy", ...two((r) => (r.kcal ? r.kcal + " kcal" : "–"))], ["Time", ...two((r) => (time[r.id] >= 10 ? "≈ " + minText(time[r.id]) : "–"))], ["Products", ...two((r) => String(new Set(r.lines.map((l) => lead(l[0]))).size))],
      ...(ca.n === ca.of && cb.n === cb.of ? [["Cost per portion", money(ca.sum), money(cb.sum)]] : [])] as string[][]).filter((x) => x[1] !== "–" || x[2] !== "–"); });
  const alg = $derived(a && b ? [a.algs.filter((x) => !b.algs.includes(x)), b.algs.filter((x) => !a.algs.includes(x))] : [[], []]);
  const top = $derived(c ? Math.max(1, ...c.both.map((x) => Math.max(x.a, x.b))) : 1);
</script>
{#snippet head(r: Recipe, second: boolean)}<div class="hd"><Dish kind={dishPic(r)} size={56} /><a href="#r-{r.id}"><b>{rt(r)}</b>{#if rs(r)}<small>{rs(r)}</small>{/if}</a>{#if second}<button onclick={() => (pick = !pick)} aria-expanded={pick}>{tx(pick ? "Close" : "Another card")}</button>{/if}</div>{/snippet}
{#snippet choose()}<div class="ch">
  <AddDish to={{ add: put, has: (id) => id === ia || id === ib, title: rt, note: rs, ph: "Any recipe: type a name" }} />
  {#if vers.length}<h2>{tx("Other versions of this dish")}</h2><div class="rows">{#each vers.filter((v) => v.id !== ib) as r (r.id)}<button onclick={() => put(r)}><b>{rt(r)}</b><small>{rs(r) || r.sub}</small></button>{/each}</div>{/if}
  {#if near.length}<h2>{tx("Close to it")}</h2><div class="rows">{#each near as r (r.id)}<button onclick={() => put(r)}><b>{rt(r)}</b><small>{rs(r) || r.sub}</small></button>{/each}</div>{/if}</div>{/snippet}
{#snippet only(t: string, rows: Pair[], k: "a" | "b")}{#if rows.length}<section class="on"><h2>{tx("Only in")} {t}</h2><ul>{#each rows as x (x.p)}<li><span>{pn(D.products[x.p][0])}</span><b class="num">{fmtG(x[k])}</b></li>{/each}</ul></section>{/if}{/snippet}
<div class="page">
  <div class="mast"><a class="bk" href={a ? "#r-" + a.id : "#recipes"}><Icon name="back" size={16} />{tx("Back")}</a><h1>{tx("Compare two cards")}</h1></div>
  {#if !a}<Empty art="recipes" title={tx("Nothing found.")} />
  {:else if !b}{@render head(a, false)}<p class="note lead">{tx("Choose the card to put beside it.")}</p>{@render choose()}
  {:else if c}
    <div class="two">{@render head(a, false)}{@render head(b, true)}</div>
    {#if pick}{@render choose()}{/if}
    <dl class="fx">{#each facts as [k, x, y] (k)}<div><dt>{tx(k)}</dt><dd class="num">{x}</dd><dd class="num">{y}</dd></div>{/each}
      {#if alg[0].length || alg[1].length}<div><dt>{tx("Allergens only here")}</dt><dd>{alg[0].map((i) => tx(ALG[i])).join(", ") || "–"}</dd><dd>{alg[1].map((i) => tx(ALG[i])).join(", ") || "–"}</dd></div>{/if}</dl>
    <div class="sg"><Seg options={["For one portion", "In 1 kg of the mix"]} bind:value={per} /></div>
    <section><h2>{tx("In both")}</h2>
      {#if c.both.length}<ul class="bo">{#each c.both as x (x.p)}{@const m = more(x.a, x.b)}<li><span>{pn(D.products[x.p][0])}</span><b class="num">{fmtG(x.a)}{#if m?.[0] === 0}<em>{m[1]}</em>{/if}</b><b class="num">{fmtG(x.b)}{#if m?.[0] === 1}<em>{m[1]}</em>{/if}</b><i style:--w="{(x.a / top) * 100}%"></i><i class="b" style:--w="{(x.b / top) * 100}%"></i></li>{/each}</ul>{:else}<p class="note">{tx("These two have no product in common.")}</p>{/if}</section>
    <div class="ons">{@render only(rt(a), c.onlyA, "a")}{@render only(rt(b) === rt(a) ? rs(b) || rt(b) : rt(b), c.onlyB, "b")}</div>
  {/if}
</div>
<style>
  .hd { display: grid; gap: 8px; align-content: start; justify-items: start; min-width: 0; } .hd a { display: grid; gap: 2px; min-width: 0; color: var(--ink); } .hd b { font: 600 18px/1.2 var(--f-display); overflow-wrap: anywhere; } small { font-size: 13.5px; line-height: 1.4; color: var(--muted); }
  .hd button { min-height: 44px; padding: 0; border: 0; background: none; color: var(--accent); font-size: 14.5px; font-weight: 600; } .two { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
  .lead { margin: 16px 0 10px; } .ch { margin: 8px 0 20px; } h2, li span { overflow-wrap: anywhere; } h2 { margin: 26px 0 0; padding-bottom: 8px; font-size: 22px; box-shadow: inset 0 -1.5px 0 var(--ink); }
  .rows button { width: 100%; display: grid; gap: 2px; min-height: 56px; align-content: center; padding: 8px 0; border: 0; background: none; box-shadow: inset 0 -1px 0 var(--line); color: var(--ink); text-align: left; } .rows b { font-size: 16px; }
  .fx { margin: 18px 0; box-shadow: inset 0 1px 0 var(--line); } .fx div { display: grid; grid-template-columns: 1fr 1fr; column-gap: 16px; padding: 8px 0; box-shadow: inset 0 -1px 0 var(--line); } dt { grid-column: 1 / -1; font-size: 13px; color: var(--muted); } dd { margin: 0; font-size: 16px; font-weight: 600; }
  .sg { margin: 20px 0 -6px; } ul { list-style: none; margin: 0; padding: 0; } li { display: flex; justify-content: space-between; gap: 12px; padding: 11px 0; box-shadow: inset 0 -1px 0 var(--line); font-size: 16px; } li b { font-weight: 500; white-space: nowrap; }
  .bo li { display: grid; grid-template-columns: 1fr 1fr; gap: 4px 16px; } .bo span { grid-column: 1 / -1; } em { margin-left: 8px; font: 600 13px var(--f-ui, inherit); letter-spacing: 0; color: var(--muted); }
  i { height: 4px; border-radius: 2px; background: linear-gradient(var(--ink) 0 0) 0 / var(--w) 100% no-repeat, var(--sunk); } i.b { background: linear-gradient(var(--accent) 0 0) 0 / var(--w) 100% no-repeat, var(--sunk); }
  .note { margin: 10px 0 0; } @media (min-width: 740px) { .ons { display: grid; grid-template-columns: 1fr 1fr; gap: 32px; align-items: start; } .page { max-width: 860px; } }
</style>
