<script lang="ts">
  import { t as tx, lang, dloc, cap } from "../core/i18n.svelte";
  // 52 weeks of dinners: every week of the year has its set. The week you cook for next is on top, one tap puts it into My week.
  import Icon from "../ui/Icon.svelte";
  import Button from "../ui/Button.svelte";
  import CookDay from "../ui/CookDay.svelte";
  import EatBar from "../ui/EatBar.svelte";
  import Seg from "../ui/Seg.svelte";
  import { ROOT } from "../core/catalog";
  import { minText } from "../core/cardinfo";
  import { cooked, home, nextStart, south, useSet, wk, table } from "../core/weekState.svelte";
  import { loc, session } from "../core/home";
  import { dayOf, isOver } from "../core/week";
  import { plusDays, yearWeeks, type YearWeek } from "../core/year";
  import { router } from "../core/router.svelte";
  home.load().catch(() => {});
  const live = $derived(wk.v.items.length > 0 && !isOver(wk.v));
  // a week planned for the cooking day ahead stays on top until it is cooked
  let start = $state(nextStart());
  const rows = $derived(home.d ? yearWeeks(home.d, plusDays(start, 1), south.v, table()) : []);
  const top = $derived(rows[0]);
  const months = $derived.by(() => { const m: { k: string; name: string; rows: YearWeek[] }[] = []; for (const r of rows.slice(1)) { const k = r.mon.slice(0, 7); if (m[m.length - 1]?.k !== k) m.push({ k, name: cap(dayOf(r.mon, 0).toLocaleDateString(dloc(), { month: "long" })) + (k.endsWith("-01") ? " " + k.slice(0, 4) : ""), rows: [] }); m[m.length - 1].rows.push(r); } return m; });
  const day = (d: string, n: number, month: "short" | "long" = "short") => dayOf(d, n).toLocaleDateString(dloc(), { day: "numeric", month }).replace(".", "");
  // "4–10 Jan", "28 Dec – 3 Jan", in the US "Jan 4 – 10"
  const span = (d: string, month: "short" | "long" = "short") => { const f = new Intl.DateTimeFormat(dloc(), { day: "numeric", month }) as Intl.DateTimeFormat & { formatRange?: (a: Date, b: Date) => string }; return f.formatRange && d.slice(0, 4) === plusDays(d, 6).slice(0, 4) ? f.formatRange(dayOf(d, 0), dayOf(d, 6)).replace(/\./g, "") : `${day(d, 0, month)} – ${day(d, 6, month)}`; };
  const mine = (r: YearWeek) => live && wk.v.set === r.s.id;
  const names = (r: YearWeek) => cap(r.f.r.map((id) => loc(home.d!.r[id].n, lang.v)).join(", "));
  // a week with dishes in it is not thrown away on one tap
  let arm = $state("");
  function put(r: YearWeek) {
    if (mine(r)) { router.go("#week"); return; }
    if (live && arm !== r.mon) { arm = r.mon; setTimeout(() => { if (arm === r.mon) arm = ""; }, 4000); return; }
    useSet(r.s, wk.v.people, r.f.r, r === top ? start : undefined); router.go("#week");
  }
  const jump = (k: string) => { const e = document.getElementById("m" + k); e?.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); e?.querySelector("h2")?.focus({ preventScroll: true }); };
</script>
<div class="page">
  <div class="mast"><a class="bk" href="#week"><Icon name="back" size={16} />{tx("My week")}</a><h1>{tx("52 weeks of dinners")}</h1>
    {#if !cooked().n}<p class="note">{tx("Every week of the year has its own set, with the food of its season.")}</p>{/if}
    <div class="yr"><div class="tk52" aria-hidden="true">{#each { length: 52 } as _, i (i)}<i class:on={i < cooked().n}></i>{/each}</div>{#if cooked().n}<p><b class="num">{cooked().n}</b> {tx("of 52 weeks cooked")}</p>{/if}</div></div>
  {#if home.d && top}{@const d = home.d}{@const S = session(top.f.r.map((id) => d.r[id]))}
    <section class="ticket hang tk" aria-label={span(top.mon)}>
      <p class="when"><b>{span(top.mon, "long")}</b>{#if top.why}<small class="why">{loc(top.why, lang.v)}</small>{/if}</p>
      <a class="set" href="#set-{top.s.id}"><span class="im" aria-hidden="true">{#each top.f.r as id (id)}<img src="{ROOT}img/dish/{d.r[id].art}.webp" alt="" width="112" height="112" />{/each}</span>
        <b>{loc(top.s.n, lang.v)}</b><span>{names(top)}</span><small><span class="nobr">{minText(S.total)}</span>, {tx("hands-on")} <span class="nobr">{minText(S.hands)}</span></small></a>
      {#if !mine(top)}<CookDay bind:start />{/if}
      <Button kind="pri" onclick={() => put(top)}>{tx(mine(top) ? "Open my week" : arm === top.mon ? "Replace the week you have" : "Put into my week")}</Button>
      {#if live && !mine(top)}<p class="has">{tx("Your week has other dishes now.")} <a href="#week">{tx("Open my week")}</a></p>{/if}
    </section>
    <div class="eb"><EatBar /></div>
    <nav class="mo" aria-label={tx("Months")}>{#each months as m (m.k)}<button onclick={() => jump(m.k)}>{cap(dayOf(m.k + "-15", 0).toLocaleDateString(dloc(), { month: "short" }).replace(".", ""))}</button>{/each}</nav>
    {#each months as m (m.k)}<section class="mt" id="m{m.k}"><h2 tabindex="-1">{m.name}</h2>
      <ul>{#each m.rows as r (r.mon)}{@const was = cooked().last.get(r.s.id)}<li class:arm={arm === r.mon}><img class="pi" src="{ROOT}img/dish/{d.r[r.f.r[0]].art}.webp" alt="" width="64" height="64" loading="lazy" decoding="async" /><a href="#set-{r.s.id}"><small class="dt num">{span(r.mon)}</small><b>{loc(r.s.n, lang.v)}</b><span>{names(r)}</span>
          {#if r.why}<small class="why">{loc(r.why, lang.v)}</small>{/if}{#if was}<small class="ok"><Icon name="check" size={13} />{tx("Cooked on")} {day(was, 0, "long")}</small>{/if}{#if r.f.out.length}<small class="ok">{tx("Changed for you")}: {r.f.out.map(([, b]) => loc(d.r[b].n, lang.v)).join(", ")}</small>{/if}</a>
        <button class:in={mine(r)} onclick={() => put(r)} aria-label="{tx(mine(r) ? 'Open my week' : arm === r.mon ? 'Replace the week you have' : 'Put into my week')}: {loc(r.s.n, lang.v)}">{#if arm === r.mon}{tx("Replace the week you have")}{:else}<Icon name={mine(r) ? "check" : "plus"} size={20} />{/if}</button></li>{/each}</ul></section>{/each}
    <section class="hs"><p>{tx("Where you live, winter is in")}</p><Seg options={["January", "July"]} value={south.v ? 1 : 0} onchange={(i: number) => south.set(i === 1)} /></section>
  {/if}
</div>
<style>
  .yr { display: grid; gap: 8px; margin-top: 8px; max-width: 520px; } .yr p { font-size: 15px; } .yr b { font-size: 17px; }
  .tk52 { display: grid; grid-template-columns: repeat(52, minmax(0, 1fr)); gap: 2px; } .tk52 i { height: 14px; border-radius: 1px; background: var(--fr-ink); opacity: .22; } .tk52 i:nth-child(13n + 1) { height: 18px; margin-top: -4px; } .tk52 .on { opacity: 1; }
  .tk { padding: 24px 20px 22px; display: grid; gap: 11px; max-width: 720px; } .when { display: grid; gap: 2px; } .when b { font: 600 18px/1.25 var(--f-display); } .when small { font-size: 14.5px; } .when .why { color: inherit; }
  .set { display: grid; gap: 5px; color: inherit; } .im { display: flex; gap: 8px; margin-bottom: 4px; } .im img { width: 26%; max-width: 84px; height: auto; aspect-ratio: 1; object-fit: contain; } .set > b { font: 800 30px/1 var(--f-mark); letter-spacing: -.01em; } .set > span { font-size: 16px; line-height: 1.4; } .set small { font-size: 14.5px; }
  .tk :global(.btn) { justify-self: start; min-height: 50px; font-size: 16px; } .has { font-size: 14.5px; } .has a { display: inline-block; padding: 10px 0; color: inherit; font-weight: 600; text-decoration: underline; text-underline-offset: 3px; }
  .eb { margin-top: 22px; } .mo { display: flex; gap: 6px; margin: 20px -16px 8px; padding: 0 16px; overflow-x: auto; scrollbar-width: none; } .mo button { flex: none; min-width: 48px; min-height: 44px; padding: 0 12px; border: 0; border-radius: var(--r-c); background: var(--surface); box-shadow: inset 0 0 0 1px var(--line); color: var(--ink); font-size: 14.5px; font-weight: 500; }
  .mt { padding-top: 22px; scroll-margin-top: 56px; } h2 { font-size: 24px; outline: none; margin-bottom: 4px; } ul { list-style: none; margin: 0; padding: 0; }
  li { display: flex; align-items: center; gap: 12px; box-shadow: inset 0 -1px 0 var(--line); } li a { flex: 1; min-width: 0; display: grid; gap: 2px; padding: 13px 0; color: var(--ink); } li b { font: 600 18px/1.25 var(--f-display); } li span { font-size: 14.5px; line-height: 1.4; color: var(--ink-2); } li small { font-size: 13.5px; color: var(--muted); } .why { color: var(--ink); font-weight: 600; } .ok { display: flex; align-items: center; gap: 4px; color: var(--ok); }
  .pi { flex: none; width: 64px; height: 64px; object-fit: contain; filter: var(--dish-f); }
  li button { flex: none; width: 48px; min-height: 48px; display: grid; place-items: center; border: 0; border-radius: var(--r-c); background: var(--sunk); color: var(--ink); font-size: 14.5px; font-weight: 600; } .arm button { width: auto; max-width: 42%; padding: 6px 12px; } .in { background: var(--ok); color: var(--on-ok, #fff); }
  .hs { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px 20px; margin-top: 28px; font-size: 15px; }
  @media (min-width: 700px) { .tk { max-width: none; } .set { position: relative; padding-right: 380px; } .im { position: absolute; right: 0; top: 50%; transform: translateY(-50%); margin: 0; } .im img { width: 112px; max-width: none; } }
  @media (min-width: 981px) { .mt { display: grid; grid-template-columns: 170px minmax(0, 1fr); gap: 24px; } .mt h2 { margin-top: 12px; } }
</style>
