<script lang="ts">
  import { t as tx } from "../core/i18n.svelte";
  import TabIcon from "./TabIcon.svelte";
  import { router, type Tab } from "../core/router.svelte";
  import { ord } from "../core/kitchen.svelte";
  import { who } from "../core/who.svelte";
  let { place = "bottom" }: { place?: "top" | "bottom" } = $props();
  // the top bar shows on wide screens, the bottom one on the rest: only the visible one animates its icons
  const mq = matchMedia("(min-width: 981px)");
  let wide = $state(mq.matches);
  $effect(() => { const f = () => (wide = mq.matches); mq.addEventListener?.("change", f); return () => mq.removeEventListener?.("change", f); });
  const live = $derived(place === "top" ? wide : !wide);
  // [tab it lights up for, name, link, plain icon, moving icon]
  const WORK: [Tab, string, string, string, string][] = [["today", "Today", "#today", "today", "TabToday"], ["tools", "Tools", "#tools", "calc", "TabTools"], ["kitchen", "Kitchen", "#kitchen", "kitchen", "TabKitchen"], ["recipes", "Recipes", "#recipes", "book", "TabRecipes"], ["learn", "Learn", "#learn", "cap", "TabLearn"]];
  // at home: no Kitchen and Learn in the menu, My week in their place. All four icons stand still: two of them have no moving
  // drawing, and the first screen does not load the animation runtime (2.8 MB) for the other two
  const HOME: typeof WORK = [["today", "Home", "#today", "home", ""], ["kitchen", "My week", "#week", "week", ""], ["recipes", "Recipes", "#recipes", "book", ""], ["tools", "Tools", "#tools", "calc", ""]];
  // a tap on the tab that is already open goes back to its top
  const up = (href: string) => { if (location.hash === href || (href === "#today" && !location.hash)) scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" }); };
  const TABS = $derived(who.home ? HOME : WORK);
</script>
<nav class="tabs {place}" style:--n={TABS.length} aria-label={tx("Main")}>
  {#each TABS as [id, label, href, icon, art] (id)}
    <a {href} onclick={() => up(href)} aria-current={router.route.tab === id ? "page" : undefined}><i class="pill"><TabIcon {art} {icon} {live} active={router.route.tab === id} /></i><span>{tx(label)}</span>{#if id === "kitchen" && !who.home && ord.v.lines.length}<i class="badge">{ord.v.lines.length}</i>{/if}</a>
  {/each}
</nav>
<style>
  /* docked to the edge like the shelf of the pass, the open tab marked by an orange ticket tab (deep analysis 10.12 item 5) */
  .tabs { position: fixed; z-index: 30; left: 0; right: 0; bottom: 0; display: grid; grid-template-columns: repeat(var(--n), minmax(min-content, 1fr)); height: calc(var(--tabh) + var(--sab)); padding: 0 4px var(--sab);
    background: var(--fr); --ink: var(--fr-ink); --muted: var(--fr-mute); --accent: var(--fr-acc); --surface: var(--fr); }
  a { position: relative; display: grid; justify-items: center; align-content: center; gap: 2px; color: var(--muted); font-size: calc(12px * var(--cap)); font-weight: 600; letter-spacing: .01em; transition: color .2s; -webkit-user-select: none; user-select: none; }
  .pill { display: grid; place-items: center; width: 52px; height: 30px; border-radius: var(--r-c); transition: background .25s var(--ease), transform .25s var(--ease-out); }
  a:active .pill { transform: scale(.9); }
  a[aria-current="page"] { color: var(--ink); font-weight: 700; }
  a[aria-current="page"]::before { content: ""; position: absolute; top: 0; left: 26%; right: 26%; height: 3px; background: var(--accent); }
  a[aria-current="page"] .pill :global(svg) { stroke-width: 1.9; }
  .badge { position: absolute; top: 6px; left: calc(50% + 12px); min-width: 17px; height: 17px; padding: 0 5px; border-radius: var(--r-c); background: var(--accent); color: var(--accent-ink); font: 700 calc(10.5px * var(--cap))/17px var(--f-body); font-style: normal; box-shadow: 0 0 0 2px var(--surface); }
  .top { display: none; }
  /* tablets in portrait: a rail on the left keeps the thumb zone free and gives the page its full height */
  @media (min-width: 700px) and (max-width: 980px) {
    .tabs.bottom { left: 0; right: auto; top: calc(var(--sat) + 64px); bottom: 0; width: 80px; height: auto; grid-template-columns: 1fr; grid-auto-rows: minmax(0, 70px); align-content: start; padding: 8px 0 var(--sab) env(safe-area-inset-left, 0px); }
    .tabs.bottom a { font-size: calc(11.5px * min(1, 1 / var(--tz, 1))); } /* the rail is 80 px wide: "Herramientas" has to fit */
    .tabs.bottom a[aria-current="page"]::before { top: 18%; bottom: 18%; left: 0; right: auto; width: 3px; height: auto; }
    :global(main) { padding-left: 80px; }
    :global(.tbar) { left: 104px !important; bottom: calc(var(--sab) + 16px) !important; }
  }
  @media (min-width: 981px) {
    .bottom { display: none; }
    .tabs.top { position: static; display: flex; height: auto; padding: 0; gap: 2px; background: none; }
    .top a { display: flex; gap: 6px; padding: 10px 12px 10px 8px; font-size: 13.5px; letter-spacing: 0; }
    .top .pill { width: auto; height: auto; background: none !important; }
    .top a[aria-current="page"]::before { top: auto; bottom: -11px; left: 8px; right: 8px; }
    .top .badge { position: static; margin-left: 2px; box-shadow: none; }
  }
</style>
