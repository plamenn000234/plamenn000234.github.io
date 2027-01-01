<script lang="ts">
  import { toast } from "../core/ui.svelte";
  import { fuego, fuegoSet } from "../core/fuego.svelte";
  import FuegoMini from "./FuegoMini.svelte";
  // a small Fuego reacts in the toast only when no other Fuego is on screen
  const mini = $derived(!!toast.cue && fuegoSet.v.on && (toast.n, fuego.count === 0));
</script>
{#if toast.msg}{#key toast.n}<div class="toast" class:fz={mini} role="status">{#if mini}<FuegoMini size={26} cue={toast.cue} />{/if}<span>{toast.msg}</span></div>{/key}{/if}
<style>
  .toast { position: fixed; z-index: 60; pointer-events: none; left: calc(50% + var(--rl) / 2); bottom: calc(var(--tabh) + var(--sab) + 16px); transform: translateX(-50%); width: max-content; max-width: calc(100% - 32px); padding: 12px 20px; border-radius: var(--r-c);
    background: var(--hero); color: var(--hero-ink); font-size: 14px; font-weight: 500; box-shadow: var(--sh-3); animation: t .25s var(--ease); }
  /* a timer, the picked dishes or a sticky button already sit there: the message goes above them */
  :global(body:has(.tbar, .pk, .cook, .fmts, .wb)) .toast { bottom: calc(var(--tabh) + var(--sab) + 84px); }
  .toast.fz { display: flex; align-items: center; gap: 8px; padding: 5px 20px 5px 8px; }
  @keyframes t { from { opacity: 0; transform: translate(-50%, 8px); } }
</style>
