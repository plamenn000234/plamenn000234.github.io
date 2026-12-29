<script lang="ts">
  import { t as tx } from "../core/i18n.svelte";
  // The running timers of a cooking session, all in sight on the graphite wall: the bar at the bottom would lie over the next button.
  import Icon from "./Icon.svelte";
  import { timers } from "../core/ui.svelte";
  import { fmtT } from "../core/util";
  // the one that rings next comes first
  const list = $derived([...timers.list].sort((a, b) => a.left - b.left));
</script>
{#if list.length}<ul class="trow" aria-label={tx("Timers")}>
  {#each list as t (t.id)}<li class:fired={t.fired} class:paused={!t.run && !t.fired}>
    <button class="tt" disabled={t.fired} aria-label={tx(t.run ? "Pause" : "Resume") + ", " + t.label} onclick={() => timers.pause(t.id)}><b class="num">{fmtT(t.left)}</b><small>{t.label}</small>{#if t.ctx}<small>{t.ctx}</small>{/if}</button>
    <button class="x" aria-label={tx(t.fired ? "Dismiss" : "Cancel timer") + ", " + t.label} onclick={() => timers.remove(t.id)}><Icon name={t.fired ? "check" : "close"} size={16} /></button></li>{/each}
</ul>{/if}
<style>
  .trow { list-style: none; margin: 6px 0 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(156px, 1fr)); gap: 8px; max-width: 720px; }
  li { display: flex; min-width: 0; background: var(--fr-2); color: var(--fr-ink); border-radius: var(--r-c); }
  button { border: 0; background: none; color: inherit; font: inherit; min-height: 48px; }
  .tt { flex: 1; min-width: 0; display: grid; align-content: center; gap: 1px; padding: 5px 0 6px 12px; text-align: left; line-height: 1.2; }
  .tt b { font: 700 18px/1.1 var(--f-num); letter-spacing: -.02em; } .tt small { font-size: 12.5px; color: var(--fr-mute); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .x { flex: none; width: 44px; display: grid; place-items: center; color: var(--fr-mute); }
  .paused b { opacity: .6; }
  .fired { background: var(--accent); color: #1A0C04; animation: ring 1s infinite; } .fired small, .fired .x { color: inherit; }
  @keyframes ring { 50% { filter: brightness(1.15); } }
  @media (prefers-reduced-motion: reduce) { .fired { animation: none; } }
</style>
