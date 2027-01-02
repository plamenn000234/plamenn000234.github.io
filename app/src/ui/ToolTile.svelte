<script lang="ts">
  import { t as tx } from "../core/i18n.svelte";
  // A tool tile: the tool's engraving (same set as the dish pictures and the tool header) on the light illustration disc,
  // no coloured tiles: colour stays for actions (frontend-design review 09.12). Compact tiles (Today) sit in a row and show the last result.
  import ToolIcon from "./ToolIcon.svelte";
  import { toolName, type ToolDef } from "../tools/registry.svelte";
  import { usWords } from "../core/usWords";
  import { lastOut } from "../core/kitchen.svelte";
  let { t, compact = false }: { t: ToolDef; compact?: boolean } = $props();
  const last = $derived(lastOut.get(t.id));
</script>
<a class="tile" class:compact href="#tool-{t.id}">
  <span class="ic"><ToolIcon id={t.id} icon={t.icon} size={compact ? 24 : 28} /></span>
  <span class="tx"><b>{usWords(tx(toolName(t)))}</b>{#if compact}<small class="num" class:got={!!last}>{last || tx(t.desc)}</small>{:else}<small>{tx(t.desc)}</small>{#if last}<small class="last num">{tx("Last:")} {last}</small>{/if}{/if}</span>
</a>
<style>
  .tile { display: grid; align-content: space-between; gap: 18px; padding: 16px; min-height: 148px; background: var(--surface); border-radius: var(--r); box-shadow: var(--sh-1); color: var(--ink);
    transition: transform .2s var(--ease), box-shadow .25s var(--ease); }
  @media (hover: hover) { .tile:hover { box-shadow: var(--sh-2); transform: translateY(-2px); } }
  .tile:active { transform: scale(.97); }
  .ic { width: 52px; height: 52px; display: grid; place-items: center; color: var(--ink); }
  .ic :global(img) { filter: var(--dish-f); }
  b { font: 600 16px/1.25 var(--f-display); letter-spacing: -.005em; display: block; }
  small { display: block; margin-top: 3px; font-size: 12.5px; color: var(--muted); line-height: 1.4; }
  .last { color: var(--accent); font-weight: 600; }
  /* phones: one row per tool, icon at the side, so tiles never stretch to the height of a neighbour */
  @media (max-width: 600px) { .tile:not(.compact) { display: flex; align-items: center; gap: 14px; min-height: 0; padding: 14px 16px; } .tile:not(.compact) .ic { flex: none; width: 48px; height: 48px; } }
  .compact { display: flex; align-items: center; gap: 12px; min-height: 0; padding: 12px; }
  .compact .ic { width: 44px; height: 44px; flex: none; }
  .compact .tx { min-width: 0; }
  .compact b { font-size: 14.5px; }
  .compact small { margin-top: 1px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-size: 12px; }
  /* two in a row on a phone: a cut-off half of a sentence says nothing, the last result does */
  @media (max-width: 480px) { .compact small:not(.got) { display: none; } .compact { min-height: 68px; } }
</style>
