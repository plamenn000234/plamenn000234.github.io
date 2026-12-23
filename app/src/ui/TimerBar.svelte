<script lang="ts">
  import { t as tx } from "../core/i18n.svelte";
  import Icon from "./Icon.svelte";
  import { timers } from "../core/ui.svelte";
  import { fmtT } from "../core/util";
  import FuegoMini from "./FuegoMini.svelte";
  import TimerIcon from "./TimerIcon.svelte";
  import { fuegoSet } from "../core/fuego.svelte";
  import { router } from "../core/router.svelte";
  // Fuego keeps the first timer: calm, focused in the last 10 seconds, alarmed when it rings.
  // Not on Today and in cook mode, which have their own Fuego (one per screen).
  const keeper = $derived(fuegoSet.v.on && !["today", "cook"].includes(router.route.view));
</script>
{#if timers.list.length}
  <div class="tbar" role="status">
    {#each timers.list as t (t.id)}
      <div class="t" class:fired={t.fired} class:paused={!t.run && !t.fired}>
        {#if keeper && t === timers.list[0]}<span class="fz"><FuegoMini size={24} mood={t.fired ? 4 : t.left <= 10 ? 2 : 0} /></span>{:else}<TimerIcon {t} />{/if}
        <span class="tx"><b class="num">{fmtT(t.left)}</b><small>{t.label}{t.ctx ? " · " + t.ctx : ""}</small></span>
        {#if !t.fired}<button onclick={() => timers.pause(t.id)} aria-label={tx(t.run ? "Pause" : "Resume")}><Icon name={t.run ? "pause" : "play"} size={16} /></button>{/if}
        <button onclick={() => timers.remove(t.id)} aria-label={tx(t.fired ? "Dismiss" : "Cancel timer")}><Icon name="close" size={16} /></button>
      </div>
    {/each}
  </div>
{/if}
<style>
  .tbar { position: fixed; z-index: 25; left: 12px; right: 12px; bottom: calc(var(--tabh) + var(--sab) + 20px); display: flex; gap: 8px; overflow-x: auto; scrollbar-width: none; }
  .t { flex: none; display: flex; align-items: center; gap: 8px; padding: 6px 6px 6px 14px; background: var(--hero); color: var(--hero-ink); border-radius: var(--r-c); box-shadow: var(--sh-3); min-width: 200px; max-width: 280px; animation: up .25s var(--ease); }
  .t.fired { background: var(--accent); color: var(--accent-ink); animation: pulse 1s infinite; }
  .t.paused { opacity: .75; }
  .fz { margin: -4px -2px -4px -8px; }
  .tx { flex: 1; min-width: 0; display: grid; line-height: 1.2; }
  b { font: 700 17px var(--f-num); letter-spacing: -.02em; }
  small { font-size: 12px; opacity: .8; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  button { width: 34px; height: 34px; border: 0; border-radius: var(--r-c); background: transparent; color: inherit; display: grid; place-items: center; }
  @keyframes up { from { transform: translateY(10px); opacity: 0; } }
  @keyframes pulse { 50% { filter: brightness(1.15); } }
  @media (min-width: 981px) { .tbar { left: auto; right: 20px; bottom: 20px; flex-direction: column; } }
</style>
