<script lang="ts">
  // Results row of a tool: label over a big number.
  import { untrack } from "svelte";
  import { router } from "../core/router.svelte";
  import { lastOut } from "../core/kitchen.svelte";
  let { items }: { items: [string, string, string?][] } = $props();
  // Remember the tool's headline result, so its tile on Today can show it.
  $effect(() => { const rt = router.route; const it = items[0]; if (rt.view === "tool" && it && it[1] && it[1] !== "–") { const t = it[0] + " " + it[1] + (it[2] ? " " + it[2] : ""); untrack(() => lastOut.put(rt.arg, t)); } });
</script>
<div class="outs" class:odd={items.length > 1 && items.length % 2 === 1}>
  {#each items as [l, v, u]}<div><small>{l}</small><b class="num" class:nw={v.length < 14 && /\d/.test(v)}>{v}<span>{u || ""}</span></b></div>{/each}
</div>
<style>
.outs { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 1px; background: rgba(255, 245, 230, .1); border-radius: var(--r-m); overflow: hidden; box-shadow: var(--sh-2); }
  .outs div { background: var(--hero); color: var(--hero-ink); padding: 16px 18px 14px; display: grid; gap: 4px; }
  small { font-size: 12px; color: var(--hero-muted); letter-spacing: .08em; text-transform: uppercase; }
  b { font-family: var(--f-num); font-size: 28px; font-weight: 700; letter-spacing: -.04em; line-height: 1.1; font-variant-numeric: tabular-nums; }
  span { font-size: 15px; color: var(--hero-muted); font-weight: 500; margin-left: 3px; font-family: var(--f-body); }
  /* a range like "52–54 °C" stays on one line: it shrinks a little on a narrow phone instead of breaking at the dash */
  b.nw { white-space: nowrap; font-size: min(28px, 7vw); }
  @media (max-width: 560px) { .odd div:last-child { grid-column: 1 / -1; } }
</style>
