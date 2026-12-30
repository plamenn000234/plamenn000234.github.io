<script lang="ts">
  // Results row of a tool: label over a big number.
  import { untrack } from "svelte";
  import { tp } from "../core/i18n.svelte";
  import { router } from "../core/router.svelte";
  import { lastOut } from "../core/kitchen.svelte";
  let { items }: { items: [string, string, string?][] } = $props();
  // Remember the tool's headline result, so its tile on Today can show it.
  $effect(() => { const rt = router.route; const it = items[0]; if (rt.view === "tool" && it && it[1] && it[1] !== "–") { const t = it[0] + " " + it[1] + (it[2] ? " " + it[2] : ""); untrack(() => lastOut.put(rt.arg, t)); } });
</script>
<div class="outs" class:odd={items.length > 1 && items.length % 2 === 1}>
  {#each items as [l, v0, u]}{@const v = tp(v0)}<div><small>{tp(l)}</small><b class="num" class:nw={(v.length < 7 || (v.includes("–") && v.length < 14)) && /\d/.test(v)} class:long={v.length >= 7}>{v}<span>{tp(u || "")}</span></b></div>{/each}
</div>
<style>
/* the result comes out like a printed ticket stub: thermal paper in every theme, mono figures, a torn edge (deep analysis 10.12 item 3) */
.outs { position: relative; display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, calc(120px * var(--tz, 1))), 1fr)); gap: 0; background: var(--ticket); color: var(--t-ink); border-radius: 3px 3px 0 0; border-top: 1px dashed var(--t-rule); box-shadow: var(--sh-t); margin-bottom: 8px; }
  .outs::after { content: ""; position: absolute; left: 0; right: 0; bottom: -7px; height: 8px; background: radial-gradient(circle at 6px 8px, transparent 5px, var(--ticket) 5.5px) 0 0 / 12px 8px repeat-x; }
  .outs div { color: var(--t-ink); padding: 14px 18px 12px; display: grid; gap: 4px; min-width: 0; }
  .outs div + div { box-shadow: inset 1px 0 0 var(--t-line); }
  small { font: 700 12px var(--f-num); color: var(--t-muted); letter-spacing: .05em; text-transform: uppercase; }
  b { font-family: var(--f-num); font-size: 28px; font-weight: 700; letter-spacing: -.04em; line-height: 1.1; font-variant-numeric: tabular-nums; }
  span { font-size: 15px; color: var(--t-muted); font-weight: 500; margin-left: 3px; font-family: var(--f-body); }
  /* a range like "52–54 °C" stays on one line: it shrinks a little on a narrow phone instead of breaking at the dash */
  b.nw { white-space: nowrap; font-size: min(28px, 7vw); }
  /* a big batch (25,000 g of flour, 1,250.5 kg) shrinks instead of running past the edge of a 360 px phone */
  b.long { font-size: min(28px, 5.6vw); letter-spacing: -.05em; } b.long span { font-size: 13px; }
  b { overflow-wrap: anywhere; }
  @media (max-width: 560px) { .odd div:last-child { grid-column: 1 / -1; box-shadow: inset 0 1px 0 var(--t-line); } }
</style>
