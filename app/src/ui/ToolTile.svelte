<script lang="ts">
  // A tool tile: graphite icon block with one orange point. Compact tiles (Today) sit in a row and show the last result.
  import Icon from "./Icon.svelte";
  import type { ToolDef } from "../tools/registry.svelte";
  import { lastOut } from "../core/kitchen.svelte";
  let { t, compact = false }: { t: ToolDef; compact?: boolean } = $props();
  const last = $derived(lastOut.get(t.id));
</script>
<a class="tile" class:compact href="#tool-{t.id}">
  <span class="ic"><Icon name={t.icon} size={compact ? 20 : 26} /></span>
  <span class="tx"><b>{t.name}</b>{#if compact}<small class="num">{last || t.desc}</small>{:else}<small>{t.desc}</small>{#if last}<small class="last num">Last: {last}</small>{/if}{/if}</span>
</a>
<style>
  .tile { display: grid; align-content: space-between; gap: 18px; padding: 16px; min-height: 148px; background: var(--surface); border-radius: var(--r); box-shadow: var(--sh-1); color: var(--ink);
    transition: transform .2s var(--ease), box-shadow .25s var(--ease); }
  @media (hover: hover) { .tile:hover { box-shadow: var(--sh-2); transform: translateY(-2px); } }
  .tile:active { transform: scale(.97); }
  .ic { position: relative; width: 48px; height: 48px; display: grid; place-items: center; border-radius: 14px; background: #1C2026; color: #F4F5F7; }
  .ic::after { content: ""; position: absolute; right: 7px; top: 7px; width: 6px; height: 6px; border-radius: 6px; background: #FF7A33; }
  :global(:root[data-theme="dark"]) .ic, :global(:root[data-theme="night"]) .ic { background: var(--raised); box-shadow: inset 0 0 0 1px var(--hair); }
  @media (prefers-color-scheme: dark) { :global(:root:not([data-theme])) .ic { background: var(--raised); box-shadow: inset 0 0 0 1px var(--hair); } }
  b { font: 600 16px/1.25 var(--f-display); letter-spacing: -.005em; display: block; }
  small { display: block; margin-top: 3px; font-size: 12.5px; color: var(--muted); line-height: 1.4; }
  .last { color: var(--accent); font-weight: 600; }
  .compact { display: flex; align-items: center; gap: 12px; min-height: 0; padding: 12px; }
  .compact .ic { width: 40px; height: 40px; border-radius: 12px; flex: none; }
  .compact .ic::after { right: 5px; top: 5px; width: 5px; height: 5px; }
  .compact .tx { min-width: 0; }
  .compact b { font-size: 14.5px; }
  .compact small { margin-top: 1px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-size: 12px; }
</style>
