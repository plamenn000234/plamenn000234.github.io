<script lang="ts">
  import { t as tx } from "../core/i18n.svelte";
  // Loads learn.json once (and, for a lesson screen, that lesson's text), then shows the screen.
  import { untrack, type Snippet } from "svelte";
  import { LD, loadLearn, loadLesson, bodyIn } from "../core/learn";
  import LoadBar from "./LoadBar.svelte";
  let { children, lesson = "" }: { children: Snippet; lesson?: string } = $props();
  // shown at once when everything is already in (the effect below checks again when the lesson changes)
  let ready = $state(untrack(() => LD.ready && (!lesson || bodyIn.has(LD.byL.get(lesson)?.m.id || "")))), err = $state(false);
  $effect(() => {
    const lid = lesson; err = false;
    if (!lid) { if (!LD.ready) loadLearn().then(() => (ready = true)).catch(() => (err = true)); return; }
    // the lesson text is set on the lesson object before the screen shows (the objects are not reactive)
    const e = LD.byL.get(lid); if (e && bodyIn.has(e.m.id)) { ready = true; return; }
    ready = false;
    loadLesson(lid).then(() => { if (lid === lesson) ready = true; }).catch(() => (err = true));
  });
</script>
{#if err}<div class="empty"><b>{tx("Lessons did not load")}</b><p class="note">{tx("Check your connection and open Learn again.")}</p></div>
{:else if !ready}<div style="margin-top:24px;display:grid;justify-items:center;gap:4px"><LoadBar /><p class="note">{tx("Loading lessons…")}</p></div>
{:else}{@render children()}{/if}
