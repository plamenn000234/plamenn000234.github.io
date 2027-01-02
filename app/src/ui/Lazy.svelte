<script lang="ts" module>
  import type { Component } from "svelte";
  type Loader = () => Promise<{ default: Component<any> }>;
  const done = new Map<Loader, Component<any>>();
  /** The next moment when the phone has nothing to do. */
  export const rest = () => new Promise<void>((ok) => ("requestIdleCallback" in window ? requestIdleCallback(() => ok(), { timeout: 4000 }) : setTimeout(ok, 400)));
  /** Reads the code of the next likely screens one by one while the phone is idle, so the first tap on a tab opens the screen at once. */
  export async function warm(list: Loader[]) {
    for (const l of list) {
      await rest();
      if (!done.has(l)) await l().then((m) => done.set(l, m.default)).catch(() => {});
    }
  }
</script>
<script lang="ts">
  import { t as tx } from "../core/i18n.svelte";
  // A screen that loads its code the first time it opens, so the app starts faster.
  let { load, ...rest }: { load: Loader; [k: string]: any } = $props();
  // svelte-ignore state_referenced_locally
  let C = $state<Component<any> | null>(done.get(load) || null), failed = $state(false);
  $effect(() => { const l = load; if (done.has(l)) { C = done.get(l)!; return; } l().then((m) => { done.set(l, m.default); C = m.default; }).catch(() => {
    // a file from an older version (the app updated in the background): reload once into the new one
    try { if (navigator.onLine && !sessionStorage.getItem("bb-lazy-reload")) { sessionStorage.setItem("bb-lazy-reload", "1"); location.reload(); return; } } catch {}
    failed = true;
  }); });
</script>
{#if C}<C {...rest} />{:else if failed}<div class="page"><p class="note" style="margin-top:40px">{tx("Could not open this screen. Check your connection and try again.")}</p></div>{/if}
