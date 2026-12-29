<script lang="ts">
  import { pickDishes } from "../core/ui.svelte";
  import { t as tx, tp, dloc, pn, rt } from "../core/i18n.svelte";
  import { dec } from "../core/dec";
  // Prep list for the current order: semi-finished first, then each dish scaled, tick lines off as you go.
  import Icon from "../ui/Icon.svelte";
  import Button from "../ui/Button.svelte";
  import Empty from "../ui/Empty.svelte";
  import { ord } from "../core/kitchen.svelte";
  import { byId, D } from "../core/catalog";
  import { part, partOf, fmtG } from "../core/util";
  import { prepData, semiNeeds, prepPdf, labelsPdf, type PrepItem } from "../core/pdfs";
  import { makePdf, fileBase, today, fmtDay } from "../core/files";
  import Seg from "../ui/Seg.svelte";
  import { dayPlan, DAY_NAME, dayDate, hrsText, setBought, type Day } from "../core/plan";
  const o = ord.v;
  let P = $state<PrepItem[] | null>(null);
  let got = $state(new Set<string>());
  $effect(() => { prepData().then((x) => (P = x)); });
  const need = $derived(P ? [...semiNeeds(P)] : []);
  let view = $state(0);
  let brev = $state(0);
  const plan = $derived.by(() => { void brev; return P ? dayPlan(P) : []; });
  function mb(id: string, buy: boolean) { setBought(id, buy); brev++; }
  const days = $derived(([-2, -1, 0] as Day[]).map((d) => ({ d, tasks: plan.filter((x) => x.day === d) })).filter((x) => x.tasks.length));
  const isY = (n: string) => /^(cooked )?yield/i.test(n);
  function tick(k: string) { const n = new Set(got); n.has(k) ? n.delete(k) : n.add(k); got = n; }
  const base = () => fileBase(o.name || "order") + (o.date ? "_" + o.date : "");
</script>
<div class="page">
  <a class="back" href="#kitchen"><Icon name="back" size={16} />{tx("Kitchen")}</a>
  {#if !o.lines.length}
    <div class="sub-h"><div><h1>{tx("Prep plan")}</h1></div></div>
    <Empty art="orders" title={tx("The order is empty")}>{tx("Add dishes to an order first.")}<div class="ea"><Button kind="pri" onclick={pickDishes}>{tx("Pick dishes")}</Button></div></Empty>
  {:else}
    <div class="sub-h"><div><p class="eyebrow">{tx(o.name || "Order")} · {fmtDay(o.date) || tx("no date")} · {o.pax} {tx("guests · reserve")} {o.reserve}%</p><h1>{tx("Prep plan")}</h1></div>
      <div class="acts"><Button icon="tool-label" onclick={() => makePdf("Labels_" + fileBase(o.name || "prep") + "_" + today() + ".pdf", labelsPdf)}>{tx("Labels")}</Button><Button kind="pri" icon="pdf" onclick={() => makePdf("Prep_List_" + base() + ".pdf", prepPdf)}>{tx("PDF")}</Button></div></div>
    <div class="segw"><Seg options={["By day", "By dish"]} value={view} onchange={(i) => (view = i)} /></div>
    <p class="note">{view === 0 ? tx("When to make each part, from the tech cards: long brines, stocks and overnight sets move earlier, the last part is finished on the day. Move tasks to suit your kitchen.") : tx("Tap a line to tick it off. Labels print on an A4 sheet of 14 (99 × 38 mm), with the use-by date from the storage note.")}</p>
    {#if !P}
      <div class="skel"></div>
    {:else if view === 0}
      {#each days as { d, tasks } (d)}
        <section class="card pd day" class:svc={d === 0}><h2>{tx(DAY_NAME[d])}{#if dayDate(o.date, d)}<span class="dd">{" · " + dayDate(o.date, d, dloc())}</span>{/if}</h2><small class="muted">{tasks.length} {tx(tasks.length === 1 ? "task" : "tasks")}</small>
          <ul>{#each tasks as x (x.k)}<li class:got={got.has("d" + x.k)}><button onclick={() => tick("d" + x.k)}><span><b class="dn">{pn(x.dish)}</b><small>{tp(part(x.what))}{#if hrsText(x.hrs)}{" · " + tx("needs") + " " + hrsText(x.hrs)}{/if}</small></span><b class="num">{fmtG(x.g)}</b></button>{#if x.kind === "semi" || x.kind === "buy"}<button class="mb" onclick={() => mb(x.id, x.kind === "semi")}>{x.kind === "semi" ? tx("Buy ready") : tx("Make it")}</button>{/if}</li>{/each}</ul>
        </section>
      {/each}
    {:else}
      {#if need.length}
        <section class="card pd semi"><h2>{tx("Sub-recipes to make first")}</h2><small class="muted">{tx("For the dishes below. Open one to scale its batch.")}</small>
          <ul>{#each need as [id, g]}{@const s = byId.get(id)}{#if s}<li class:got={got.has("s" + id)}><button onclick={() => tick("s" + id)}><span><a href="#r-{id}" onclick={(e) => e.stopPropagation()}>{rt(s)}</a></span><b class="num">{fmtG(g)}</b></button></li>{/if}{/each}</ul></section>
      {/if}
      {#each P as { r, d, p }, di}
        {@const f = p / r.N}
        <section class="card pd">
          <h2><a href="#r-{r.id}">{rt(r)}</a></h2>
          <small class="muted">{dec((Math.round(p * 10) / 10).toLocaleString("en"))} {tx("portions")}{r.pg ? " × " + r.pg + " " + (r.pu || "g") : ""} · {D.folders[r.f][0]}</small>
          {#if !d || !d.c.length}<p class="note">{tx("No recipe card yet.")}</p>
          {:else}{#each d.c as c, ci}
            {@const yl = c[2].find((x) => isY(x[0]))}
            <h3>{partOf(c[0], Math.abs(f - 1) > 0.01) || tx("Ingredients")}</h3>
            <ul>{#each c[2].filter((x) => !isY(x[0])) as x, i}{@const k = di + "." + ci + "." + i}<li class:got={got.has(k)}><button onclick={() => tick(k)}><span>{pn(x[0])}</span><b class="num">{typeof x[1] === "number" ? fmtG(x[1] * f) : x[1]}</b></button></li>{/each}</ul>
            {#if yl && typeof yl[1] === "number"}<p class="yl">{tx("Yield ≈")} {fmtG(yl[1] * f)}</p>{/if}
          {/each}{/if}
          {#if d?.st}<p class="note st">{d.st}</p>{/if}
        </section>
      {/each}
    {/if}
  {/if}
</div>
<style>
  .day ul { min-width: 0; } .day li { display: flex; align-items: center; gap: 8px; min-width: 0; } .day li > button:first-child { flex: 1 1 0; width: auto; min-width: 0; }
  .day li .mb { flex: none; width: auto; border-radius: var(--r-c); background: var(--sunk); color: var(--ink); font-size: 12.5px; padding: 6px 11px; box-shadow: none; text-decoration: none; }
  /* on a phone the switch goes under the task, so the task keeps the whole width */
  @media (max-width: 480px) {
    .day li:has(.mb) { flex-wrap: wrap; gap: 0; box-shadow: inset 0 -1px 0 var(--hair); padding-bottom: 10px; }
    .day li:has(.mb) > button:first-child { flex: 1 1 100%; box-shadow: none; padding-bottom: 6px; }
    .day li .mb { min-height: 36px; }
  }
  .ea { display: flex; justify-content: center; margin-top: 12px; }
  .pd { padding: 18px 20px 14px; margin-top: 14px; display: grid; }
  .pd h2 { font-size: 19px; } .pd h2 a { color: var(--ink); }
  .semi { box-shadow: var(--sh-1), inset 3px 0 0 var(--accent); }
  h3 { font: 600 12px var(--f-body); color: var(--accent); margin: 16px 0 2px; }
  ul { list-style: none; margin: 6px 0 0; padding: 0; }
  li button { width: 100%; display: flex; justify-content: space-between; gap: 12px; padding: 10px 0; border: 0; background: transparent; box-shadow: inset 0 -1px 0 var(--hair); text-align: left; font-size: 15px; }
  li b { font-weight: 600; white-space: nowrap; }
  li.got button { color: var(--muted); text-decoration: line-through; }
  .yl { font-size: 13px; color: var(--muted); margin-top: 8px; font-style: italic; }
  .st { margin-top: 10px; }
  .segw { margin: 4px 0 8px; }
  .day h2 .dd { color: var(--muted); font-weight: 500; }
  .day li span { display: grid; gap: 2px; } .day li small { font-size: 12.5px; color: var(--muted); text-decoration: none; }
  .dn { color: var(--ink); font-weight: 500; white-space: normal; }
  .svc { box-shadow: var(--sh-1), inset 3px 0 0 var(--accent); }
  .skel { height: 240px; border-radius: var(--r); margin-top: 14px; background: linear-gradient(90deg, var(--sunk), var(--surface), var(--sunk)); background-size: 200% 100%; animation: sk 1.2s infinite; }
  @keyframes sk { to { background-position: -200% 0; } }
</style>
