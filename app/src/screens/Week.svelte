<script lang="ts">
  import { cap, t as tx, tp, dloc, lang } from "../core/i18n.svelte";
  // My week: put any recipe into the week, cook once, eat for days. Dishes and their evenings, the plan by day, one shopping list.
  import Icon from "../ui/Icon.svelte";
  import Button from "../ui/Button.svelte";
  import Dish from "../ui/Dish.svelte";
  import Seg from "../ui/Seg.svelte";
  import Stepper from "../ui/Stepper.svelte";
  import AddDish from "../ui/AddDish.svelte";
  import { R, D, type Recipe } from "../core/catalog";
  import { tally } from "../core/kitchen.svelte";
  import { fmtQU, por as porEn } from "../core/util";
  import { withF } from "../core/region";
  import { minText } from "../core/cardinfo";
  import { toast, copyText, shareText } from "../core/ui.svelte";
  import { makePdf } from "../core/files";
  import { weekLabelsPdf } from "../core/pdfs";
  import DayDot from "../ui/DayDot.svelte";
  import SetCard from "../ui/SetCard.svelte";
  import { router } from "../core/router.svelte";
  import { BASE, buyText, fill, loc, shopping } from "../core/home";
  import { wk, inWeek, toggleWeek, weekDishes, loadWeek, blankWeek, home, setHome } from "../core/weekState.svelte";
  import { DAYS, boxes, dayOf, keepHours, mealsOf, offset, plainName, reach, weekKit, weekTasks, type WeekDish, type WeekTask } from "../core/week";
  const por = (n: number) => tp(porEn(n));
  const w = $derived(wk.v);
  home.load().catch(() => {});
  // #week?v=1 opens the plan, v=2 the shopping list; the tabs change it from there
  let view = $derived(Math.min(2, Number(router.route.q.get("v")) || 0));
  let L = $state.raw<WeekDish[] | null>(null);
  $effect(() => { void JSON.stringify(wk.v.items); void lang.v; let live = true; loadWeek().then((x) => { if (live) L = x; }); return () => { live = false; }; });
  const list = $derived.by(() => { void JSON.stringify(w.items); return weekDishes(); });
  const wd = (off: number, long = false) => cap(dayOf(w.start, off).toLocaleDateString(dloc(), long ? { weekday: "long", day: "numeric", month: "long" } : { weekday: "short" }));
  const tasks = $derived(L ? weekTasks(L, w.people) : []);
  const days = $derived([-2, -1, ...DAYS].map((d) => ({ d, tasks: tasks.filter((t) => t.day === d) })).filter((x) => x.tasks.length));
  const today = $derived(offset(w.start));
  const box = $derived(boxes(list, w.people));
  const shop = $derived(tally(list.filter((x) => !x.r.home).map(({ r, days }) => ({ r, p: days.length * w.people }))));
  // home recipes: their own shopping lines (whole cans and onions), in the same shop sections
  const hs = $derived(shopping(list.filter((x) => x.r.home).map(({ r, days }) => ({ dish: r.home!, p: days.length * w.people }))));
  interface Buy { k: string; n: string; a: string }
  const secs = $derived(D.sections.map((_, i): Buy[] => [...(hs.secs[i] || []).map((e) => ({ k: "h:" + e.k, n: lang.v === "es" ? e.es : e.en, a: buyText(e, lang.v) })), ...(shop.secs[i] || []).map((it) => ({ k: "b:" + it.name, n: it.name, a: fmtQU(it.q, it.unit).join(" ") }))]));
  const nBuy = $derived(secs.reduce((a, x) => a + x.length, 0));
  const lunch = (t: WeekTask) => !!w.items.find((x) => x.id === t.r.id)?.l?.includes(t.day);
  const cooks = (T: WeekTask[]) => T.filter((t) => t.kind === "cook" && t.r.home).length;
  const href = (r: Recipe, n: number) => (r.home ? `#h-${r.home.k}?p=${n}` : `#r-${r.id}?p=${n}`);
  const got = $derived(new Set(w.done));
  function tick(k: string) { w.done = got.has(k) ? w.done.filter((x) => x !== k) : [...w.done, k]; wk.save(); }
  function day(id: string, d: number) {
    const it = w.items.find((x) => x.id === id); if (!it) return;
    if (it.days.includes(d)) { if (it.days.length === 1) return toast.show(tx("Keep at least one evening, or remove the dish")); it.days = it.days.filter((x) => x !== d); }
    else it.days = [...it.days, d].sort((a, b) => a - b);
    wk.save();
  }
  function remove(r: Recipe) { toggleWeek(r.id); toast.show(tx("Removed from my week")); }
  function add(r: Recipe) { if (!inWeek(r.id)) { toggleWeek(r.id); toast.show(tx("Added to my week")); } }
  let arm = $state(false);
  function fresh() { if (!arm) { arm = true; setTimeout(() => (arm = false), 3000); return; } arm = false; wk.set(blankWeek(w.people)); view = 0; }

  const nDays = (h: number) => { const n = Math.floor(h / 24); return n + " " + tx(n === 1 ? "day" : "days"); };
  /** One line under a recipe: what it means for the week. */
  function fit(r: Recipe) {
    const [m, , fz] = r.w, h = keepHours(r);
    return m === 2 ? tx("Cook ahead") + (h >= 24 ? " · " + tx("keeps") + " " + nDays(h) : "") + (fz ? " · " + tx("freezes") : "") : m === 1 ? tx("Parts ahead, finish that evening") : tx("Cook that evening");
  }
  /** "Sun: cook. Mon, Tue: from the fridge." */
  const HOW = { cook: "cook", fridge: "from the fridge", freezer: "from the freezer", finish: "finish and serve" } as const;
  function story(r: Recipe, dd: number[]) {
    const M = mealsOf(r, dd), out: [string, string][] = [], ahead = new Set(M.filter((m) => m.how !== "cook").map((m) => m.made));
    for (const made of [...ahead].sort((a, b) => a - b)) if (!M.some((m) => m.day === made && m.how === "cook")) out.push([wd(made), tx(r.w[0] === 1 ? "make the parts" : "cook")]);
    for (const how of ["cook", "fridge", "freezer", "finish"] as const) { const x = M.filter((m) => m.how === how); if (x.length) out.push([x.map((m) => wd(m.day)).join(", "), tx(HOW[how])]); }
    return out.map(([a, b]) => a + ": " + b).join(". ") + ".";
  }
  const twice = (r: Recipe, dd: number[]) => r.w[0] === 2 && new Set(mealsOf(r, dd).map((m) => m.made)).size > 1;

  // ideas: whole dishes that keep, no special equipment, a real dinner, and only products many cards use (easy to buy); six at a time
  const common = (() => { const n = new Map<number, number>(); for (const r of R) for (const [pi] of r.lines) n.set(pi, (n.get(pi) || 0) + 1); return n; })();
  const pool = $derived(R.filter((r) => r.w[0] === 2 && (r.w[1] >= 48 || r.w[2]) && !r.w[3] && (r.tg[0] === 4 || r.tg[0] === 3) && r.kcal >= 250 && r.kcal <= 900 && !r.mine && r.lines.length > 4 && r.lines.every(([pi]) => (common.get(pi) || 0) >= 30)));
  let seed = $state(Math.floor(Date.now() / 864e5));
  const ideas = $derived.by(() => { const n = pool.length; if (!n) return []; const s = new Set<Recipe>(); for (let i = 0; s.size < Math.min(6, n) && i < 60; i++) { const r = pool[(seed * 7919 + i * 1427) % n]; if (!inWeek(r.id)) s.add(r); } return [...s]; });

  function what(t: WeekTask) {
    const parts = t.what.join(", ");
    switch (t.kind) {
      case "start": return tx("Start early") + (parts ? ": " + parts : "") + " · " + minText(t.min);
      case "thaw": return tx("Move from the freezer to the fridge to thaw");
      case "ahead": return tx("Make ahead") + ": " + parts;
      case "cook": return tx("Cook") + " · " + por(t.n) + (t.min >= 10 ? " · ≈ " + minText(t.min) : "");
      case "finish": return tx("Finish and serve") + " · " + por(t.n);
      default: if (t.r.home) return (lunch(t) ? tx("Lunch") + ". " : "") + withF(fill(loc(t.r.home.e, lang.v), t.n / BASE, lang.v));
        return tx("Ready. If you serve it hot, reheat to 75 °C all through") + " · " + por(t.n);
    }
  }
  function boxText(b: { fridge: number; freezer: number }) {
    return tx("Cool within 2 hours, then pack") + ": " + [b.fridge ? b.fridge + " " + tx("in the fridge") : "", b.freezer ? b.freezer + " " + tx("in the freezer") : ""].filter(Boolean).join(", ");
  }
  function shopText() {
    let t = tx("Shopping list") + " · " + tx("My week") + "\n";
    secs.forEach((x, i) => { if (x.length) t += "\n" + D.sections[i].toUpperCase() + "\n" + x.map((it) => it.n + " — " + it.a).join("\n") + "\n"; });
    if (hs.home.length) t += "\n" + tx("Check at home") + ": " + hs.home.map((e) => (lang.v === "es" ? e.es : e.en)).join(", ") + "\n";
    return t + "\n" + list.map(({ r, days }) => "- " + plainName(r)[0] + " (" + por(days.length * w.people) + ")").join("\n");
  }
</script>
<div class="page">
  <div class="mast"><h1>{tx("My week")}</h1>
    <div class="set"><div class="tf"><span>{tx("People")}</span><Stepper min={1} max={12} label="People" bind:value={() => w.people, (v) => { w.people = v; wk.save(); }} /></div>
    <label class="tf"><span>{tx("Cooking day")}</span><input type="date" value={w.start} onchange={(e) => { const v = (e.target as HTMLInputElement).value; if (v) { w.start = v; w.done = []; wk.save(); } }} /></label></div>
  </div>
  {#if list.length}<div class="segw"><Seg options={["Dishes", "Plan", "Shopping"]} value={view} onchange={(i) => (view = i)} /></div>{/if}

  {#if view === 0 || !list.length}
    {#if !list.length && home.d}{@const d = home.d}<section class="first"><div class="sec-h"><h2>{tx("Start with a ready set")}</h2><a href="#sets">{tx("All sets")}</a></div><div class="gr">{#each d.sets.slice(0, 4) as s (s.id)}<SetCard {s} {d} />{/each}</div><h2 class="own">{tx("Or add your own dishes")}</h2></section>{/if}
    <AddDish to={{ add, has: inWeek, title: (r) => plainName(r)[0], note: fit, ph: "Any recipe: type a name" }} />
    <div class="lines">{#each list as { r, days } (r.id)}{@const [n1, n2] = plainName(r)}{@const kit = weekKit(r)}
      <div class="ln card">
        <div class="lt"><Dish kind={r.ty[1]} art={r.home?.art} size={56} /><a href={href(r, days.length * w.people)}><b>{n1}</b>{#if n2}<small>{n2}</small>{/if}</a>
          <button class="x" aria-label="{tx('Remove')} {n1}" onclick={() => remove(r)}><Icon name="close" size={16} /></button></div>
        <div class="dd" role="group" aria-label={tx("Evenings")}>{#each DAYS as d (d)}<button aria-pressed={days.includes(d)} class:dk={[2, 6].includes(dayOf(w.start, d).getDay())} style:--c="var(--d{dayOf(w.start, d).getDay()})" onclick={() => day(r.id, d)}>{wd(d)}</button>{/each}</div>
        <p class="st">{story(r, days)}</p>
        {#if home.d?.r[r.id]}<button class="sw" onclick={() => setHome(r.id, !r.home)}>{tx(r.home ? "Use the professional card" : "Use the plain home recipe")}</button>{/if}
        {#if twice(r, days)}<p class="note">{tx("It keeps")} {reach(r) ? nDays(keepHours(r)) : tx("only in the freezer")}: {tx("later evenings need a second batch.")}</p>{/if}
        {#if kit.length}<p class="note">{tx("The method uses")}: {kit.map((k) => tx(k)).join(", ")}</p>{/if}
      </div>{/each}</div>
    {#if list.length}<div class="acts nw"><Button href="#sets">{tx("Ready sets")}</Button><Button onclick={fresh}>{tx(arm ? "Tap again to clear" : "New week")}</Button></div>{/if}
    <section class="sec"><div class="sec-h"><h2>{tx("Dishes that keep")}</h2><button class="mini" onclick={() => (seed += 1)}><Icon name="shuffle" size={15} />{tx("More ideas")}</button></div>
      {#if !list.length}<p class="note lead">{tx("Pick a dish and the evenings. Toquebook cooks it ahead when the card says it keeps, and leaves the rest for that evening.")}</p>{/if}
      <div class="list group">{#each ideas as r (r.id)}<div class="idr"><a href="#r-{r.id}"><Dish kind={r.ty[1]} size={40} /><span><b>{plainName(r)[0]}</b><small>{fit(r)}</small></span></a><button aria-label="{tx('Add')} {plainName(r)[0]}" onclick={() => add(r)}><Icon name="plus" size={18} /></button></div>{/each}</div>
    </section>
  {:else if view === 1}
    {#if !L}<div class="skel"></div>{/if}
    {#each days as { d, tasks: T } (d)}
      <section class="card pd" class:now={d === today}><h2><DayDot date={dayOf(w.start, d)} />{wd(d, true)}</h2>{#if d === 0 && cooks(T) > 1}<div class="ses"><p>{tx("One plan for all the pots: what to start, what waits, when the oven goes on.")}</p><Button kind="pri" icon="flame" href="#session">{tx("Cook minute by minute")}</Button></div>{:else if d === 0}<small class="muted">{tx("Cooking day: start with the first dish, it takes longest")}</small>{/if}
        <ul>{#each T as t (t.k)}<li class:got={got.has(t.k)}><button aria-pressed={got.has(t.k)} onclick={() => tick(t.k)}><i class="tk" aria-hidden="true"></i><span><b>{plainName(t.r)[0]}</b><small>{what(t)}</small>{#if t.box}<small>{boxText(t.box)}</small>{/if}</span></button>
          {#if t.kind !== "thaw" && t.kind !== "warm"}<a class="mini" href={t.r.home ? href(t.r, t.n) : `#cook-${t.r.id}?p=${t.n}`} aria-label="{tx('Cook')}: {plainName(t.r)[0]}"><Icon name="flame" size={16} />{tx("Steps")}</a>{/if}</li>{/each}</ul>
      </section>
    {/each}
    {#if box.length}<section class="card pd"><h2>{tx("Boxes to label")}</h2>
      <ul class="bx">{#each box as b (b.r.id + b.day)}<li><span><b>{plainName(b.r)[0]}</b><small>{tx(b.how === "fridge" ? "Fridge" : "Freezer")} · {por(b.n)}</small></span><DayDot date={dayOf(w.start, b.day)} /></li>{/each}</ul>
      <Button icon="tool-label" onclick={() => makePdf("Labels_My_week.pdf", () => weekLabelsPdf(box, w.start))}>{tx("Print labels")}</Button></section>{/if}
    <p class="note">{tx("Times come from the storage note on each card, with a home limit: cooked dishes 3 days, fish 2 days, dishes with rice 1 day. Keep the fridge at 5 °C or colder. If food looks or smells wrong, throw it away.")}</p>
    {#each list as { r } (r.id)}{@const d = L?.find((x) => x.r === r)?.d}{#if d?.st}<p class="note sto"><b>{plainName(r)[0]}:</b> {withF(d.st)}</p>{/if}{/each}
  {:else}
    <section class="ticket paper shop"><div class="th"><div><p class="eyebrow">{tx("Shopping list")}</p><h2>{tx("My week")}</h2><p class="note">{w.people} {tx(w.people === 1 ? "person" : "people")} · {list.reduce((a, x) => a + x.days.length, 0)} {tx("dinners and dishes")} · {nBuy} {tx(nBuy === 1 ? "product" : "products")}</p></div>
      <div class="ta"><Button small icon="copy" onclick={() => copyText(shopText(), "Order list copied")}>{tx("Copy")}</Button><Button small icon="share" onclick={() => shareText(tx("Shopping list"), shopText())}>{tx("Share")}</Button></div></div>
      {#each secs as x, i (i)}{#if x.length}<h3>{tx(D.sections[i])}</h3><ul>{#each x as it (it.k)}<li class:got={got.has(it.k)}><button aria-pressed={got.has(it.k)} onclick={() => tick(it.k)}><i class="tk" aria-hidden="true"></i><span>{it.n}</span><b class="num">{it.a}</b></button></li>{/each}</ul>{/if}{/each}
      {#if hs.home.length}<h3>{tx("Check at home")}</h3><p class="hm">{hs.home.map((e) => (lang.v === "es" ? e.es : e.en)).join(", ")}</p>{/if}
      {#each list.filter((x) => x.r.home?.d) as { r } (r.id)}<p class="note">{tx("To serve with")} {plainName(r)[0]}: {loc(r.home!.d, lang.v)}</p>{/each}
      {#if shop.miss.length}<p class="note">{tx("Not counted (no product data yet):")} {shop.miss.join(", ")}</p>{/if}
    </section>
  {/if}
</div>
<style>
  .set { display: grid; grid-template-columns: auto minmax(0, 190px); gap: 16px; align-items: end; justify-content: start; margin-top: 8px; --sunk: var(--fr-2); --raised: var(--fr); --sh-1: 0 0 0 0; color-scheme: dark; }
  .first { margin-bottom: 14px; } .gr { display: grid; gap: 12px; grid-template-columns: repeat(auto-fill, minmax(min(100%, 310px), 1fr)); } .own { margin: 30px 0 0; }
  .nw { margin-top: 16px; } .sw { justify-self: start; border: 0; background: none; padding: 6px 0; color: var(--accent); font-size: 14px; font-weight: 600; } .ses { display: grid; gap: 10px; justify-items: start; padding: 6px 0 10px; } .hm { font-size: 15px; padding: 8px 0; }
  .segw { margin: 0 0 14px; }
  .lines { display: grid; gap: 12px; } @media (min-width: 800px) { .lines { grid-template-columns: 1fr 1fr; align-items: start; } }
  .ln { padding: 14px; display: grid; gap: 10px; min-width: 0; }
  .lt { display: flex; align-items: center; gap: 12px; min-width: 0; } .lt a { flex: 1; min-width: 0; display: grid; color: var(--ink); } .lt b { font: 600 16px/1.25 var(--f-display); } .lt small { font-size: 12.5px; color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .x { flex: none; width: 44px; height: 44px; margin: -6px -8px -6px 0; border: 0; border-radius: var(--r-c); background: none; color: var(--muted); display: grid; place-items: center; }
  .dd { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 4px; }
  .dd button { min-height: 44px; padding: 0; border: 0; border-radius: var(--r-c); background: var(--sunk); color: var(--ink-2); font-size: 13px; font-weight: 600; transition: background .2s, color .2s; }
  .dd button[aria-pressed="true"] { background: var(--c); color: #fff; box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .2); } .dd .dk[aria-pressed="true"] { color: #1A1C1F; }
  .st { font-size: 14px; color: var(--ink); line-height: 1.45; }
  .mini { display: inline-flex; align-items: center; gap: 6px; min-height: 44px; padding: 0 14px; border: 0; border-radius: var(--r-c); background: var(--sunk); color: var(--ink); font-size: 13.5px; font-weight: 600; flex: none; }
  .lead { margin: 0 0 12px; }
  .idr { display: flex; align-items: center; gap: 6px; padding: 6px 8px 6px 14px; } .idr a { flex: 1; min-width: 0; display: flex; align-items: center; gap: 12px; color: var(--ink); min-height: 52px; }
  .idr span { min-width: 0; display: grid; } .idr b { font: 600 15px/1.25 var(--f-display); } .idr small { font-size: 12.5px; color: var(--muted); }
  .idr button { flex: none; width: 44px; height: 44px; border: 0; border-radius: var(--r-c); background: var(--sunk); color: var(--ink); display: grid; place-items: center; }
  .pd { padding: 18px 20px 14px; margin-top: 14px; display: grid; gap: 2px; justify-items: start; } .pd h2 { font-size: 21px; display: flex; align-items: center; gap: 10px; } .pd ul { width: 100%; }
  .now { box-shadow: var(--sh-1), inset 3px 0 0 var(--accent); }
  ul { list-style: none; margin: 6px 0 0; padding: 0; }
  li { display: flex; align-items: center; gap: 8px; min-width: 0; box-shadow: inset 0 -1px 0 var(--hair); } li:last-child { box-shadow: none; }
  li > button { flex: 1; min-width: 0; display: flex; align-items: center; gap: 12px; padding: 11px 0; border: 0; background: transparent; text-align: left; font-size: 15px; color: inherit; }
  li span { flex: 1; min-width: 0; display: grid; gap: 2px; } li span b { font-weight: 600; } li small { font-size: 13px; color: var(--muted); line-height: 1.4; }
  .tk { flex: none; width: 24px; height: 24px; border-radius: 4px; box-shadow: inset 0 0 0 1.5px var(--muted); }
  .got .tk { background: var(--ok); box-shadow: none; } .got span b, .shop .got button { color: var(--muted); text-decoration: line-through; }
  .bx li { padding: 9px 0; } .bx { margin-bottom: 12px; }
  .pd + .note { margin-top: 16px; } .sto { margin-top: 6px; }
  .shop { padding: 18px 20px 20px; } .th { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px; } .ta { display: flex; gap: 8px; }
  .shop h3 { font-size: 16px; margin: 20px 0 0; }
  .shop li b { white-space: nowrap; font-weight: 600; }
  .skel { height: 240px; border-radius: var(--r); background: var(--sunk); }
</style>
