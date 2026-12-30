<script lang="ts">
  // Empty states: Fuego keeps the empty page company (unimpressed when a search finds nothing).
  // With Fuego turned off: graphite line drawings with one orange accent, in the app's own style.
  import type { Snippet } from "svelte";
  import Fuego from "./Fuego.svelte";
  import Rv from "./Rv.svelte";
  import { fuegoSet } from "../core/fuego.svelte";
  import { REST_FUEGO } from "../core/rive";
  let { art = "", title, children }: { art?: string; title: string; children?: Snippet } = $props();
  // Painted Rive scenes (Fuego file): Fuego with the props of that empty page. The round Fuego shows first.
  const SCENE: Record<string, string> = { fav: "EmptyFav", orders: "EmptyOrders", search: "EmptySearch", offline: "EmptyOffline", shifts: "EmptyShifts" };
  const DRAWN = ["orders", "menu", "fav", "book", "search"];
</script>
<div class="empty">
  {#if art && fuegoSet.v.on && SCENE[art]}<Rv file="fuego" artboard={SCENE[art]} sm="Scene" w={190} h={129} vm={false} keep={false} rest={REST_FUEGO} cls="scn"><div class="fz"><Fuego size={72} sleepy mood={art === "search" ? 1 : 0} cue={art === "search" ? undefined : "nod"} /></div></Rv>
  {:else if art && fuegoSet.v.on}<div class="fz"><Fuego size={72} sleepy mood={art === "search" ? 1 : 0} cue={art === "search" ? undefined : "nod"} /></div>
  {:else if DRAWN.includes(art)}<svg class="art" viewBox="0 0 140 140" aria-hidden="true">
    <circle cx="70" cy="70" r="62" class="bg" />
    <ellipse cx="70" cy="118" rx="34" ry="5" class="sh" />
    {#if art === "orders"}
      <path class="paper" d="M44 26h52v80l-6.5-5-6.5 5-6.5-5-6.5 5-6.5-5-6.5 5-6.5-5-6.5 5z" />
      <path class="ln" d="M54 42h32M54 54h24M54 66h28M54 78h18" />
      <circle class="acc" cx="96" cy="30" r="13" /><path class="plus" d="M96 24v12M90 30h12" />
    {:else if art === "menu"}
      <rect class="paper" x="40" y="22" width="60" height="86" rx="6" />
      <path class="ln" d="M58 36h24M52 52h36M52 62h28M52 76h36M52 86h22" />
      <path class="acc-ln" d="M62 44h16" />
    {:else if art === "fav"}
      <rect class="paper2" x="50" y="30" width="56" height="70" rx="8" transform="rotate(8 78 65)" />
      <rect class="paper" x="36" y="32" width="56" height="70" rx="8" />
      <path class="ln" d="M46 86h36M46 94h24" />
      <path class="acc" d="M64 44l5.3 10.7 11.7 1.7-8.5 8.3 2 11.7L64 70.8l-10.5 5.6 2-11.7-8.5-8.3 11.7-1.7z" />
    {:else if art === "book"}
      <path class="paper" d="M70 40c-10-6-22-8-34-6v62c12-2 24 0 34 6 10-6 22-8 34-6V34c-12-2-24 0-34 6z" />
      <path class="ln" d="M70 40v62M44 48h16M44 58h18M44 68h14M80 48h16M78 58h18M80 68h12" />
      <path class="acc" d="M88 32h10v24l-5-4-5 4z" />
    {:else}
      <rect class="paper" x="34" y="30" width="56" height="72" rx="8" />
      <path class="ln" d="M44 46h36M44 56h28M44 66h32M44 76h20" />
      <circle class="lens" cx="88" cy="78" r="17" /><path class="acc-ln thick" d="M100 90l12 12" />
    {/if}
  </svg>{/if}
  <b>{title}</b>
  <div class="tx">{@render children?.()}</div>
</div>
<style>
  .empty { text-align: center; padding: 20px 18px; display: grid; grid-template-columns: minmax(0, 1fr); gap: 6px; justify-items: center; color: var(--muted); font-size: 14px; }
  .empty :global(.scn) { width: 260px; height: 177px; max-width: 100%; margin: -12px 0 -6px; }
  .fz { width: 84px; height: 84px; display: grid; place-items: center; margin-bottom: 4px; border-radius: 50%; background: var(--sunk); }
  .art { width: 120px; height: 120px; margin-bottom: 4px; animation: pop .5s var(--ease-out) both; }
  @keyframes pop { from { transform: scale(.9); opacity: 0; } }
  @media (prefers-reduced-motion: reduce) { .art { animation: none; } }
  .bg { fill: var(--sunk); }
  .sh { fill: var(--ink); opacity: .07; }
  .paper, .paper2, .lens { fill: var(--surface); stroke: var(--ink-2); stroke-width: 2.2; stroke-linejoin: round; }
  .paper2 { fill: var(--sunk); stroke: var(--line); }
  .lens { fill: color-mix(in srgb, var(--surface) 70%, transparent); stroke-width: 3; }
  .ln { fill: none; stroke: var(--line); stroke-width: 3; stroke-linecap: round; }
  .acc { fill: var(--accent); }
  .acc-ln { fill: none; stroke: var(--accent); stroke-width: 3; stroke-linecap: round; }
  .thick { stroke-width: 6; }
  .plus { fill: none; stroke: var(--accent-ink); stroke-width: 2.6; stroke-linecap: round; }
  b { font-family: var(--f-display); font-size: 18px; color: var(--ink); font-weight: 600; }
  .tx { max-width: 420px; min-width: 0; }
</style>
