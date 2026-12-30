<script lang="ts">
  import { t as tx } from "../core/i18n.svelte";
  // Which of the cook's own folders hold this recipe: a tick per folder, and a line for a new one. Without a recipe it only makes a folder.
  import Sheet from "./Sheet.svelte";
  import Button from "./Button.svelte";
  import Icon from "./Icon.svelte";
  import { folders, newFolder, putIn } from "../core/folders.svelte";
  let { id = "", name = "", onclose }: { id?: string; name?: string; onclose: () => void } = $props();
  let n = $state("");
  function add(e: SubmitEvent) { e.preventDefault(); if (!n.trim()) return; newFolder(n, id); n = ""; if (!id) onclose(); }
</script>
<Sheet title={tx(id ? "Folders" : "New folder")} note={name} {onclose}>
  {#if id && folders.v.length}<ul>{#each folders.v as f (f.id)}{@const on = f.ids.includes(id)}<li><button aria-pressed={on} onclick={() => putIn(f.id, id)}><span class="bx" class:on>{#if on}<Icon name="check" size={16} />{/if}</span><span class="nm">{f.n}</span><small>{f.ids.length}</small></button></li>{/each}</ul>{/if}
  <form onsubmit={add}><label><span>{tx(id ? "New folder" : "Name")}</span><input bind:value={n} maxlength="40" autocomplete="off" enterkeyhint="done" placeholder={tx("e.g. Christmas menu")} /></label><Button kind={n.trim() ? "pri" : "line"} icon="plus" disabled={!n.trim()}>{tx("Add")}</Button></form>
  {#snippet foot()}{#if id}<Button onclick={onclose}>{tx("Done")}</Button>{/if}{/snippet}
</Sheet>
<style>
  ul { list-style: none; margin: 0 0 14px; padding: 0; } li + li { box-shadow: inset 0 1px 0 var(--hair); }
  li button { display: flex; align-items: center; gap: 14px; width: 100%; min-height: 54px; padding: 8px 0; border: 0; background: none; color: var(--ink); text-align: left; font-size: 16px; }
  .bx { flex: none; width: 26px; height: 26px; border-radius: var(--r-s); display: grid; place-items: center; box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--ink) 45%, transparent); }
  .bx.on { background: var(--accent); color: var(--accent-ink); box-shadow: none; }
  .nm { flex: 1; min-width: 0; font-weight: 600; overflow-wrap: anywhere; } small { color: var(--muted); font-size: 14px; font-variant-numeric: tabular-nums; }
  form { display: flex; align-items: flex-end; gap: 10px; padding-top: 6px; } label { flex: 1; min-width: 0; display: grid; gap: 5px; font-size: 13px; color: var(--muted); }
  input { width: 100%; height: 48px; padding: 0 14px; border: 0; border-radius: var(--r-c); background: var(--sunk); color: var(--ink); font: inherit; font-size: 16px; } input:focus { outline: 2px solid var(--ink); outline-offset: -2px; }
</style>
