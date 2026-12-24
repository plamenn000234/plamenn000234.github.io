<script lang="ts">
  import { t as tx } from "../core/i18n.svelte";
  // The end of cook mode: tickets come off the rail, the bell on the pass rings, "Service!" lands.
  // The bell (an event in the file) plays a short ding and a buzz. Under it: what was cooked, then back to the recipe.
  // Without Rive the same panel shows with the word only.
  import Rv from "./Rv.svelte";
  import Icon from "./Icon.svelte";
  import { argb } from "../core/rive";
  import { ding } from "../core/bell";
  let { dish, portions, steps, mins, onclose, onagain }: { dish: string; portions: string; steps: number; mins: number; onclose: () => void; onagain: () => void } = $props();
  // the timer pills sit above cook mode; on this screen they would cover the buttons (timers keep running and still ring)
  $effect(() => { document.documentElement.classList.add("served"); return () => document.documentElement.classList.remove("served"); });
  let first: HTMLButtonElement;
  $effect(() => { first?.focus(); });
</script>
<div class="svc" role="dialog" aria-modal="true" aria-label={tx("Service!")}>
  <div class="art">
    <Rv artboard="Service" sm="Service" w={360} h={320} setup={(vm) => { const a = vm?.color("accent"); if (a) a.value = argb("#FF7A33"); }} onevent={(n) => { if (n === "ding") ding(); }} style="width:360px;height:320px;max-width:100%">
      <b class="word">{tx("Service!").replace(/!$/, "")}<span>!</span></b>
    </Rv>
  </div>
  <div class="sum">
    <h2>{dish}</h2>
    <p class="num">{portions} · {steps} {steps === 1 ? tx("step") : tx("steps")}{mins > 0 ? " · " + mins + " min" : ""}</p>
    <div class="bt">
      <button class="go" bind:this={first} onclick={onclose}>{tx("Yes, chef")}<Icon name="check" size={20} /></button>
      <button class="again" onclick={onagain}>{tx("Cook it again")}</button>
    </div>
  </div>
</div>
<style>
  .svc { position: fixed; inset: 0; z-index: 70; display: grid; grid-template-rows: 1fr auto; background: var(--hero); color: var(--hero-ink); padding: var(--sat) 0 calc(var(--sab) + 18px); animation: in .3s var(--ease); }
  @keyframes in { from { opacity: 0; } }
  .art { display: grid; place-items: center; overflow: hidden; }
  /* the heat-lamp glow fades out at the sides instead of ending at the edge of the artboard */
  .art :global(canvas) { -webkit-mask-image: linear-gradient(90deg, transparent, #000 14%, #000 86%, transparent); mask-image: linear-gradient(90deg, transparent, #000 14%, #000 86%, transparent); }
  .word { font: 800 64px/1 var(--f-display); letter-spacing: -.03em; color: #fff; } .word span { color: #FF7A33; }
  .sum { width: 100%; max-width: 560px; margin: 0 auto; padding: 0 22px; display: grid; gap: 8px; text-align: center; }
  h2 { font-size: 22px; line-height: 1.25; color: #fff; }
  p { color: color-mix(in srgb, var(--hero-ink) 70%, transparent); font-size: 15px; }
  .bt { display: grid; gap: 10px; margin-top: 14px; }
  .go { height: 60px; border: 0; border-radius: var(--r); background: var(--accent); color: var(--accent-ink); font-size: 18px; font-weight: 700; display: inline-flex; align-items: center; justify-content: center; gap: 8px; }
  .again { height: 48px; border: 1px solid rgba(255, 255, 255, .22); border-radius: var(--r); background: none; color: inherit; font-size: 15px; }
  @media (prefers-reduced-motion: reduce) { .svc { animation: none; } }
</style>
