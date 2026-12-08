<script lang="ts">
  import { t as tx } from "../core/i18n.svelte";
  // Loads learn.json once, then shows the screen.
  import type { Snippet } from "svelte";
  import { LD, loadLearn } from "../core/learn";
  import LoadBar from "./LoadBar.svelte";
  let { children }: { children: Snippet } = $props();
  let ready = $state(LD.ready), err = $state(false);
  $effect(() => { if (!LD.ready) loadLearn().then(() => (ready = true)).catch(() => (err = true)); });
</script>
{#if err}<div class="empty"><b>{tx("Lessons did not load")}</b><p class="note">{tx("Check your connection and open Learn again.")}</p></div>
{:else if !ready}<div style="margin-top:24px;display:grid;justify-items:center;gap:4px"><LoadBar /><p class="note">{tx("Loading lessons…")}</p></div>
{:else}{@render children()}{/if}
