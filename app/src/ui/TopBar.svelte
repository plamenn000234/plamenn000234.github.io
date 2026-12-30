<script lang="ts">
  import { t as tx } from "../core/i18n.svelte";
  import Icon from "./Icon.svelte";
  import TabBar from "./TabBar.svelte";
  let { onsearch }: { onsearch: () => void } = $props();
  let away = $state(false); // the head with its own search field has scrolled away
</script>
<svelte:window onscroll={() => (away = scrollY > 170)} />
<header class="top" class:away>
  <div class="in">
    <a class="logo" href="#today"><i></i><b>{tx("Toquebook")}</b></a>
    <div class="nav"><TabBar place="top" /></div>
    <button class="sbtn" onclick={onsearch} aria-label={tx("Search tools, recipes, lessons")}><Icon name="search" size={18} /><span>{tx("Search")}</span></button>
    <a class="ib" href="#settings" aria-label={tx("Settings")}><Icon name="gear" size={18} /></a>
  </div>
</header>
<style>
  .top { position: sticky; top: 0; z-index: 20; padding-top: var(--sat); background: var(--fr); --ink: var(--fr-ink); --muted: var(--fr-mute); --sunk: var(--fr-2); --accent: var(--fr-acc); }
  /* screens without a big head: the rail closes the bar itself */
  .top::after { content: ""; position: absolute; left: 0; right: 0; bottom: -6px; height: 6px; background: var(--rail); box-shadow: var(--rail-e); }
  :global(:root:has(:is(.mast, .page .back))) .top::after { display: none; }
  .in { max-width: var(--maxw); margin: 0 auto; padding: 10px var(--gap); display: flex; align-items: center; gap: 12px; }
  .logo { display: flex; align-items: center; gap: 8px; min-height: 44px; color: var(--ink); flex: none; }
  /* the word mark: the app icon's orange dot, then the name in the heading face (theme switch lives in Settings, deep analysis 10.12 item 6) */
  .logo { gap: 7px; }
  .logo i { width: 9px; height: 9px; border-radius: 50%; background: var(--accent); margin-top: -10px; }
  .logo b { font: 800 25px/1 var(--f-mark); letter-spacing: -.01em; }
  .nav { display: none; }
  .sbtn { flex: 1; min-width: 0; display: flex; align-items: center; gap: 8px; height: 44px; border: 0; border-radius: var(--r-c); background: var(--sunk); color: var(--muted); padding: 0 14px; font-size: 14px; text-align: left; transition: box-shadow .2s; }
  .sbtn:active { box-shadow: inset 0 0 0 2px var(--ink); }
  .sbtn span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  /* a screen with its own search field in the band (Home, Recipes, Tools, dinners) has no second one above it until that field scrolls away; "/" always opens the search of everything */
  :global(:root:has(main form[role="search"])) .top:not(.away) .sbtn { visibility: hidden; }
  @media (max-width: 980px) { :global(:root:has(main .mast label.sq)) .top:not(.away) .sbtn { visibility: hidden; } }
  @media (max-width: 374px) { .sbtn { flex: 0 0 44px; padding: 0; justify-content: center; margin-left: auto; } .sbtn span { display: none; } }
  .ib { width: 44px; height: 44px; border-radius: var(--r-c); border: 0; background: var(--sunk); color: var(--ink); display: grid; place-items: center; flex: none; transition: transform .15s var(--ease); }
  .ib:active { transform: scale(.9); }
  @media (min-width: 981px) { .nav { display: block; } .sbtn { max-width: 280px; margin-left: auto; } }
</style>
