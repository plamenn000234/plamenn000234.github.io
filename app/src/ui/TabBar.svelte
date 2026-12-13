<script lang="ts">
  import { t as tx } from "../core/i18n.svelte";
  import TabIcon from "./TabIcon.svelte";
  import { router, type Tab } from "../core/router.svelte";
  import { ord } from "../core/kitchen.svelte";
  let { place = "bottom" }: { place?: "top" | "bottom" } = $props();
  const TABS: [Tab, string, string][] = [["today", "Today", "#today"], ["tools", "Tools", "#tools"], ["kitchen", "Kitchen", "#kitchen"], ["recipes", "Recipes", "#recipes"], ["learn", "Learn", "#learn"]];
  const at = $derived(TABS.findIndex(([id]) => id === router.route.tab));
  // the lamp only slides once the bar has been drawn: on start it is already over the open tab
  let ready = $state(false);
  $effect(() => { const r = requestAnimationFrame(() => requestAnimationFrame(() => (ready = true))); return () => cancelAnimationFrame(r); });
</script>
<nav class="tabs {place}" class:ready aria-label={tx("Main")} style="--at:{Math.max(at, 0)}">
  {#if place === "bottom"}
    <!-- the pass: a heat lamp hangs over the open tab and its warm light falls on it, like on a plate waiting for service -->
    <i class="lamp" class:off={at < 0} aria-hidden="true">
      <i class="beam"><i class="cone"></i></i><i class="pool"></i>
      <svg class="shade" viewBox="0 0 40 16" width="29" height="11.6">
        <defs>
          <linearGradient id="tb-shade" x1="0" y1="0" x2="1" y2="0"><stop offset="0" style="stop-color: var(--steel-2)" /><stop offset=".32" style="stop-color: var(--steel-1)" /><stop offset=".7" style="stop-color: var(--steel-2)" /><stop offset="1" style="stop-color: var(--steel-3)" /></linearGradient>
          <radialGradient id="tb-bulb" cx=".5" cy=".3" r=".7"><stop offset="0" stop-color="#FFF4DE" /><stop offset=".6" stop-color="#FFD9A0" /><stop offset="1" stop-color="#FFB060" /></radialGradient>
        </defs>
        <rect x="18.3" y="0" width="3.4" height="3.6" style="fill: var(--steel-3)" />
        <path d="M5 13.2C5.6 7.6 11.8 3 20 3s14.4 4.6 15 10.2z" fill="url(#tb-shade)" />
        <path d="M9.8 9.8c1.7-2.6 4.6-4.3 8-4.9" stroke="#fff" stroke-width=".9" stroke-linecap="round" fill="none" opacity=".75" />
        <ellipse cx="20" cy="13.3" rx="15.2" ry="1.7" style="fill: var(--steel-3)" />
        <ellipse class="bulb" cx="20" cy="13.9" rx="5.4" ry="2.1" fill="url(#tb-bulb)" />
      </svg>
    </i>
  {/if}
  {#each TABS as [id, label, href]}
    <a {href} aria-current={router.route.tab === id ? "page" : undefined}><i class="pill"><TabIcon tab={id} active={router.route.tab === id} size={place === "top" ? 24 : 30} /></i><span>{tx(label)}</span>{#if id === "kitchen" && ord.v.lines.length}<i class="badge">{ord.v.lines.length}</i>{/if}</a>
  {/each}
</nav>
<style>
  /* the bottom bar is the steel shelf of the pass, edged with the graphite rule; the open tab stands under a heat lamp (13.12, Plamen's pick) */
  .tabs { --shelf-1: color-mix(in srgb, var(--raised) 92%, #A7AFB8); --shelf-2: color-mix(in srgb, color-mix(in srgb, var(--bg) 60%, var(--sunk)) 88%, #8F98A2);
    --heat: 255, 150, 72; --cone: .36; --pool: .2; --steel-1: #EEF1F4; --steel-2: #AEB5BC; --steel-3: #7A828A;
    position: fixed; z-index: 30; left: 0; right: 0; bottom: 0; display: grid; grid-template-columns: repeat(5, 1fr); height: calc(var(--tabh) + var(--sab)); padding: 0 4px var(--sab);
    background:
      repeating-linear-gradient(0deg, color-mix(in srgb, var(--ink) 1.6%, transparent) 0 1px, transparent 1px 2px),
      linear-gradient(color-mix(in srgb, var(--shelf-1) 95%, transparent), color-mix(in srgb, var(--shelf-2) 97%, transparent));
    backdrop-filter: saturate(1.4) blur(16px); -webkit-backdrop-filter: saturate(1.4) blur(16px);
    box-shadow: inset 0 1.5px 0 var(--ink); }
  .tabs.bottom { view-transition-name: tabbar; }
  :global(:root[data-theme="dark"]) .tabs, :global(:root[data-theme="night"]) .tabs { --steel-1: #7A8087; --steel-2: #474C52; --steel-3: #2C3035; --cone: .32; --pool: .18; --shelf-1: color-mix(in srgb, var(--surface) 93%, #A7AFB8); }
  @media (prefers-color-scheme: dark) { :global(:root:not([data-theme="light"])) .tabs { --steel-1: #7A8087; --steel-2: #474C52; --steel-3: #2C3035; --cone: .32; --pool: .18; --shelf-1: color-mix(in srgb, var(--surface) 93%, #A7AFB8); } }
  a { position: relative; z-index: 1; display: grid; justify-items: center; align-content: center; gap: 2px; color: var(--muted); font-size: 12px; font-weight: 600; letter-spacing: .01em; transition: color .2s ease; -webkit-user-select: none; user-select: none; touch-action: manipulation; -webkit-tap-highlight-color: transparent; }
  .pill { display: grid; place-items: center; width: 52px; height: 30px; border-radius: 999px; transition: transform .16s cubic-bezier(.23, 1, .32, 1); }
  a:active .pill { transform: scale(.94); }
  a[aria-current="page"] { color: var(--ink); font-weight: 700; }
  /* room under the lamp: the icon and label sit a little lower than the middle of the bar */
  .bottom a { padding-top: 9px; }
  /* the cut-out details of the open icon take the colour of the lit shelf behind it */
  .bottom a[aria-current="page"] { --tab-cut: color-mix(in srgb, var(--shelf-1) 80%, rgb(var(--heat))); }

  /* the lamp: one cell wide, slides along the pass to the open tab (on-screen move: ease-in-out, short, interruptible) */
  .lamp { position: absolute; z-index: 0; top: 0; bottom: 0; left: 4px; width: calc((100% - 8px) / 5); pointer-events: none; transform: translateX(calc(var(--at) * 100%)); transition: opacity .2s ease; }
  .ready .lamp { transition: transform .24s cubic-bezier(.77, 0, .175, 1), opacity .2s ease; }
  .lamp.off { opacity: 0; }
  .shade { position: absolute; top: 0; left: 50%; margin-left: -14.5px; overflow: visible; filter: drop-shadow(0 1px 1px rgba(0, 0, 0, .25)); }
  /* warm light: a cone from the bulb, and a soft pool where it lands on the shelf */
  .beam { position: absolute; top: 11px; left: -14%; right: -14%; bottom: 0; filter: blur(3.5px); }
  .cone { position: absolute; inset: 0; clip-path: polygon(37% 0, 63% 0, 96% 100%, 4% 100%);
    background: linear-gradient(rgba(var(--heat), var(--cone)), rgba(var(--heat), calc(var(--cone) * .45)) 55%, rgba(var(--heat), calc(var(--cone) * .12))); }
  .pool { position: absolute; left: 4%; right: 4%; top: 14px; height: 30px; background: radial-gradient(ellipse 50% 50% at 50% 50%, rgba(var(--heat), var(--pool)), rgba(var(--heat), 0) 72%); }
  .shade .bulb { filter: drop-shadow(0 0 2.5px rgba(255, 170, 90, .95)); }
  @media (prefers-reduced-motion: reduce) { .ready .lamp { transition: opacity .2s ease; } }

  .badge { position: absolute; top: 6px; left: calc(50% + 12px); min-width: 17px; height: 17px; padding: 0 5px; border-radius: 999px; background: var(--accent); color: var(--accent-ink); font: 700 10.5px/17px var(--f-body); font-style: normal; box-shadow: 0 0 0 2px var(--shelf-1); }
  .top { display: none; }
  /* tablets in portrait: a rail on the left keeps the thumb zone free and gives the page its full height; the lamp hangs on the rail's edge */
  @media (min-width: 700px) and (max-width: 980px) {
    .tabs.bottom { left: 0; right: auto; top: calc(var(--sat) + 65px); bottom: 0; width: 80px; height: auto; grid-template-columns: 1fr; grid-auto-rows: 70px; align-content: start; padding: 8px 0 var(--sab) env(safe-area-inset-left, 0px);
      background: repeating-linear-gradient(90deg, color-mix(in srgb, var(--ink) 1.6%, transparent) 0 1px, transparent 1px 2px), linear-gradient(90deg, color-mix(in srgb, var(--shelf-1) 95%, transparent), color-mix(in srgb, var(--shelf-2) 97%, transparent));
      box-shadow: inset -1.5px 0 0 var(--ink); }
    .lamp { top: 8px; bottom: auto; left: 0; right: 0; width: auto; height: 70px; transform: translateY(calc(var(--at) * 100%)); }
    .tabs.bottom a { padding-top: 0; padding-left: 6px; }
    .shade { top: 50%; left: -9px; margin: -5.8px 0 0; transform: rotate(-90deg); }
    .beam { top: -12%; bottom: -12%; left: 9px; right: 0; }
    .cone { clip-path: polygon(0 37%, 0 63%, 100% 96%, 100% 4%); background: linear-gradient(90deg, rgba(var(--heat), var(--cone)), rgba(var(--heat), calc(var(--cone) * .45)) 55%, rgba(var(--heat), calc(var(--cone) * .12))); }
    .pool { top: 10%; bottom: 10%; height: auto; left: 18px; right: 2px; }
    :global(main) { padding-left: 80px; }
    :global(.tbar) { left: 104px !important; bottom: calc(var(--sab) + 16px) !important; }
  }
  @media (min-width: 981px) {
    .bottom { display: none; }
    .tabs.top { position: static; display: flex; height: auto; padding: 0; gap: 2px; background: none; backdrop-filter: none; box-shadow: none; }
    .top a { display: flex; gap: 6px; padding: 10px 12px 10px 8px; font-size: 13.5px; letter-spacing: 0; }
    .top .pill { width: auto; height: auto; }
    /* in the header the open tab keeps the orange ticket rule under it */
    .top a[aria-current="page"]::before { content: ""; position: absolute; bottom: -11px; left: 8px; right: 8px; height: 3px; background: var(--accent); }
    .top .badge { position: static; margin-left: 2px; box-shadow: none; }
  }
</style>
