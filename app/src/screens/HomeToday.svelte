<script lang="ts">
  import { cap, t as tx, lang, dloc, nf, rt } from "../core/i18n.svelte";
  // The first screen at home: what is for dinner today, the ready sets, and the whole library by dish.
  import Icon from "../ui/Icon.svelte";
  import Button from "../ui/Button.svelte";
  import Dish from "../ui/Dish.svelte";
  import DayDot from "../ui/DayDot.svelte";
  import SetCard from "../ui/SetCard.svelte";
  import ReportProblem from "../ui/ReportProblem.svelte";
  import { R, ROOT, byId, courseCount, dishImg, dishPic } from "../core/catalog";
  import { COURSES } from "../core/constants";
  import { recent, favs } from "../core/kitchen.svelte";
  import { router } from "../core/router.svelte";
  import { minText } from "../core/cardinfo";
  import { cooked as cookedWeeks, eat, home, nextStart, thisWeek, south, toBuy, wk, weekDishes, loadWeek, table } from "../core/weekState.svelte";
  import { plusDays, seasonFew, yearWeeks } from "../core/year";
  import { byMeal, mealWord, sideOf, taskHref, taskText } from "../core/weekText";
  import { dayOf, dayTitle, isOver, iso, mealsOf, offset, plainName, weekTasks, type WeekDish } from "../core/week";
  import { homeTime, loc } from "../core/home";
  import { tonight } from "../core/tonight";
  import { ask as askDish, liked, skipped } from "../core/diary";
  import { diary } from "../core/diary.svelte";
  import Again from "../ui/Again.svelte";
  import { news, NEWS } from "../core/news.svelte";
  import { cloud, answerStats } from "../core/cloud.svelte";
  import { lifeConsent } from "../core/life";
  import { observeSync } from "../core/observe";
  import { tour } from "../core/tour.svelte";
  import { guest, syncList } from "../core/slist.svelte";
  home.load().catch(() => {});
  // a list ticked from two phones: ask what the other one bought, so "left to buy" is true
  if (wk.v.sh) syncList("week"); const sent = guest.v && guest.v.id !== wk.v.sh?.id && Date.now() - guest.v.at < 14 * 864e5; if (sent) syncList("guest");
  const sentLeft = $derived(guest.v ? guest.v.l.length + guest.v.own.length - guest.v.done.length : 0);
  const now = new Date();
  const weekday = cap(now.toLocaleDateString(dloc(), { weekday: "long" })), date = now.toLocaleDateString(dloc(), { day: "numeric", month: "long" });
  const late = now.getHours() >= 15;
  const w = $derived(wk.v), off = $derived(offset(w.start));
  const live = $derived(w.items.length > 0 && !isOver(w));
  let L = $state.raw<WeekDish[]>([]);
  $effect(() => { void JSON.stringify(wk.v.items); void lang.v; let on = true; loadWeek().then((x) => { if (on) L = x; }).catch(() => {}); return () => { on = false; }; });
  const tasks = $derived(live ? weekTasks(L, w.people).filter((t) => t.day === off).sort(byMeal(w, late)) : []);
  const next = $derived.by(() => { void home.d; return live ? weekDishes().flatMap(({ r, days }) => mealsOf(r, days).filter((m) => m.day > off).map((m) => ({ r, day: m.day, l: w.items.some((k) => k.id === r.id && k.l?.includes(m.day)) }))).filter((x) => !x.r.home?.c).sort((a, b) => a.day - b.day || Number(b.l) - Number(a.l)).slice(0, 7) : []; });
  const sessionN = $derived(tasks.filter((t) => t.kind === "cook" && t.r.home).length);
  const got = $derived(new Set(w.done));
  // before the cooking day: what is still to buy; after the last evening: time for the next set
  const left = $derived.by(() => { void JSON.stringify(w.items); void home.d; return live && off <= 0 ? toBuy().left : 0; });
  const plan = $derived.by(() => { void JSON.stringify(w.items); void home.d; return weekDishes().filter((x) => x.r.home).length > 1; });
  const cookDay = $derived(dayOf(w.start, 0).toLocaleDateString(dloc(), { weekday: "long" }));
  const cooked = $derived(tasks.some((t) => t.kind === "cook" && t.r.home) && tasks.every((t) => t.kind !== "cook" || got.has(t.k)));
  function tick(k: string) { w.done = got.has(k) ? w.done.filter((x) => x !== k) : [...w.done, k]; wk.save(); }
  const weeks = $derived(home.d ? yearWeeks(home.d, plusDays(nextStart(), 1), south.v, table()) : []), year = $derived(weeks.length ? weeks[0] : undefined);
  const when = $derived(thisWeek(nextStart()) ? "This week" : "Next week");
  let q = $state("");
  const go = (e: Event) => { e.preventDefault(); router.go("#recipes" + (q.trim() ? "?q=" + encodeURIComponent(q.trim()) : "")); };
  const tiles = COURSES.map((c, i) => [i, courseCount(i)] as [number, number]).filter(([i, n]) => n > 0 && i <= 9 && i !== 7).slice(0, 9);
  // a dish with a home version opens as the home version, with its own drawing
  const rec = $derived(recent.v.map((id) => byId.get(id)).filter((r) => !!r).slice(0, 4).map((r) => ({ r, h: home.d?.r[r.id] })));
  // dinner for today without a plan: other dishes every day, without the ones this kitchen did not like
  const quick = $derived(home.d ? tonight(home.d, eat.v, Math.floor((Date.now() - now.getTimezoneOffset() * 6e4) / 864e5), 6, skipped(diary.v)) : []);
  const good = $derived(home.d ? liked(diary.v).filter((id) => home.d!.r[id]).slice(0, 8) : []);
  // cooked in the last days and not answered yet: one question, one tap
  const how = $derived.by(() => { const id = askDish(diary.v, iso(now)); return id ? { id, n: home.d?.r[id]?.n || home.bySlug(id)?.dish.n || (byId.get(id) ? ([rt(byId.get(id)!), rt(byId.get(id)!)] as [string, string]) : undefined) } : null; });
  let first = ""; try { first = localStorage.getItem("bb-first") || ""; if (!first) localStorage.setItem("bb-first", iso(now)); } catch {}
  const day2 = !!first && first < iso(now);
  const ask = $derived(!how && !cloud.a.asked && !cloud.a.stats && !tour.on && recent.v.length > 0);
  // the set of this week and two from the weeks after it, so in December there is no "Hot days, no oven". The third fills the row on a wide screen.
  const few = $derived(seasonFew(weeks.slice(0, 8).map((x) => x.s), Math.floor(Date.now() / 864e5)));
</script>
<div class="page">
  <div class="mast"><p class="dt">{date}</p><h1>{weekday}</h1>
    <form onsubmit={go} role="search"><label class="sq"><Icon name="search" size={18} /><input type="search" bind:value={q} enterkeyhint="search" placeholder="{tx('Search')} {nf(R.length)} {tx('recipes')}" autocomplete="off" aria-label={tx("Search recipes")} /></label></form></div>

  <section class="ticket hang tk" class:wide={next.length > 0} aria-label={tx("Today")}><div class="mn">
    {#if live && tasks.length}
      {#if sessionN > 1 && !cooked}<div class="big"><b>{tx("Today you cook")}</b><p>{tasks.filter((t) => t.kind === "cook").map((t) => plainName(t.r)[0]).join(", ")}</p><Button kind="pri" icon="flame" href="#session">{tx("Cook minute by minute")}</Button>{#if left}<a class="al" href="#week?v=2">{tx("Shopping list")}: {left} {tx("left to buy")}</a>{/if}</div>
      {:else if cooked}<div class="big"><b>{tx("The week is cooked")}</b><p>{tx("Pack it, write the day on every box, and you are free until dinner.")}</p><Button href="#week">{tx("Boxes and labels")}</Button></div>
      {:else if tasks.every((t) => t.kind === "warm" || t.kind === "thaw")}<div class="big"><b>{tx(dayTitle(tasks, got, late))}</b></div>{/if}
      <ul>{#each tasks as t (t.k)}{#if !(sessionN > 1 && t.kind === "cook" && t.r.home)}{@const sd = t.kind === "warm" ? sideOf(home.d, w, t.r.id) : null}{@const mw = t.kind === "warm" ? mealWord(w, t) : ""}<li class:got={got.has(t.k)}><button class="ck" aria-pressed={got.has(t.k)} aria-label="{tx('Done')}: {plainName(t.r)[0]}" onclick={() => tick(t.k)}><i>{#if got.has(t.k)}<Icon name="check" size={16} />{/if}</i></button><div><a href={taskHref(t)}><b>{plainName(t.r)[0]}</b><small>{mw ? cap(mw) + ". " : ""}{taskText(t)}</small></a>{#if sd}<a class="sd" href="#h-{sd.k}?p={t.n}">+ {loc(sd.n, lang.v)}<small>{minText(homeTime(sd).total)}</small></a>{/if}</div><Dish kind={dishPic(t.r)} art={t.r.home?.art || ""} size={76} /></li>{/if}{/each}</ul>
      {#if left && !cooked && sessionN < 2 && tasks.some((t) => t.kind === "cook" && !got.has(t.k))}<a class="al" href="#week?v=2">{tx("Shopping list")}: {left} {tx("left to buy")}</a>{/if}
    {:else if live && off < 0 && left}<div class="big"><b>{tx("Buy the food")}</b><p>{tx("You cook on")} {cookDay}. {left} {tx("left to buy")}.</p><Button kind="pri" href="#week?v=2">{tx("Shopping list")}</Button></div>
    {:else if live && off < 0}<div class="big"><b>{tx("Everything is bought")}</b><p>{tx("You cook on")} {cookDay}. {#if plan}{tx("See what goes on the stove first.")}{/if}</p><Button kind="pri" href={plan ? "#session" : "#week"}>{tx(plan ? "See the cooking plan" : "Open my week")}</Button></div>
    {:else if live && next.length}<div class="big"><b>{tx("Nothing planned today")}</b><p>{tx("The next dinner is below.")}</p><Button href="#week">{tx("Open my week")}</Button></div>
    {:else if year && (w.items.length || cookedWeeks().n)}<div class="big"><small>{tx("This week is over")}. {tx(when)}:</small><b>{loc(year.s.n, lang.v)}</b><p>{cap(year.f.r.map((id) => loc(home.d!.r[id].n, lang.v)).join(", "))}</p><div class="two"><Button kind="pri" href="#set-{year.s.id}">{tx("Open the set")}</Button><Button href="#sets">{tx("Another set")}</Button></div></div>
    {:else}<div class="big hi">{#if few[0]}<span class="ph3" aria-hidden="true">{#each few[0].r.slice(0, 3) as id (id)}<img src="{ROOT}img/dish/{home.d!.r[id].art}.webp" alt="" width="112" height="112" />{/each}</span>{/if}<b>{tx("Cook once, eat all week")}</b><p>{tx("Pick three dishes, cook them in one go and have dinner ready for five evenings.")}</p><Button kind="pri" href="#sets">{tx("Choose a set")}</Button></div>{/if}</div>
    {#if next.length}<div class="nx">{#each next as x (x.r.id + x.day)}<a href="#week" title={plainName(x.r)[0]}><DayDot date={dayOf(w.start, x.day)} /><span>{plainName(x.r)[0]}</span>{#if x.l}<small>{tx("lunch")}</small>{/if}</a>{/each}</div>{/if}
  </section>

  {#if how?.n && !tour.on}<section class="nw hw"><p><b>{loc(how.n, lang.v)}</b> {tx("Would you cook it again?")}</p><Again id={how.id} name={loc(how.n, lang.v)} /></section>{/if}
  {#if news.show && !wk.v.set && day2 && !tour.on && !ask}<section class="nw"><p><b>{tx(NEWS[0].items[0][0])}</b> {tx(NEWS[0].items[0][1])}</p><Button small onclick={() => news.done()}>{tx("Got it")}</Button></section>{/if}
  {#if ask}<section class="nw ask"><p><b>{tx("Help make Toquebook better?")}</b> {tx("Send anonymous counts of which screens and tools you open. No account, device or person id. You can change it in Settings.")}</p><div class="acts"><Button small kind="pri" onclick={() => { answerStats(true); observeSync(); lifeConsent(); }}>{tx("Yes, send")}</Button><Button small onclick={() => answerStats(false)}>{tx("No, thanks")}</Button></div></section>{/if}

  {#if sent && guest.v}<section class="sec"><a class="ln" href="#list-{guest.v.id}"><Icon name="tab-order" size={20} /><span><b>{tx("Shared list")}</b><small>{sentLeft > 0 ? sentLeft + " " + tx("left to buy") : tx("Everything is in the basket")}</small></span><Icon name="fwd" size={16} /></a></section>{/if}

  {#snippet row(ids: string[], d: NonNullable<typeof home.d>)}<div class="sw">{#each ids as id (id)}{@const h = d.r[id]}<a href="#h-{h.k}"><img src="{ROOT}img/dish/{h.art}.webp" alt="" width="112" height="112" loading="lazy" decoding="async" /><b>{loc(h.n, lang.v)}</b><small>{minText(homeTime(h).total)}</small></a>{/each}</div>{/snippet}
  {#if home.d && quick.length}<section class="sec"><div class="sec-h"><h2>{tx("Dinner in 45 minutes")}</h2><a href="#dinners">{tx("All dishes")}</a></div>{@render row(quick, home.d)}</section>{/if}
  {#if home.d && good.length > 1}<section class="sec"><div class="sec-h"><h2>{tx("Worth cooking again")}</h2><a href="#diary">{tx("Cooking diary")}</a></div>{@render row(good, home.d)}</section>{:else if diary.v.length}<section class="sec"><a class="ln" href="#diary"><Icon name="flame" size={20} /><span><b>{tx("Cooking diary")}</b><small>{tx("What you cooked, when, and whether to cook it again")}</small></span><Icon name="fwd" size={16} /></a></section>{/if}

  {#if home.d && few.length}{@const d = home.d}<section class="sec"><div class="sec-h"><h2>{tx("Ready sets")}</h2><a href="#sets">{tx("All sets")}</a></div><div class="gr">{#each few as s (s.id)}<SetCard {s} {d} />{/each}</div></section>{/if}

  {#if year}<section class="sec yl"><a class="ln" href="#year"><Icon name="week" size={20} /><span><b>{tx("52 weeks of dinners")}</b><small>{tx(when)}: {loc(year.s.n, lang.v)}</small></span><i class="num" aria-label="{cookedWeeks().n} {tx('of 52 weeks cooked')}">{cookedWeeks().n}/52</i><Icon name="fwd" size={16} /></a></section>{/if}

  {#if home.ready}<section class="sec"><div class="sec-h"><h2>{tx("Every recipe")}</h2><a href="#recipes">{tx("All recipes")}</a></div>
    <div class="cat">{#each tiles as [i, n] (i)}<a href="#d-{COURSES[i][1]}"><img src={dishImg(COURSES[i][2])} alt="" width="96" height="96" loading="lazy" /><b>{tx(COURSES[i][0])}</b><small>{nf(n)}</small></a>{/each}</div>
    <a class="ln" href="#recipes-have"><Icon name="kitchen" size={20} /><span><b>{tx("What can I cook?")}</b><small>{tx("Name what is in the fridge and see the recipes that use it")}</small></span><Icon name="fwd" size={16} /></a>
    {#if favs.v.length}<a class="ln" href="#recipes-fav"><Icon name="star" size={20} /><span><b>{tx("Favourites")}</b><small>{favs.v.length}</small></span><Icon name="fwd" size={16} /></a>{/if}
  </section>

  {#if rec.length}<section class="sec"><div class="sec-h"><h2>{tx("Recently opened")}</h2></div>
    <div class="rl">{#each rec as { r, h } (r.id)}<a class="ln" href={h ? "#h-" + h.k : "#r-" + r.id}><Dish kind={dishPic(r)} art={h?.art || ""} size={48} /><span><b>{h ? loc(h.n, lang.v) : plainName(r)[0]}</b><small>{h ? minText(homeTime(h).total) + ", " + h.nu[3] + " kcal" : r.kcal ? r.kcal + " kcal" : ""}</small></span><Icon name="fwd" size={16} /></a>{/each}</div></section>{/if}

  <section class="sec more"><a class="ln" href="#learn"><Icon name="cap" size={20} /><span><b>{tx("Learn to cook")}</b><small>{tx("Short lessons on knives, heat, sauces and doughs")}</small></span><Icon name="fwd" size={16} /></a>
    <a class="ln" href="#kitchen"><Icon name="tab-order" size={20} /><span><b>{tx("Cooking for a crowd")}</b><small>{tx("Guests, order list, prep plan and labels for an event")}</small></span><Icon name="fwd" size={16} /></a></section>
  <section class="sec"><ReportProblem from="today" card /></section>{/if}
</div>
<style>
  .dt { color: var(--muted); font-size: 15px; font-weight: 500; } form { margin-top: 8px; }
  .sq { display: flex; align-items: center; gap: 10px; height: 50px; padding: 0 16px; border-radius: var(--r-c); } .sq input { flex: 1; min-width: 0; border: 0; background: transparent; font-size: 16px; outline: none; }
  .tk { padding: 38px 20px 22px; } .tk, .mn { display: grid; gap: 18px; } .big { display: grid; gap: 8px; justify-items: start; } .big b { font: 800 30px/1 var(--f-mark); letter-spacing: -.01em; } .big p { font-size: 16px; max-width: 44ch; } .big > small { font-size: 15px; color: var(--ink-2); } .two { display: flex; flex-wrap: wrap; gap: 10px; } .big :global(.btn) { margin-top: 6px; max-width: 100%; min-height: 50px; font-size: 16px; }
  /* the first card a new cook sees: what the week looks like on the plate */
  .ph3 { display: flex; gap: 6px; min-height: 92px; margin: -10px 0 2px -6px; } .ph3 img { width: 92px; height: 92px; object-fit: contain; filter: var(--dish-f); }
  @media (min-width: 700px) { .hi { grid-template-columns: minmax(0, 1fr) auto; column-gap: 24px; } .hi > * { grid-column: 1; } .hi .ph3 { grid-column: 2; grid-row: 1 / 4; align-self: center; margin: 0; } .ph3 img { width: 104px; height: 104px; } }
  ul { list-style: none; margin: 0; padding: 0; } li { display: flex; gap: 6px; box-shadow: inset 0 -1px 0 var(--line); } li > :global(.dish) { align-self: center; } .got :global(.dish) { opacity: .45; } li > div { flex: 1; min-width: 0; padding: 12px 0; } li a { display: grid; gap: 2px; color: inherit; } li .sd { display: inline-block; padding: 9px 0; font-size: 15.5px; line-height: 1.35; font-weight: 600; } li .sd small { display: inline; margin-left: 8px; white-space: nowrap; font-weight: 400; } .al { min-height: 40px; display: inline-flex; align-items: center; color: inherit; font-size: 15px; font-weight: 600; text-decoration: underline; text-underline-offset: 3px; } li b { font: 600 18px/1.25 var(--f-display); } li small { font-size: 14.5px; line-height: 1.45; color: var(--muted); }
  .ck { flex: none; width: 44px; min-height: 48px; margin-left: -8px; border: 0; background: none; display: grid; place-items: center; align-content: start; padding-top: 11px; } .ck i { width: 26px; height: 26px; border-radius: 4px; display: grid; place-items: center; box-shadow: inset 0 0 0 2px var(--ink); color: #fff; } .got .ck i { background: var(--ok); box-shadow: none; } .got b { color: var(--muted); text-decoration: line-through; }
  .nx { display: grid; gap: 8px; } .nx a { display: flex; align-items: center; gap: 12px; color: var(--ink); font-size: 15.5px; min-height: 36px; } .nx small { margin-left: auto; color: var(--muted); font-size: 13px; }
  .nw { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px 16px; margin-top: 20px; font-size: 14.5px; color: var(--ink-2); } .nw p { flex: 1 1 240px; } .nw b { color: var(--ink); }
  /* a row to swipe: the next card always shows a slice of itself */
  .sw { display: flex; gap: 10px; margin: 0 -20px; padding: 2px 20px 4px; overflow-x: auto; scroll-snap-type: x proximity; scroll-padding-left: 20px; scrollbar-width: none; } .sw::-webkit-scrollbar { display: none; }
  .sw a { flex: 0 0 152px; display: grid; align-content: start; gap: 3px; padding: 12px 12px 14px; border-radius: var(--r); background: var(--raised); box-shadow: var(--sh-1); color: var(--ink); scroll-snap-align: start; } .sw img { width: 112px; height: 112px; object-fit: contain; margin: 0 auto 6px; filter: var(--dish-f); } .sw b { font: 600 15.5px/1.22 var(--f-display); } .sw small { font-size: 13px; color: var(--muted); } .sw a:active { transform: scale(.985); }
  .hw { display: grid; } .gr { display: grid; gap: 12px; grid-template-columns: repeat(auto-fill, minmax(min(100%, 310px), 1fr)); } @media (max-width: 993px) { .gr > :global(:nth-child(3)) { display: none; } }
  .cat { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 18px 8px; margin-bottom: 18px; } .cat a { display: grid; justify-items: center; text-align: center; color: var(--ink); } .cat img { width: 88px; height: 88px; object-fit: contain; filter: var(--dish-f); } .cat b { font: 600 14.5px/1.2 var(--f-display); } .cat small { font-size: 13px; color: var(--muted); }
  @media (max-width: 699px) { :global(html.bigtext) .cat { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  @media (min-width: 700px) { .sw a { flex: 1 0 152px; } .cat { grid-template-columns: repeat(9, minmax(0, 1fr)); } .rl { display: grid; grid-template-columns: 1fr 1fr; gap: 0 28px; } .tk { max-width: 720px; } } @media (min-width: 981px) { .tk.wide { max-width: none; grid-template-columns: minmax(0, 7fr) minmax(0, 5fr); gap: 40px; align-items: start; } .wide .nx { gap: 4px; } }
  .yl i { font-style: normal; font-size: 15px; font-weight: 600; }
  .ln { display: flex; align-items: center; gap: 14px; padding: 12px 2px; color: var(--ink); box-shadow: inset 0 -1px 0 var(--line); } .ln:first-child, .cat + .ln { box-shadow: inset 0 1px 0 var(--line), inset 0 -1px 0 var(--line); } .ln span:not(:global(.dish)) { flex: 1; min-width: 0; display: grid; } .ln b { font: 600 16px/1.25 var(--f-display); } .ln small { font-size: 13.5px; color: var(--muted); } .ln > :global(svg:last-child) { color: var(--muted); }
</style>
