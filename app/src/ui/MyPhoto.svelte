<script lang="ts">
  import { t as tx } from "../core/i18n.svelte";
  // One photo of the plate, made by the person who cooked it. It stays on this device: too big for the backup and the cloud copy.
  import type { Snippet } from "svelte";
  import Icon from "./Icon.svelte";
  import { photoDel, photoGet, photoPut, shrink } from "../core/photos";
  import { toast } from "../core/ui.svelte";
  let { id, name, photo = $bindable(), children }: { id: string; name: string; photo?: string; children?: Snippet } = $props();
  $effect(() => { const k = id; photo = undefined; if (k) photoGet("dish:" + k).then((u) => { if (k === id) photo = u; }); });
  async function pick(e: Event) {
    const el = e.target as HTMLInputElement, f = el.files?.[0]; if (!f) return;
    const u = await shrink(f, 1100).catch(() => ""); el.value = "";
    if (!u) { toast.show(tx("This file is not an image")); return; }
    try { await photoPut("dish:" + id, u); photo = u; } catch { toast.show(tx("No room for the photo on this device")); }
  }
  async function drop() { await photoDel("dish:" + id).catch(() => {}); photo = undefined; }
</script>
{#if photo}<figure><img src={photo} alt="{tx('Your photo')}: {name}" /></figure>{/if}
<div class="two">{@render children?.()}
  <label class="up"><input type="file" accept="image/*" onchange={pick} /><Icon name="camera" size={16} />{tx(photo ? "Change the photo" : "Add your photo")}</label>
  {#if photo}<button onclick={drop}>{tx("Remove the photo")}</button>{/if}</div>
{#if photo}<p class="note">{tx("The photo stays on this device.")}</p>{/if}
<style>
  .two { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; } figure { margin: 0; } img { display: block; width: 100%; max-height: 420px; object-fit: cover; border-radius: var(--r); }
  button { border: 0; background: none; min-height: 44px; padding: 0 8px; color: var(--ink-2); font-size: 14px; font-weight: 600; text-decoration: underline; text-underline-offset: 3px; }
  .up { position: relative; display: inline-flex; align-items: center; gap: 8px; min-height: 44px; padding: 0 14px; border-radius: var(--r-c); box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--ink) 38%, transparent); font-size: 14px; font-weight: 500; cursor: pointer; } .up input { position: absolute; inset: 0; opacity: 0; width: 100%; cursor: pointer; } .up:focus-within { outline: 2px solid var(--accent); outline-offset: 2px; }
</style>
