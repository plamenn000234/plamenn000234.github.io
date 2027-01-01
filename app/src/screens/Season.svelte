<script lang="ts">
  import { t as tx, tf, rt, rs } from "../core/i18n.svelte";
  // One holiday pack: the hero, then its recipes by course, then links to the related collections.
  import SeasonCard from "../ui/SeasonCard.svelte";
  import RecipeRow from "../ui/RecipeRow.svelte";
  import Empty from "../ui/Empty.svelte";
  import Icon from "../ui/Icon.svelte";
  import { byId } from "../core/catalog";
  import Button from "../ui/Button.svelte";
  import { seasonById, seasonQuiz, saveSeasonQuiz, type Season } from "../core/seasons";
  import { planWhen } from "../core/seasonText";
  import { ord, blankOrder } from "../core/kitchen.svelte";
  import { toast } from "../core/ui.svelte";
  import { router } from "../core/router.svelte";
  let { id }: { id: string } = $props();
  const s = $derived(seasonById(id));
  // The gala menu goes into the current order; a full order is only replaced on a second tap.
  let arm = $state(false);
  const generic = (t: string) => /^(Canapé|Menu [IVX]+)$/.test(t); // the real dish name is in the subtitle
  function useMenu(x: Season) {
    if (!x.menu) return;
    if (ord.v.lines.length && !arm) { arm = true; setTimeout(() => (arm = false), 3500); return; }
    const o = blankOrder(); o.name = x.menu.name; o.date = x.menu.date; o.pax = x.menu.pax;
    o.lines = x.menu.lines.filter(([, rid]) => byId.has(rid)).map(([, rid]) => ({ id: rid, pax: null, mode: "plated" as const, gpg: null, pre: null, k: 1 }));
    ord.set(o); toast.show(tx("Gala menu is in the order. Set the guests there")); router.go("#kitchen");
  }
  // the season test
  let ans = $state<Record<number, number>>({}), shown = $state(false), res = $state<number | null>(null);
  const best = $derived(s ? seasonQuiz(s.id) : null);
  function check(x: Season) {
    const q = x.lesson!.quiz; const ok = q.filter((it, i) => ans[i] === it[2]).length; const pct = Math.round((ok / q.length) * 100);
    res = pct; shown = true; saveSeasonQuiz(x.id, pct); toast.show(pct >= 80 ? tx("Passed:") + " " + pct + " %. " + tx("Yes, chef") : pct + " %. " + tx("80 % to pass"));
  }
</script>
<div class="page">
  <a class="back" href="#recipes"><Icon name="back" size={16} />{tx("Recipes")}</a>
  <div class="head"><h1>{s ? tx(s.name) : tx("Holiday pack")}</h1></div>
  {#if !s}<Empty art="search" title={tx("This pack is not here")}>{tx("It may have ended. Holiday packs come back every season.")}</Empty>
  {:else}
    <SeasonCard {s} link={false} />
    {#each s.secs as [t, ids]}
      {@const rs = ids.map((x) => byId.get(x)).filter(Boolean)}
      {#if rs.length}<section class="sec"><div class="sec-h"><h2>{tx(t)}</h2><span class="note">{rs.length}</span></div>
        <div class="list group">{#each rs as r (r!.id)}<RecipeRow r={r!} />{/each}</div></section>{/if}
    {/each}
    {#if s.menu}<section class="sec"><div class="sec-h"><h2>{tx("Gala menu")}</h2><span class="note">{tf("{0} courses", s.menu.lines.length)}</span></div>
      <div class="card menu">
        <ol>{#each s.menu.lines as [c, rid]}{@const r = byId.get(rid)}{#if r}<li><small>{tx(c)}</small><a href="#r-{r.id}"><b>{generic(r.t) && r.s && rt(r) === r.t ? r.s.replace(/^\d+ [A-Za-z-]+ · /, "") : rt(r)}</b>{#if r.s && !generic(r.t)}<span>{rs(r)}</span>{/if}</a></li>{/if}{/each}</ol>
        <div class="ma"><Button kind="pri" icon="plus" onclick={() => useMenu(s)}>{tx(arm ? "Tap again to replace the order" : "Use as my order")}</Button><span class="note">{tx("Then set the guests: grams and the shopping list follow.")}</span></div>
      </div></section>{/if}
    {#if s.plan?.length}<section class="sec"><div class="sec-h"><h2>{tx("Prep timeline")}</h2></div>
      <ol class="plan card">{#each s.plan as [w, t]}<li><b>{planWhen(w)}</b><span>{tx(t)}</span></li>{/each}</ol></section>{/if}
    {#if s.lesson}<section class="sec"><div class="sec-h"><h2>{tx("Lesson & test")}</h2>{#if best != null}<span class="note">{tx("Best")} {best} %</span>{/if}</div>
      <div class="card les">
        <h3>{s.lesson.title}</h3>
        {#each s.lesson.text as t}<p>{t}</p>{/each}
        <ol class="qz">{#each s.lesson.quiz as [q, opts, right], i}<li><b>{q}</b>
          <div class="opts">{#each opts as o, j}<button aria-pressed={ans[i] === j} class:ok={shown && j === right} class:bad={shown && ans[i] === j && j !== right} onclick={() => { ans[i] = j; shown = false; }}>{o}</button>{/each}</div></li>{/each}</ol>
        <div class="ma"><Button kind="pri" icon="check" disabled={Object.keys(ans).length < s.lesson.quiz.length} onclick={() => check(s)}>{tx("Check answers")}</Button>
          {#if res != null}<span class="res" class:pass={res >= 80}>{res} %{" · " + tx(res >= 80 ? "season badge earned" : "80 % to pass")}</span>{/if}</div>
      </div></section>{/if}
    {#if s.links?.length}<section class="sec"><div class="sec-h"><h2>{tx("More for the season")}</h2></div>
      <div class="list group">{#each s.links as [t, x, h]}<a class="lk" href={h}><span><b>{tx(t)}</b><small>{tx(x)}</small></span><Icon name="fwd" size={16} /></a>{/each}</div></section>{/if}
  {/if}
</div>
<style>
  .head { margin: 0 0 18px; }
  .sec-h .note { font-variant-numeric: tabular-nums; }
  .menu { padding: 6px 16px 16px; }
  .menu ol { list-style: none; margin: 0; padding: 0; counter-reset: c; }
  .menu li { display: grid; grid-template-columns: 96px 1fr; gap: 10px; padding: 11px 0; box-shadow: inset 0 -1px 0 var(--hair); align-items: baseline; }
  .menu li small { font-size: 12px; color: var(--muted); font-weight: 600; }
  .menu li a { color: var(--ink); display: grid; } .menu li a b { font-weight: 600; } .menu li a span { font-size: 12.5px; color: var(--muted); }
  .ma { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 14px; margin-top: 14px; }
  .plan { list-style: none; margin: 0; padding: 6px 16px; }
  .plan li { position: relative; display: grid; gap: 2px; padding: 12px 0 12px 22px; box-shadow: inset 0 -1px 0 var(--hair); }
  .plan li:last-child { box-shadow: none; }
  .plan li::before { content: ""; position: absolute; left: 2px; top: 18px; width: 9px; height: 9px; border-radius: 50%; background: var(--accent); }
  .plan li::after { content: ""; position: absolute; left: 6px; top: 30px; bottom: -14px; width: 1px; background: var(--line); }
  .plan li:last-child::after { display: none; }
  .plan b { font: 700 14px var(--f-display); } .plan span { font-size: 14px; color: var(--ink-2); }
  .les { padding: 18px; display: grid; gap: 10px; }
  .les p { font-size: 14.5px; color: var(--ink-2); }
  .qz { margin: 8px 0 0; padding-left: 20px; display: grid; gap: 14px; }
  .qz b { font-weight: 600; font-size: 14.5px; }
  .opts { display: grid; gap: 6px; margin-top: 8px; }
  .opts button { text-align: left; padding: 10px 12px; border-radius: var(--r-s); border: 1px solid var(--line); background: var(--surface); font-size: 14px; }
  .opts button[aria-pressed="true"] { border-color: var(--ink); box-shadow: inset 0 0 0 1px var(--ink); }
  .opts button.ok { border-color: var(--ok); background: var(--ok-soft); box-shadow: none; }
  .opts button.bad { border-color: var(--warn); color: var(--warn); box-shadow: none; }
  .res { font-weight: 700; color: var(--warn); } .res.pass { color: var(--ok); }
  .lk { display: flex; align-items: center; gap: 12px; padding: 14px 16px; color: var(--ink); }
  .lk span { flex: 1; display: grid; } .lk b { font: 600 15px var(--f-display); } .lk small { font-size: 13px; color: var(--muted); }
</style>
