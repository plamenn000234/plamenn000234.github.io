<script lang="ts">
  // Text where every time ("20 min", "2–3 h") is a button that starts a timer.
  import { timeParts } from "../core/util";
  import { withF } from "../core/region";
  import { timers } from "../core/ui.svelte";
  import Icon from "./Icon.svelte";
  let { text, label = "", ctx = "" }: { text: string; label?: string; ctx?: string } = $props();
  // punctuation right after a time stays on the same line as the time ("2 min;" never breaks before the ";")
  const parts = $derived.by(() => {
    const ps = timeParts(withF(String(text ?? ""))).map((p) => ({ ...p, tail: "" }));
    for (let i = 0; i < ps.length - 1; i++) if (ps[i].sec && !ps[i + 1].sec) { const m = /^[;,.:)!?]+/.exec(ps[i + 1].t); if (m) { ps[i].tail = m[0]; ps[i + 1].t = ps[i + 1].t.slice(m[0].length); } }
    return ps;
  });
</script>
{#each parts as p}{#if p.sec}<span class="nb"><button type="button" class="tm" onclick={(e) => { e.stopPropagation(); timers.add(p.sec!, label ? label + " · " + p.t : p.t, ctx); }}><Icon name="timer" size={14} />{p.t}</button>{p.tail}</span>{:else}{p.t}{/if}{/each}
<style>
  .nb { white-space: nowrap; }
  /* a 44 px tap area around the time (wet hands, gloves) without changing how the text looks */
  .tm { position: relative; } .tm::after { content: ""; position: absolute; inset: -12px -6px; }
  .tm { position: relative; display: inline-flex; align-items: center; gap: 3px; border: 0; border-bottom: 1px dashed var(--accent); background: transparent; color: var(--accent); padding: 0 1px; font: inherit; font-weight: 600; }
  .tm::after { content: ""; position: absolute; inset: -9px -4px; } /* bigger tap area for wet hands, same look */
</style>
