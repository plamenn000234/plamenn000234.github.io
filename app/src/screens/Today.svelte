<script lang="ts" module>
  // read once per app start: away 3+ days, Fuego is asleep on Today and wakes with "Back on the line"
  import { awayDays as _ad } from "../core/fuego.svelte";
  const AWAY = _ad() >= 3;
</script>
<script lang="ts">
  import { cap, t as tx, tf, tp, pn, dloc, rs, rt } from "../core/i18n.svelte";
  import ToolTile from "../ui/ToolTile.svelte";
  import ReportProblem from "../ui/ReportProblem.svelte";
  import Icon from "../ui/Icon.svelte";
  import { LEARN_N } from "../core/learnCount";
  import Dish from "../ui/Dish.svelte";
  import { TOOLS } from "../tools/registry.svelte";
  import { toolFavs, recent, favs, ord, orderTick, compute } from "../core/kitchen.svelte";
  import { byId, D, dishPic } from "../core/catalog";
  import { recipeOfDay } from "../core/daypick";
  import { read, KEYS } from "../core/store.svelte";
  import { timers } from "../core/ui.svelte";
  import { news, NEWS } from "../core/news.svelte";
  import { cloud, answerStats } from "../core/cloud.svelte";
  import { lifeConsent } from "../core/life";
  import { tour } from "../core/tour.svelte";
  import { observeSync } from "../core/observe";
  import { askKeep, kept } from "../core/keep";
  import { backup } from "../core/store.svelte";
  import { saveFile, today as isoToday } from "../core/files";
  import { daysTo, seasonIds } from "../core/seasons";
  import { seasonWhen, whenLabel } from "../core/seasonText";
  import Fuego from "../ui/Fuego.svelte";
  import { fuegoSet } from "../core/fuego.svelte";
  import { activeSeason, hideSeason } from "../core/seasons";
  import { holidayArt } from "../core/cardArt";
  const sea = activeSeason();
  let seaShow = $state(!!sea);
  import { H, dueToday, lim } from "../core/haccp.svelte";
  const nDue = H.v.on ? dueToday().length : 0;
  import { S, low } from "../core/stock.svelte";
  const nLow = S.v.on ? low().length : 0;
  import { wk, weekToday } from "../core/weekState.svelte";
  import { iso, plainName, offset, type WeekTask } from "../core/week";
  // My week at home: today's jobs from the plan
  let wt = $state.raw<WeekTask[]>([]);
  $effect(() => { void JSON.stringify(wk.v); weekToday().then((x) => (wt = x?.tasks || [])).catch(() => {}); });
  const WK = { start: "Start early", thaw: "Move to the fridge to thaw", ahead: "Make the parts ahead", cook: "Cook", finish: "Finish and serve", warm: "Ready in the fridge" } as const;
  const wkOn = $derived(wk.v.items.length > 0 && offset(wk.v.start) <= 6);
  import { shiftTasks, coolDue } from "../core/shift";
  import { DAY_NAME, hrsText } from "../core/plan";
  import { fmtG } from "../core/util";
  let shift = $state<Awaited<ReturnType<typeof shiftTasks>>>(null);
  $effect(() => { void JSON.stringify(ord.v); shiftTasks().then((x) => (shift = x)).catch(() => {}); });
  const cools = coolDue();
  const hhmm = (t: number) => new Date(t).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  import { role, TOOLS_FOR } from "../core/role";
  const rl = role();
  const DEFAULT = rl ? TOOLS_FOR[rl] : ["yield", "salt", "cost", "doneness"];
  const pinned = $derived((toolFavs.v.length ? toolFavs.v : DEFAULT).map((id) => TOOLS.find((t) => t.id === id)).filter(Boolean));
  const rec = $derived(recent.v.map((id) => byId.get(id)).filter(Boolean).slice(0, 5));
  const nFav = $derived(favs.v.length);
  const o = $derived(ord.v);
  const items = $derived(o.lines.length ? compute().count : 0);
  const now = new Date();
  const dateStr = now.toLocaleDateString(dloc(), { weekday: "long", day: "numeric", month: "long" });
  // the head reads like the top of a kitchen ticket: date line in mono, the day as the title (deep analysis 10.12 item 9)
  const weekday = cap(now.toLocaleDateString(dloc(), { weekday: "long" }));
  const week = ((d) => { const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const dn = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - dn); const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1)); return Math.ceil(((+t - +y0) / 864e5 + 1) / 7); })(now);
  const dayLine = now.toLocaleDateString(dloc(), { day: "numeric", month: "long" }) + " · " + tx("week") + " " + week;
  const fr = recipeOfDay();
  const lp = read<any>(KEYS.learn, { done: {} });
  const lessonsDone = Object.keys(lp.done || {}).length;
  // the usage-count question waits for the second day, so the first visit shows one clear thing (local key, not synced)
  const today = iso(now);
  // Fuego's burner follows today's order list: a small service burns low, a big one (80+ guests) at full flame
  const heat = $derived(o.lines.length && o.date === today ? ((p) => (p < 30 ? 1 : p < 80 ? 2 : 3))(Number(o.pax) || 0) : 2);
  let first = today; try { first = localStorage.getItem("bb-first") || ""; if (!first) { localStorage.setItem("bb-first", today); first = today; } } catch {}
  const day2 = first < today;
  let keepShow = $state(askKeep(cloud.signed, first));
  function keepFile() { kept(); keepShow = false; saveFile("Toquebook_Backup_" + isoToday() + ".json", JSON.stringify(backup(), null, 1)); }
  let newsOpen = $state(false);
  import { toast } from "../core/ui.svelte";
  import { installWay, install, installAsked, installDone, onInstallable } from "../core/install";
  let way = $state(installWay());
  $effect(() => onInstallable(() => (way = installWay())));
  let instShow = $state(day2 && !installAsked());
  // asked on the first day (Plamen 09.12), but one thing at a time: after the welcome tour and after the first opened card,
  // so a new cook sees the tour, then the library, then this question, not all three at once (analysis 14.12, item 6)
  const statsAsk = $derived(!cloud.a.asked && !cloud.a.stats && !tour.on && recent.v.length > 0);
  async function doInstall() { const ok = await install(); installDone(); instShow = false; if (ok) toast.show(tx("Toquebook is on your home screen")); }
  const last = $derived(rec[0]);
  // one line under the greeting with what matters right now (frontend-design 09.12): checks due, today's guests, running timers
  const status = $derived([
    nDue ? nDue + " " + tx(nDue > 1 ? "temperature checks due" : "temperature check due") : "",
    o.lines.length && o.date === today ? (Number(o.pax) || 0) + " " + tx("guests today") : "",
    timers.list.length ? timers.list.length + " " + tx(timers.list.length > 1 ? "timers running" : "timer running") : "",
  ].filter(Boolean).join(", "));
</script>
<div class="page">
  <div class="mast"><div class="hl"><p class="dt">{dayLine}</p><h1 aria-label={dateStr}>{weekday}</h1>{#if status}<p class="now">{status}</p>{/if}</div>{#if fuegoSet.v.on}<span class="fz"><Fuego size={52} sleepy asleep={AWAY} mood={nDue || nLow ? 1 : 0} {heat} /></span>{/if}</div>

  <div class="cols"><div class="c1">
  <section class="hero ticket hang" aria-label={tx("Today's shift")}>
    <div class="ht">{#if o.lines.length}<p class="eyebrow">{tx("Current order")}</p>{/if}
      <h2>{o.lines.length ? tx(o.name || "Order") : tx("Start an order")}</h2>
      {#if o.lines.length}<p class="hs">{o.pax} {tx(Number(o.pax) === 1 ? "guest" : "guests")}{o.date ? " · " + new Date(o.date + "T12:00").toLocaleDateString(dloc(), { weekday: "long", day: "numeric", month: "long" }) : ""}</p>
      {:else}<ol class="how"><li><b>{tx("Pick dishes")}</b><span>{tx("from the library or your own cards")}</span></li><li><b>{tx("Set guests")}</b><span>{tx("every gram follows")}</span></li><li><b>{tx("Get the lists")}</b><span>{tx("supplier list, prep plan, PDF")}</span></li></ol>{/if}</div>
    {#if o.lines.length || timers.list.length || nDue || nLow}<div class="kpis">
      {#if o.lines.length}<a class="kpi press" href="#kitchen"><b class="num">{o.lines.length}</b><small>{tx(o.lines.length === 1 ? "dish" : "dishes")} · {items} {tx(items === 1 ? "product" : "products")}</small></a>{/if}
      {#if timers.list.length}<div class="kpi hot"><b class="num">{timers.list.length}</b><small>{tx(timers.list.length > 1 ? "timers running" : "timer running")}</small></div>{/if}
      {#if nDue}<a class="kpi hot press" href="#haccp"><b class="num">{nDue}</b><small>{tx(nDue > 1 ? "temperature checks due" : "temperature check due")}</small></a>{/if}
      {#if nLow}<a class="kpi press" href="#stock"><b class="num">{nLow}</b><small>{tx("running low")}</small></a>{/if}
    </div>{/if}
    {#if cools.length || shift?.tasks.length || shift?.next}<div class="shift">
      {#each cools as c (c.id)}<a class="sl hot" href="#haccp"><span><b>{c.food}</b><small>{c.first ? tx("Cooling: probe by") : tx("Cooling, 6-hour check by")} {hhmm(c.at)} · {tx("max")} {lim(c.max)}</small></span><Icon name="thermo" size={18} /></a>{/each}
      {#if shift?.tasks.length}{@const open = shift.tasks.filter((x) => !orderTick("d" + x.k, x.g).done)}<p class="sh">{tx(DAY_NAME[shift.day])} · {!open.length ? tx("All done") : open.length < shift.tasks.length ? tf("{0} of {1} tasks left", open.length, shift.tasks.length) : shift.tasks.length + " " + tx(shift.tasks.length === 1 ? "task" : "tasks")}</p>
        {#each open.slice(0, 5) as x (x.k)}<a class="sl" href="#prep"><span><b>{pn(x.dish)}</b><small>{tp(x.what)}{#if hrsText(x.hrs)}{" · " + tx("needs") + " " + hrsText(x.hrs)}{/if}</small></span><b class="num">{fmtG(x.g)}</b></a>{/each}
        {#if open.length > 5}<a class="more" href="#prep">{open.length - 5} {tx("more in the prep plan")}</a>{/if}{/if}
      {#if shift?.next && !shift.tasks.some((x) => !orderTick("d" + x.k, x.g).done)}<a class="more" href="#prep">{tx("Prep starts")} {shift.next.in === 1 ? tx("tomorrow") : new Date(Date.now() + shift.next.in * 864e5).toLocaleDateString(dloc(), { weekday: "long", day: "numeric", month: "long" })}: {shift.next.n} {tx(shift.next.n === 1 ? "task" : "tasks")}</a>{/if}
    </div>{/if}
    <div class="hb"><a class="go press" href="#kitchen">{tx(o.lines.length ? "Open order" : "Pick dishes")}<Icon name="fwd" size={16} /></a>
      {#if o.lines.length}<a class="go2 press" href="#prep">{tx("Prep plan")}</a>{/if}</div>
  </section>
  {#if sea && seaShow && !tour.on}{@const c0 = sea.count.find(([, d]) => daysTo(d) >= 0)}
    <div class="sea sealine card {sea.look}"><a class="go press" href="#season-{sea.id}"><Dish kind="" art={holidayArt(sea.id)} size={56} /><span class="st"><small class="eyebrow">{seasonWhen(sea.eyebrow)}</small><b>{tx(sea.title)}</b><small>{seasonIds(sea).length} {tx("tech cards")}{#if c0}{" · "}{whenLabel(c0[1], c0[0])}{/if}</small></span></a>
      <button class="hide" aria-label={tx("Hide")} onclick={() => { hideSeason(sea.id); seaShow = false; }}><Icon name="close" size={16} /></button></div>{/if}
  {#if news.show && day2 && !tour.on && !keepShow && !statsAsk}<section class="card news" class:open={newsOpen} aria-label={tx("What's new")}>
    <button class="nl" aria-expanded={newsOpen} onclick={() => (newsOpen = !newsOpen)}><span class="pill">{tx("New")}</span><span class="nt">{tx(NEWS[0].items[0][0])}{NEWS[0].items.length > 1 ? " " + tx("and") + " " + (Math.min(3, NEWS[0].items.length) - 1) + " " + tx("more") : ""}</span><span class="chev"><Icon name="fwd" size={16} /></span></button>
    {#if newsOpen}<ul>{#each NEWS[0].items.slice(0, 3) as [t, x, h]}<li><a href={h}><b>{tx(t)}</b><small>{tx(x)}</small></a></li>{/each}</ul>
      <div class="nf"><button class="ok" onclick={() => news.done()}>{tx("Got it")}</button></div>{/if}
  </section>{/if}
  <a class="wkt card press" href="#week"><Icon name="week" size={22} /><span class="wx"><b>{tx("My week")}</b>
    {#if wt.length}{#each wt.slice(0, 3) as x (x.k)}<small><i>{plainName(x.r)[0]}</i> · {tx(WK[x.kind])}</small>{/each}{#if wt.length > 3}<small>+ {wt.length - 3}</small>{/if}
    {:else if wkOn}<small>{wk.v.items.length} {tx(wk.v.items.length === 1 ? "dish" : "dishes")} · {tx("nothing to do today")}</small>
    {:else}<small>{tx("Cook once, eat for days: any recipe fits the plan")}</small>{/if}</span><Icon name="fwd" size={16} /></a>
  {#if keepShow}<section class="card pad ask" aria-label={tx("Keep a copy of your work")}>
    <p><b>{tx("Keep a copy of your work")}</b><small>{tx("Your favourites, orders and recipes are saved only on this device. A new phone or a cleared browser loses them. Sign in for a cloud copy, or save a backup file.")}</small></p>
    <div class="aa"><button class="ok" onclick={keepFile}>{tx("Save a backup")}</button><a class="btn2" href="#account" onclick={() => { kept(); keepShow = false; }}>{tx("Sign in")}</a><button onclick={() => { kept(); keepShow = false; }}>{tx("Later")}</button></div>
  </section>{/if}
  {#if !keepShow && statsAsk}<section class="card pad ask" aria-label={tx("Help improve Toquebook")}>
    <p><b>{tx("Help make Toquebook better?")}</b><small>{tx("Send anonymous counts of which screens and tools you open. No account, device or person id. You can change it in Settings.")}</small></p>
    <div class="aa"><button class="ok" onclick={() => { answerStats(true); observeSync(); lifeConsent(); }}>{tx("Yes, send")}</button><button onclick={() => answerStats(false)}>{tx("No, thanks")}</button></div>
  </section>{/if}
  {#if instShow && way && !keepShow && !statsAsk}<section class="card pad ask inst" aria-label={tx("Put Toquebook on your home screen")}>
    <p><b>{tx("Put Toquebook on your home screen")}</b>
      {#if way === "ios"}<small>{tx("Opens full screen like an app and works offline. In Safari tap")} <span class="shr" aria-label={tx("Share")}><Icon name="share" size={14} /></span> {tx("Share, then “Add to Home Screen”.")}</small>
      {:else}<small>{tx("Opens full screen like an app and works offline. No store, no account.")}</small>{/if}</p>
    <div class="aa">{#if way === "prompt"}<button class="ok" onclick={doInstall}>{tx("Install")}</button>{/if}<button onclick={() => { installDone(); instShow = false; }}>{way === "ios" ? tx("Got it") : tx("Later")}</button></div>
  </section>{/if}

  </div><div class="c2">
  <section class="sec">
    <div class="sec-h"><h2>{tx(toolFavs.v.length ? "Your tools" : "Tools")}</h2><a href="#tools">{tx("All tools")}</a></div>
    <div class="grid tools">{#each pinned as t (t!.id)}<ToolTile t={t!} compact />{/each}</div>
    {#if !toolFavs.v.length}<p class="note hint">{tx("Pin the tools you use most: open a tool and tap “Pin to Today”.")}</p>{/if}
  </section>

  {#if last || lessonsDone}<section class="sec"><div class="sec-h"><h2>{tx("Continue")}</h2></div>
    <div class="list group cont">
      {#if last}<a class="cr" href="#r-{last.id}"><Dish kind={dishPic(last)} size={44} /><span><b>{last.t}</b><small>{tx("Last opened ·")} {tx(D.folders[last.f][0])}</small></span><Icon name="fwd" size={16} /></a>{/if}
      {#if lessonsDone}<a class="cr" href="#learn"><span class="ci"><Icon name="cap" size={22} /></span><span><b>{tx("Learn")}</b><small>{lessonsDone} {tx("of")} {LEARN_N.lessons} {tx("lessons done")}</small></span><Icon name="fwd" size={16} /></a>{/if}
    </div></section>{/if}

  {#if rec.length > 1}
    <section class="sec"><div class="sec-h"><h2>{tx("Recently opened")}</h2><a href="#recipes">{tx("Recipes")}</a></div>
      <div class="car">{#each rec as r (r!.id)}<a class="rc card press" href="#r-{r!.id}"><Dish kind={dishPic(r!)} size={88} /><b>{rt(r!)}</b><small>{tx(D.folders[r!.f][0])}</small></a>{/each}</div></section>
  {/if}

  <section class="sec two">
    {#if fr}<a class="feat card press" href="#r-{fr.id}"><Dish kind={dishPic(fr)} size={104} /><span><small class="eyebrow">{tx("Recipe of the day")}</small><b>{rt(fr)}</b><small>{rs(fr) || tx(D.folders[fr.f][0])}</small></span></a>{/if}
    {#if !lessonsDone}<a class="feat card press" href="#learn"><span class="fi"><Icon name="cap" size={34} /></span><span><small class="eyebrow">{tx("Learn")}</small><b>{LEARN_N.mods} {tx("modules")}, {LEARN_N.lessons} {tx("lessons")}</b><small>{tx("Card of the day, tests and certificates")}</small></span></a>{/if}
    {#if nFav}<a class="feat card press" href="#recipes-fav"><span class="fi"><Icon name="star" size={30} /></span><span><small class="eyebrow">{tx("Favourites")}</small><b>{nFav} {tx("saved recipe")}{nFav === 1 ? "" : "s"}</b></span></a>{/if}
  </section>
  <section class="sec"><ReportProblem from="today" card /></section>
  </div></div>
</div>
<style>
  /* computer and tablet landscape: the shift on the left, tools and recipes on the right (frontend-design 09.12) */
  @media (min-width: 1000px) { .cols { display: grid; grid-template-columns: minmax(0, 7fr) minmax(0, 5fr); gap: 28px; align-items: start; } .c2 > .sec:first-child { margin-top: 0; } .c2 .two { grid-template-columns: minmax(0, 1fr); } }
  .sealine { display: flex; align-items: center; gap: 4px; margin: 18px 0 14px; padding: 4px 6px 4px 4px; box-shadow: var(--sh-1); }
  .sealine a { flex: 1; min-width: 0; display: flex; align-items: center; gap: 12px; padding: 8px 10px; color: var(--ink); border-radius: var(--r); }
  .sealine { background: color-mix(in srgb, var(--accent) 5%, var(--surface)); box-shadow: 0 0 0 1px color-mix(in srgb, var(--accent) 32%, var(--line-2)); }
  .sealine .st { flex: 1; min-width: 0; display: grid; gap: 1px; } .sealine .st b { font-size: 15px; line-height: 1.25; } .sealine .st small { font-size: 12.5px; color: var(--muted); } .sealine .st .eyebrow { color: var(--muted); font-size: 12px; }
  /* the season line is a plain row, not the white hero button (.go): in dark theme the white button made its text unreadable */
  .sealine a.go { justify-self: auto; padding: 8px 10px; border-radius: var(--r); background: none; color: var(--ink); font-size: inherit; font-weight: inherit; }
  .sealine .hide { flex: none; width: 40px; height: 40px; border: 0; border-radius: var(--r-c); background: none; color: var(--muted); display: grid; place-items: center; cursor: pointer; }
  .ask { margin-bottom: 14px;} .ask { display: grid; gap: 10px; box-shadow: var(--sh-1); }
  .ask p { margin: 0; display: grid; gap: 4px; } .ask small { color: var(--muted); line-height: 1.4; }
  .shr { display: inline-grid; place-items: center; vertical-align: -2px; color: var(--accent); }
  .ask .aa { display: flex; gap: 8px; flex-wrap: wrap; }
  .ask button { font: inherit; font-weight: 600; min-height: 44px; padding: 0 16px; border-radius: var(--r-c); border: 1px solid var(--line); background: none; color: var(--ink); cursor: pointer; }
  .ask .btn2 { font-weight: 600; min-height: 44px; padding: 0 16px; border-radius: var(--r-c); border: 1px solid var(--line); color: var(--ink); display: inline-flex; align-items: center; text-decoration: none; }
  .ask button.ok { background: var(--pri); border-color: var(--pri); color: var(--pri-ink); }
  .news { padding: 0; margin-bottom: 14px; box-shadow: var(--sh-1); overflow: hidden; }
  .nl { width: 100%; display: flex; align-items: center; gap: 10px; padding: 12px 14px 12px 16px; border: 0; background: none; text-align: left; color: var(--ink); font-size: 14px; }
  .nl .pill { flex: none; font-size: 12px; font-weight: 700; padding: 3px 9px; border-radius: var(--r-c); background: var(--accent-soft); color: var(--accent); }
  .nl .nt { flex: 1; min-width: 0; font-weight: 500; line-height: 1.35; display: -webkit-box; -webkit-line-clamp: 2; line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  .nl .chev { color: var(--muted); display: grid; transition: transform .25s var(--ease); } .open .nl .chev { transform: rotate(90deg); }
  .nf { display: flex; justify-content: flex-end; padding: 0 16px 14px; }
  .ok { border: 0; border-radius: var(--r-c); padding: 8px 14px; background: var(--pri); color: var(--pri-ink); font-size: 13.5px; font-weight: 600; }
  .news ul { list-style: none; margin: 0; padding: 0 16px 6px 18px; display: grid; gap: 2px; animation: enter .3s var(--ease) both; }
  .news a { display: grid; gap: 2px; padding: 8px 0; color: var(--ink); box-shadow: inset 0 -1px 0 var(--hair); } .news li:last-child a { box-shadow: none; }
  .news b { font: 600 15px var(--f-display); } .news small { font-size: 13px; color: var(--muted); }
  .mast { grid-template-columns: minmax(0, 1fr) auto; align-items: end; } .hl { min-width: 0; display: grid; gap: 6px; } .fz { margin-bottom: -4px; }
  .dt { font-size: 15px; font-weight: 500; color: var(--muted); }
  .now { font-size: 15px; color: var(--ink-2); font-weight: 500; margin-top: 2px; }
  /* the shift is a ticket on the pass, the same paper in both themes */
  .hero { position: relative; display: grid; gap: 18px; padding: 20px 20px 22px; color: var(--hero-ink); }
  .hero { grid-template-columns: minmax(0, 1fr); }
  .hero .eyebrow { color: var(--hero-muted); }
  .hero h2 { font-size: 26px; color: var(--hero-ink); margin-top: 6px; }
  .how { list-style: none; margin: 12px 0 0; padding: 0; counter-reset: h; display: grid; gap: 8px; max-width: 520px; }
  .how li { counter-increment: h; display: grid; grid-template-columns: 26px 1fr; column-gap: 10px; align-items: baseline; font-size: 14.5px; }
  .how li::before { content: counter(h); grid-row: span 2; font: 700 15px var(--f-num); color: var(--hero-muted); }
  .how b { font-weight: 600; color: var(--hero-ink); } .how span { color: var(--hero-muted); font-size: 13px; }
  @media (min-width: 700px) { .how { grid-template-columns: repeat(3, 1fr); max-width: none; } }
  .hs { color: var(--hero-muted); font-size: 14px; margin-top: 6px; max-width: 34ch; }
  .kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(96px, 1fr)); gap: 8px; max-width: 520px; }
  .kpi { display: grid; gap: 2px; padding: 10px 12px; border-radius: var(--r); color: var(--hero-ink); background: color-mix(in srgb, var(--hero-ink) 8%, transparent); border: 1px solid color-mix(in srgb, var(--hero-ink) 12%, transparent); backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px); }
  .kpi b { font: 700 24px/1.1 var(--f-num); letter-spacing: -.04em; } .kpi small { font-size: 12px; color: var(--hero-muted); line-height: 1.3; }
  .kpi.hot b { color: var(--accent); } .kpi:only-child { grid-auto-flow: column; justify-content: start; align-items: baseline; gap: 10px; }
  .hb { display: flex; gap: 8px; flex-wrap: wrap; }
  .shift { position: relative; display: grid; gap: 6px; max-width: 520px; min-width: 0; }
  .sl span small { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .sh { font: 600 12px var(--f-body); color: var(--accent); margin: 4px 0 0; }
  .sl { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 9px 12px; border-radius: var(--r); color: var(--hero-ink); background: color-mix(in srgb, var(--hero-ink) 8%, transparent); backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px); }
  .sl span { display: grid; min-width: 0; } .sl span b { font: 600 14.5px var(--f-display); } .sl small { font-size: 12px; color: var(--hero-muted); }
  .sl > b { font: 600 14px var(--f-num); white-space: nowrap; }
  .sl.hot { background: color-mix(in srgb, var(--accent) 18%, transparent); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--accent) 55%, transparent); } .sl.hot :global(svg) { color: var(--accent); }
  .more { font-size: 13px; color: var(--hero-muted); padding: 2px 4px; }
  .go2 { display: inline-flex; align-items: center; padding: 9px 15px; border-radius: var(--r-c); border: 1px solid color-mix(in srgb, var(--hero-ink) 30%, transparent); color: var(--hero-ink); font-size: 14px; font-weight: 600; }
  .wkt { display: flex; align-items: center; gap: 12px; padding: 12px 14px; margin: 16px 0 14px; color: var(--ink); } .wkt > :global(svg:last-child) { color: var(--muted); flex: none; }
  .wx { flex: 1; min-width: 0; display: grid; gap: 1px; } .wx b { font: 600 16px var(--f-display); } .wx small { font-size: 13px; color: var(--muted); line-height: 1.4; } .wx i { font-style: normal; color: var(--ink); }
  .cont .cr { display: flex; align-items: center; gap: 12px; padding: 12px 14px; color: var(--ink); }
  .cr > span:not(.ci) { flex: 1; min-width: 0; display: grid; } .cr b { font: 600 15px var(--f-display); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } .cr small { font-size: 12.5px; color: var(--muted); }
  .ci { width: 44px; height: 44px; border-radius: 50%; display: grid; place-items: center; background: var(--sunk); color: var(--ink-2); flex: none; }
  .cr > :global(svg:last-child) { color: var(--muted); flex: none; }
  .go { justify-self: start; display: inline-flex; align-items: center; gap: 6px; padding: 10px 16px; border-radius: var(--r-c); background: var(--accent); color: var(--accent-ink); font-size: 15px; font-weight: 600; min-height: 46px; }
  .fi { width: 72px; height: 72px; border-radius: var(--r); background: var(--sunk); display: grid; place-items: center; flex: none; }
  .tools { grid-template-columns: repeat(auto-fill, minmax(min(100%, 160px), 1fr)); gap: 10px; }
  .hint { margin-top: 10px; }
  .car { display: flex; gap: 12px; overflow-x: auto; scrollbar-width: none; margin: 0 calc(-1 * var(--gap)); padding: 4px var(--gap) 12px; scroll-snap-type: x mandatory; }
  .car::-webkit-scrollbar { display: none; }
  .rc { flex: none; width: 168px; display: grid; justify-items: start; gap: 6px; padding: 16px; color: var(--ink); scroll-snap-align: start; }
  .rc :global(.dish) { margin-bottom: 6px; }
  .rc b { font: 600 15px/1.3 var(--f-display); display: -webkit-box; line-clamp: 2; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  .rc small { font-size: 12px; color: var(--muted); }
  .two { display: grid; gap: 12px; grid-template-columns: repeat(auto-fit, minmax(min(100%, 320px), 1fr)); }
  .feat { display: flex; align-items: center; gap: 18px; padding: 18px; color: var(--ink); }
  .feat > span:last-child { display: grid; gap: 4px; min-width: 0; }
  .feat b { font: 600 19px/1.25 var(--f-display); }
  .feat small:not(.eyebrow) { font-size: 13px; color: var(--muted); }
</style>
