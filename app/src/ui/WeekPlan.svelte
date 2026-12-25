<script lang="ts">
  import { t as tx, lang, dloc, cap } from "../core/i18n.svelte";
  // The week from top to bottom: buy, cook, then every evening. The next thing to do is the white ticket; the rest stays short until its day comes.
  import Icon from "./Icon.svelte";
  import Button from "./Button.svelte";
  import DayDot from "./DayDot.svelte";
  import { ROOT } from "../core/catalog";
  import { minText } from "../core/cardinfo";
  import { withF } from "../core/region";
  import { haptic, toast } from "../core/ui.svelte";
  import { cloud } from "../core/cloud.svelte";
  import { reminderSupport, weekRemindersOn } from "../core/remind";
  import { makePdf } from "../core/files";
  import { weekLabelsPdf } from "../core/pdfs";
  import { homeTime, loc, session } from "../core/home";
  import { home, toBuy, wk } from "../core/weekState.svelte";
  import { DAYS, boxes, dayOf, isOver, mealsOf, offset, plainName, weekTasks, type WeekDish, type WeekTask } from "../core/week";
  import { byMeal, mealWord, por, sideOf, taskHref, taskText, weekday } from "../core/weekText";
  let { L, onshop }: { L: WeekDish[]; onshop: () => void } = $props();
  const w = $derived(wk.v), off = $derived(offset(w.start)), got = $derived(new Set(w.done));
  const tasks = $derived(weekTasks(L, w.people));
  const days = $derived([-2, -1, ...DAYS].map((d) => ({ d, T: tasks.filter((t) => t.day === d).sort(byMeal(w)) })).filter((x) => x.T.length));
  const past = $derived(days.filter((x) => x.d < off && x.d !== act)), ahead = $derived(days.filter((x) => x.d >= off || x.d === act));
  const buy = $derived.by(() => { void JSON.stringify(w.items); void home.d; return toBuy(); });
  const cooks = $derived(tasks.filter((t) => t.kind === "cook" && t.r.home && t.day === 0));
  const S = $derived(session(cooks.map((t) => t.r.home!)));
  const cooked = $derived(cooks.length > 0 && cooks.every((t) => got.has(t.k)));
  /** The day with the next job: "shop" before the cooking day while something is not bought. */
  const act = $derived<"shop" | number>(off <= 0 && buy.left > 0 && !cooked ? "shop" : off < 0 ? (days[0]?.d ?? 0) : days.find((x) => x.d >= off && x.T.some((t) => !got.has(t.k)))?.d ?? 99);
  function tick(ks: string[]) { haptic(8); const s = new Set(w.done), on = ks.every((k) => s.has(k)); for (const k of ks) if (on) s.delete(k); else s.add(k); w.done = [...s]; wk.save(); }
  const from = (t: WeekTask) => { const how = mealsOf(t.r, L.find((x) => x.r.id === t.r.id)?.days || []).find((m) => m.day === t.day)?.how; return tx(how === "freezer" ? "from the freezer, thawed overnight" : "from the fridge"); };
  const sup = reminderSupport();
  async function remind(e: Event) {
    const el = e.target as HTMLInputElement, on = el.checked, ok = await weekRemindersOn(on);
    if (!ok) { el.checked = false; toast.show(tx(sup === "push" ? "Allow notifications for this site in the browser, then try again" : "Could not set reminders here")); }
    else if (on) toast.show(tx("Reminders are set"));
  }
  const box = $derived(boxes(L, w.people));
  const date = (d: number) => dayOf(w.start, d).toLocaleDateString(dloc(), { day: "numeric", month: "long" });
  const boxText = (b: { fridge: number; freezer: number }) => [b.fridge ? b.fridge + " " + tx("in the fridge") : "", b.freezer ? b.freezer + " " + tx("in the freezer") : ""].filter(Boolean).join(", ");
</script>
{#snippet one({ d, T }: { d: number; T: WeekTask[] })}{@const open = d === act}{@const pots = d === 0 && cooks.length > 1}
  <section class="pd" class:ticket={open} class:done={T.every((t) => got.has(t.k))}>
    <div class="h"><DayDot date={dayOf(w.start, d)} size={40} /><h2>{cap(weekday(w.start, d))}<small>{date(d)}{d === off ? ", " + tx("today") : ""}</small></h2></div>
    {#if pots}<p class="pl">{cooks.length} {tx("dishes")}, <span class="nobr">{minText(S.total)}</span>, {tx("hands-on")} <span class="nobr">{minText(S.hands)}</span></p>{#if !cooked}<Button kind={open ? "pri" : "line"} icon="flame" href="#session">{tx("Cook minute by minute")}</Button>{/if}{/if}
    <ul>{#each T as t (t.k)}{@const sd = t.kind === "warm" || t.kind === "cook" && t.day > 0 ? sideOf(home.d, w, t.r.id) : null}{@const mw = t.kind === "warm" ? mealWord(w, t) : ""}
      <li class:got={got.has(t.k)}><button class="ck" aria-pressed={got.has(t.k)} aria-label="{tx('Done')}: {plainName(t.r)[0]}" onclick={() => tick([t.k])}><i>{#if got.has(t.k)}<Icon name="check" size={16} />{/if}</i></button>
        <div><a href={taskHref(t)}><b>{plainName(t.r)[0]}</b><small>{#if t.kind === "warm" && t.r.home}{mw ? cap(mw) + ", " : ""}{from(t)}{#if open && d >= off && !t.r.home.c}. {taskText(t)}{/if}{:else}{taskText(t)}{/if}</small>{#if t.box && d >= off}<small>{tx("Boxes")}: {boxText(t.box)}</small>{/if}</a>
        {#if sd && t.kind === "warm"}<a class="sd" href="#h-{sd.k}?p={t.n}">+ {loc(sd.n, lang.v)}<small>{minText(homeTime(sd).total)}</small></a>{/if}</div>
        {#if t.r.home && t.kind !== "thaw"}<img src="{ROOT}img/dish/{t.r.home.art}.webp" alt="" width="56" height="56" loading="lazy" decoding="async" />{:else if t.kind === "thaw"}<span class="ic"><Icon name="snow" size={20} /></span>{/if}</li>{/each}</ul>
  </section>
{/snippet}
<div class="duo"><div>
{#if past.length}<details class="old"><summary>{tx("Earlier this week")}<Icon name="fwd" size={16} /></summary>{#each past as x (x.d)}{@render one(x)}{/each}</details>{/if}
{#if buy.n && !cooked && off <= 0}<section class="pd" class:ticket={act === "shop"} class:done={!buy.left}><div class="h"><span class="ic"><Icon name={buy.left ? "tab-order" : "check"} size={20} /></span><h2>{tx("Buy the food")}<small>{buy.left ? (off < 0 ? tx("before") + " " + weekday(w.start, 0) : tx("today")) + ", " + buy.left + " " + tx(buy.left === 1 ? "product" : "products") : tx("everything is bought")}</small></h2>{#if act !== "shop"}<button class="mini" onclick={onshop}>{tx("List")}</button>{/if}</div>
  {#if act === "shop"}<Button kind="pri" onclick={onshop}>{tx("Shopping list")}</Button>{/if}</section>{/if}
{#each ahead as x (x.d)}{@render one(x)}{/each}
</div><div>
{#if !isOver(w) && (sup === "app" || sup === "push")}<label class="rm"><span><b>{tx("Remind me")}</b><small>{tx("To buy the day before, to cook, and to move the next box from the freezer to the fridge")}</small></span><input type="checkbox" role="switch" checked={cloud.a.rem.on && cloud.a.rem.week !== false} onchange={remind} /></label>{/if}
{#if box.length && !isOver(w)}<section class="card bxs"><h2>{tx("Boxes to label")}</h2><p class="note">{tx("Cool within 2 hours, then pack")}.</p>
  <ul class="bx">{#each box as b (b.r.id + b.day)}<li><DayDot date={dayOf(w.start, b.day)} /><span><b>{plainName(b.r)[0]}</b><small>{tx(b.how === "fridge" ? "Fridge" : "Freezer")}, {por(b.n)}</small></span></li>{/each}</ul>
  <Button icon="tool-label" onclick={() => makePdf("Labels_My_week.pdf", () => weekLabelsPdf(box, w.start))}>{tx("Print labels")}</Button></section>{/if}
<p class="note">{tx("Times come from the storage note on each card, with a home limit: cooked dishes 3 days, fish 2 days, dishes with rice 1 day. Keep the fridge at 5 °C or colder. If food looks or smells wrong, throw it away.")}</p>
{#each L as { r, d } (r.id)}{#if d?.st}<p class="note sto"><b>{plainName(r)[0]}:</b> {withF(d.st)}</p>{/if}{/each}
</div></div>
<style>
  .pd { padding: 14px 4px 10px; max-width: 720px; box-shadow: inset 0 -1px 0 var(--line); } .pd.ticket { margin: 6px 0 18px; padding: 18px 18px 14px; box-shadow: var(--sh-t); } .old { max-width: 720px; box-shadow: inset 0 -1px 0 var(--line); } summary { display: flex; align-items: center; min-height: 48px; padding: 0 4px; font-size: 15px; font-weight: 600; color: var(--muted); cursor: pointer; justify-content: space-between; list-style: none; } summary :global(svg) { transform: rotate(90deg); } .old[open] summary :global(svg) { transform: rotate(-90deg); }
  .h { display: flex; align-items: center; gap: 12px; } h2 { flex: 1; font: 700 19px/1.15 var(--f-display); } h2 small { display: block; margin-top: 2px; font: 500 13.5px/1.3 var(--f-body); color: var(--muted); } .ticket h2 { font: 800 26px/1 var(--f-mark); }
  .ic { flex: none; width: 40px; height: 40px; display: grid; place-items: center; border-radius: 3px; background: var(--sunk); color: var(--ink); } .done > .h .ic { background: var(--ok); color: var(--surface); }
  .pl { margin: 10px 0 0; font-size: 15px; } .pd > :global(.btn) { margin-top: 12px; min-height: 50px; } .pd.ticket > :global(.btn) { width: 100%; font-size: 16.5px; }
  ul { list-style: none; margin: 4px 0 0; padding: 0; } li { display: flex; align-items: center; gap: 6px; } li + li { box-shadow: inset 0 1px 0 var(--hair); } li > div { flex: 1; min-width: 0; padding: 8px 0; } a { display: grid; gap: 2px; color: inherit; } b { font: 600 16.5px/1.25 var(--f-display); } small { font-size: 14px; line-height: 1.45; color: var(--muted); } li img { flex: none; object-fit: contain; filter: var(--dish-f); } .ticket li img { filter: none; }
  .ck { flex: none; align-self: stretch; width: 46px; min-height: 48px; margin-left: -6px; border: 0; background: none; color: inherit; display: grid; place-items: center; } .ck i { width: 26px; height: 26px; border-radius: 4px; display: grid; place-items: center; box-shadow: inset 0 0 0 1.5px var(--muted); color: #fff; } .got .ck i { background: var(--ok); box-shadow: none; } .got b { color: var(--muted); text-decoration: line-through; }
  .sd { display: inline-block; padding: 9px 0; font-size: 15px; line-height: 1.35; font-weight: 600; } .sd small { display: inline; margin-left: 8px; font-weight: 400; white-space: nowrap; }
  .rm { display: flex; align-items: center; gap: 16px; max-width: 720px; margin: 22px 0; padding: 0 4px; } .rm span { flex: 1; } .rm b { font-size: 16px; } .rm small { display: block; margin-top: 2px; font-size: 14px; line-height: 1.4; color: var(--muted); } .rm input { width: 24px; height: 24px; accent-color: var(--ink); }
  .mini { min-height: 44px; padding: 0 16px; border: 0; border-radius: var(--r-c); background: var(--sunk); color: var(--ink); font-size: 14.5px; font-weight: 600; }
  .bxs { padding: 18px 20px; margin: 28px 0 18px; max-width: 720px; } .bxs h2 { font-size: 21px; } .bx { margin: 8px 0 14px; } .bx li { gap: 12px; padding: 9px 0; } .bx span { min-width: 0; display: grid; } .sto { margin-top: 6px; } @media (min-width: 981px) { .rm { margin-top: 14px; } .bxs { margin-top: 0; } }
</style>
