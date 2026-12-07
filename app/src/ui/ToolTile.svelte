<script lang="ts">
  import { t as tx } from "../core/i18n.svelte";
  // A tool tile: an icon in the tone of its group (calculate, heat, texture, money, safety, reference), so tiles tell apart at a glance. Compact tiles (Today) sit in a row and show the last result.
  import Icon from "./Icon.svelte";
  import type { ToolDef } from "../tools/registry.svelte";
  import { lastOut } from "../core/kitchen.svelte";
  let { t, compact = false }: { t: ToolDef; compact?: boolean } = $props();
  const last = $derived(lastOut.get(t.id));
  const TONE: Record<string, string> = { Calculate: "#4B5563", "Heat & time": "#C2410C", "Salt & texture": "#0E7490", Money: "#15803D", Safety: "#B91C1C", Reference: "#6D28D9" };
</script>
<a class="tile" class:compact href="#tool-{t.id}">
  <span class="ic" style="--tone:{TONE[t.group] || TONE.Calculate}"><Icon name={t.icon} size={compact ? 20 : 26} /></span>
  <span class="tx"><b>{tx(t.name)}</b>{#if compact}<small class="num">{last || tx(t.desc)}</small>{:else}<small>{tx(t.desc)}</small>{#if last}<small class="last num">{tx("Last:")} {last}</small>{/if}{/if}</span>
</a>
<style>
  .tile { display: grid; align-content: space-between; gap: 18px; padding: 16px; min-height: 148px; background: var(--surface); border-radius: var(--r); box-shadow: var(--sh-1); color: var(--ink);
    transition: transform .2s var(--ease), box-shadow .25s var(--ease); }
  @media (hover: hover) { .tile:hover { box-shadow: var(--sh-2); transform: translateY(-2px); } }
  .tile:active { transform: scale(.97); }
  .ic { position: relative; width: 48px; height: 48px; display: grid; place-items: center; border-radius: 14px; color: var(--tone); background: color-mix(in srgb, var(--tone) 12%, var(--surface)); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--tone) 18%, transparent); }
  :global(:root[data-theme="dark"]) .ic, :global(:root[data-theme="night"]) .ic { color: color-mix(in srgb, var(--tone) 55%, #fff); background: color-mix(in srgb, var(--tone) 22%, var(--raised)); }
  @media (prefers-color-scheme: dark) { :global(:root:not([data-theme])) .ic { color: color-mix(in srgb, var(--tone) 55%, #fff); background: color-mix(in srgb, var(--tone) 22%, var(--raised)); } }
  b { font: 600 16px/1.25 var(--f-display); letter-spacing: -.005em; display: block; }
  small { display: block; margin-top: 3px; font-size: 12.5px; color: var(--muted); line-height: 1.4; }
  .last { color: var(--accent); font-weight: 600; }
  /* phones: one row per tool, icon at the side, so tiles never stretch to the height of a neighbour */
  @media (max-width: 600px) { .tile:not(.compact) { display: flex; align-items: center; gap: 14px; min-height: 0; padding: 14px 16px; } .tile:not(.compact) .ic { flex: none; width: 44px; height: 44px; } }
  .compact { display: flex; align-items: center; gap: 12px; min-height: 0; padding: 12px; }
  .compact .ic { width: 40px; height: 40px; border-radius: 12px; flex: none; }
  .compact .tx { min-width: 0; }
  .compact b { font-size: 14.5px; }
  .compact small { margin-top: 1px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-size: 12px; }
</style>
