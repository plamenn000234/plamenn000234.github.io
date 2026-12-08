<script lang="ts">
  import { t as tx } from "../core/i18n.svelte";
  // The holiday pack hero: warm light on graphite, countdown chips. The brand colours stay as they are.
  import Icon from "./Icon.svelte";
  import Countdown from "./Countdown.svelte";
  import { daysTo, daysLeft, seasonIds, type Season } from "../core/seasons";
  let { s, link = true, onhide }: { s: Season; link?: boolean; onhide?: () => void } = $props();
  const counts = $derived(s.count.map(([l, d]) => [l, daysTo(d), d] as [string, number, string]).filter((c) => c[1] >= 0));
  const n = $derived(seasonIds(s).length);
</script>
<section class="sea {s.look}" aria-label={s.name}>
  <span class="sp a"></span><span class="sp b"></span><span class="sp c"></span><span class="sp d"></span><span class="sp e"></span>
  <div class="tx">
    <p class="eyebrow">{s.eyebrow}</p>
    <h2>{s.title}</h2>
    {#if !link}<p class="bl">{s.blurb}</p>{/if}
  </div>
  <div class="cnt">
    <div><b class="num">{n}</b><small>{tx("tech cards")}</small></div>
    {#each counts as [l, d, date], i}{#if i === 0 && d > 0}<Countdown {date}><div><b class="num">{daysLeft(date)}</b><small>{l}</small></div></Countdown>
      {:else}<div><b class="num">{d}</b><small>{d === 0 ? "today" : l}</small></div>{/if}{/each}
  </div>
  {#if link}<div class="acts"><a class="go press" href="#season-{s.id}">{tx("Open the pack")}<Icon name="fwd" size={16} /></a>
    {#if onhide}<button class="hide" onclick={onhide}>{tx("Hide")}</button>{/if}</div>{/if}
</section>
<style>
  .sea { position: relative; overflow: hidden; display: grid; gap: 16px; padding: 22px; border-radius: 24px; color: #F4F5F7; box-shadow: var(--sh-3); isolation: isolate;
    background: radial-gradient(120% 90% at 88% 0%, #5A2A12 0%, #1B1512 46%, #121315 100%); }
  .sea.newyear { background: radial-gradient(120% 90% at 88% 0%, #3A3222 0%, #17171A 46%, #0F1013 100%); }
  .sea.lunar { background: radial-gradient(120% 90% at 88% 0%, #7A1712 0%, #2A1210 48%, #141213 100%); }
  .sea.love { background: radial-gradient(120% 90% at 88% 0%, #6B1F33 0%, #24141A 48%, #131215 100%); }
  .sea.ramadan { background: radial-gradient(120% 90% at 88% 0%, #0F4A4A 0%, #11201F 48%, #101315 100%); }
  .sea.spring { background: radial-gradient(120% 90% at 88% 0%, #3E5A1E 0%, #1A2016 48%, #111315 100%); }
  .sea.carnival { background: radial-gradient(120% 90% at 88% 0%, #4B1D6B 0%, #1E1530 48%, #111315 100%); }
  .sea.shamrock { background: radial-gradient(120% 90% at 88% 0%, #145A32 0%, #12241A 48%, #111315 100%); }
  .sea.holi { background: radial-gradient(120% 90% at 88% 0%, #B0306A 0%, #3A1F4A 48%, #111315 100%); }
  .sea.okto { background: radial-gradient(120% 90% at 88% 0%, #1F4E8C 0%, #16243A 48%, #111315 100%); }
  .sea.diwali { background: radial-gradient(120% 90% at 88% 0%, #8A4B08 0%, #2E1A2E 48%, #111315 100%); }
  .sea.spooky { background: radial-gradient(120% 90% at 88% 0%, #8A3B0B 0%, #1F1420 48%, #0E0F11 100%); }
  .sea.hanukkah { background: radial-gradient(120% 90% at 88% 0%, #1D4E9E 0%, #1A2238 48%, #111315 100%); }
  .sea.harvest { background: radial-gradient(120% 90% at 88% 0%, #6B3A12 0%, #24180F 48%, #111315 100%); }
  .sea::after { content: ""; position: absolute; left: 0; right: 0; top: 0; height: 3px; background: linear-gradient(90deg, #C2410C, #E0A84A); }
  .eyebrow { color: #E0A84A; }
  h2 { font-size: 23px; line-height: 1.2; color: #fff; margin-top: 6px; max-width: 24ch; }
  .bl { color: #B9C0C8; font-size: 14px; margin-top: 8px; max-width: 52ch; }
  .tx, .cnt, .acts { position: relative; z-index: 1; }
  .cnt { display: flex; flex-wrap: wrap; gap: 8px; }
  .cnt { align-items: center; }
  .cnt div { display: grid; padding: 8px 12px; border-radius: 12px; background: rgba(255, 255, 255, .07); border: 1px solid rgba(255, 255, 255, .12); min-width: 76px; }
  .cnt b { font: 700 22px/1.1 var(--f-num); color: #FFC58F; letter-spacing: -.02em; }
  .cnt small { font-size: 11px; color: #AEB5BE; }
  .acts { display: flex; gap: 8px; align-items: center; }
  .go { display: inline-flex; align-items: center; gap: 6px; padding: 10px 16px; border-radius: 999px; background: #fff; color: #14171B; font-size: 14px; font-weight: 600; }
  .hide { border: 1px solid rgba(255, 255, 255, .25); background: none; color: #DADFE4; border-radius: 999px; padding: 9px 14px; font-size: 13.5px; }
  .sp { position: absolute; border-radius: 50%; background: #FFB36B; box-shadow: 0 0 12px 3px rgba(255, 150, 70, .55); z-index: 0; animation: tw 4s ease-in-out infinite; }
  .newyear .sp { background: #F2D58A; box-shadow: 0 0 12px 3px rgba(240, 200, 110, .5); }
  .lunar .sp { background: #F5C45E; box-shadow: 0 0 12px 3px rgba(245, 180, 70, .55); }
  .love .sp { background: #FF9DB0; box-shadow: 0 0 12px 3px rgba(255, 120, 150, .5); }
  .ramadan .sp { background: #F2D58A; box-shadow: 0 0 12px 3px rgba(240, 200, 110, .5); }
  .spring .sp { background: #F4E27A; box-shadow: 0 0 12px 3px rgba(240, 220, 110, .5); }
  .carnival .sp { background: #F5C542; box-shadow: 0 0 12px 3px rgba(245, 197, 66, .5); }
  .shamrock .sp { background: #7EE08A; box-shadow: 0 0 12px 3px rgba(126, 224, 138, .5); }
  .holi .sp { background: #FFD23F; box-shadow: 0 0 12px 3px rgba(255, 140, 200, .6); }
  .okto .sp { background: #9CCBFF; box-shadow: 0 0 12px 3px rgba(156, 203, 255, .5); }
  .diwali .sp { background: #FFC94A; box-shadow: 0 0 14px 4px rgba(255, 190, 70, .65); }
  .spooky .sp { background: #FF8A2A; box-shadow: 0 0 12px 3px rgba(255, 138, 42, .55); }
  .hanukkah .sp { background: #FFE08A; box-shadow: 0 0 12px 3px rgba(255, 224, 138, .55); }
  .harvest .sp { background: #F2A541; box-shadow: 0 0 12px 3px rgba(242, 165, 65, .5); }
  .a { width: 5px; height: 5px; right: 42px; top: 28px; } .b { width: 3px; height: 3px; right: 96px; top: 56px; animation-delay: 1s; }
  .c { width: 4px; height: 4px; right: 24px; top: 92px; animation-delay: 2s; } .d { width: 3px; height: 3px; right: 140px; top: 20px; animation-delay: 3s; }
  .e { width: 2px; height: 2px; right: 70px; top: 120px; animation-delay: 1.5s; }
  @keyframes tw { 50% { opacity: .35; } }
  @media (prefers-reduced-motion: reduce) { .sp { animation: none; } }
</style>
