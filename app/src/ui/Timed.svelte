<script lang="ts">
  // Text where every time ("20 min", "2–3 h") is a button that starts a timer.
  import { timeParts } from "../core/util";
  import { dec } from "../core/dec";
  import { withF } from "../core/region";
  import { timers } from "../core/ui.svelte";
  import Icon from "./Icon.svelte";
  let { text, label = "", ctx = "" }: { text: string; label?: string; ctx?: string } = $props();
  // punctuation right after a time stays on the same line as the time ("2 min;" never breaks before the ";")
  // and a number never ends a line without its unit ("2 cm", "180 °C", "¾ in")
  const glue = (s: string) => s.replace(/([\d¼½¾⅛]) (?=(?:cm|mm|in|g|kg|ml|L|°C|°F)(?![\p{L}\d]))(?!in (?:the|a|an|cold|hot|warm|salted|boiling|batches)\b)/gu, "$1\u00a0").replace(/(\d) × (?=\d)/g, "$1\u00a0×\u00a0");
  const parts = $derived.by(() => {
    const ps = timeParts(withF(String(text ?? ""))).map((p) => ({ ...p, tail: "" }));
    for (let i = 0; i < ps.length - 1; i++) if (ps[i].sec && !ps[i + 1].sec) { const m = /^[;,.:)!?]+/.exec(ps[i + 1].t); if (m) { ps[i].tail = m[0]; ps[i + 1].t = ps[i + 1].t.slice(m[0].length); } }
    return ps;
  });
</script>
{#each parts as p}{#if p.sec}<span class="nb"><button type="button" class="tm" onclick={(e) => { e.stopPropagation(); timers.add(p.sec!, label ? label + " · " + p.t : p.t, ctx); }}><Icon name="timer" size={14} />{parts.length === 1 ? dec(p.t) : p.t}</button>{p.tail}</span>{:else}{glue(p.t)}{/if}{/each}
<style>
  .nb { white-space: nowrap; }
  .tm { position: relative; display: inline-flex; align-items: center; gap: 3px; border: 0; border-bottom: 1px dashed var(--accent); background: transparent; color: var(--accent); padding: 0 1px; font: inherit; font-weight: 600; }
  /* a 40 px tap area around the time (wet hands, gloves) without changing how the text looks; not 44, so it does not
     reach into the next line of the step, where a tap ticks the step off */
  .tm::after { content: ""; position: absolute; inset: -10px -6px; }
</style>
