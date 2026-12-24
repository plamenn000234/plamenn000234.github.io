<script lang="ts">
  import { t as tx } from "../core/i18n.svelte";
  // The rank-up ceremony: when the Learn XP reaches a new brigade rank, the screen goes dark, rays turn behind Fuego,
  // the new item (badge, neckerchief, toque, tall toque) lands on him and the bell rings. Once per rank.
  // The first time the app sees a rank it only remembers it (no ceremony for ranks earned before this version).
  // Without Rive or with Fuego off: the same panel with the words only.
  import { untrack } from "svelte";
  import Rv from "./Rv.svelte";
  import Fuego from "./Fuego.svelte";
  import Icon from "./Icon.svelte";
  import { argb } from "../core/rive";
  import { ding } from "../core/bell";
  import { fuegoSet } from "../core/fuego.svelte";
  import { LP } from "../core/learnProgress.svelte";
  import { G, rank, RANKS, gamesOn } from "../core/game.svelte";
  import { router } from "../core/router.svelte";
  const RK = [1, 1, 2, 3, 4]; // rank → what Fuego wears (same as Fuego.svelte)
  let show = $state(-1), due = $state(-1);
  $effect(() => {
    const i = rank().i;
    untrack(() => {
      const g = G();
      if (g.rk === undefined || i < g.rk) { g.rk = i; LP.save(); return; }
      if (i > g.rk) { g.rk = i; LP.save(); if (gamesOn()) due = i; }
    });
  });
  // never in the middle of a test, a game or cook mode: the ceremony waits for the next screen
  const BUSY = ["quiz", "game", "review", "cook", "station", "guest"];
  $effect(() => { if (due >= 0 && !BUSY.includes(router.route.view)) { show = due; due = -1; } });
  // Escape, the phone's back button or any other way off the screen closes it
  $effect(() => {
    if (show < 0) return;
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    addEventListener("keydown", key); addEventListener("hashchange", close);
    return () => { removeEventListener("keydown", key); removeEventListener("hashchange", close); };
  });
  // no holiday hat here: it would hide the new toque (the rays and confetti are the party)
  // both animations start together once both are ready (or after a moment, if one never loads)
  let fz: { fire: (n: string) => void; set: (n: string, v: number | boolean) => void } | null = null, bd: any = null, went = false, wait = 0;
  function go() {
    if (went || show < 0) return;
    went = true; clearTimeout(wait);
    fz?.set("rank", RK[show]); fz?.fire("rankUp");
    try { bd?.trigger("play")?.trigger(); } catch {}
    setTimeout(ding, 1170);
  }
  function tryGo() { if ((fz || !fuegoSet.v.on) && bd) setTimeout(go, 350); }
  $effect(() => { if (show >= 0) { went = false; wait = window.setTimeout(go, 2200); } return () => clearTimeout(wait); });
  function close() { show = -1; fz = null; bd = null; }
  let btn: HTMLButtonElement | undefined = $state();
  $effect(() => { btn?.focus(); });
</script>
{#if show >= 0}
  <div class="ru" role="dialog" aria-modal="true" aria-label={tx("New rank")}>
    <div class="stage">
      <Rv artboard="RankUp" sm="RankUp" w={340} h={340} cls="bd" setup={(vm) => { const a = vm?.color("accent"); if (a) a.value = argb("#FF7A33"); bd = vm; tryGo(); return () => (bd = null); }}></Rv>
      {#if fuegoSet.v.on}<div class="fg"><Fuego size={120} rank={RK[Math.max(0, show - 1)]} ready={(f) => { fz = f; f.set("season", 0); f.set("particles", 0); tryGo(); }} /></div>{/if}
    </div>
    <div class="txt">
      <p class="eyebrow">{tx("New rank")}</p>
      <h2>{tx(RANKS[show][0])}</h2>
      {#if RANKS[show + 1]}<p>{tx("Next:")} {tx(RANKS[show + 1][0])} · {RANKS[show + 1][2]} XP</p>{:else}<p>{tx("The top of the brigade. Yes, chef.")}</p>{/if}
      <button class="go" bind:this={btn} onclick={close}>{tx("Yes, chef")}<Icon name="check" size={20} /></button>
    </div>
  </div>
{/if}
<style>
  .ru { position: fixed; inset: 0; z-index: 72; display: grid; grid-template-rows: 1fr auto; background: var(--hero); color: var(--hero-ink); padding: var(--sat) 0 calc(var(--sab) + 18px); animation: in .3s var(--ease); }
  @keyframes in { from { opacity: 0; } }
  .stage { position: relative; display: grid; place-items: center; overflow: hidden; min-height: 300px; }
  .stage > :global(.bd) { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); }
  .fg { position: relative; margin-top: 60px; }
  .txt { width: 100%; max-width: 560px; margin: 0 auto; padding: 0 22px; display: grid; gap: 6px; text-align: center; }
  .eyebrow { color: #FF7A33; }
  h2 { font: 700 30px/1.15 var(--f-display); color: #fff; }
  p { color: color-mix(in srgb, var(--hero-ink) 70%, transparent); font-size: 15px; }
  .go { margin-top: 16px; height: 60px; border: 0; border-radius: var(--r); background: var(--accent); color: var(--accent-ink); font-size: 18px; font-weight: 700; display: inline-flex; align-items: center; justify-content: center; gap: 8px; }
  @media (prefers-reduced-motion: reduce) { .ru { animation: none; } }
</style>
