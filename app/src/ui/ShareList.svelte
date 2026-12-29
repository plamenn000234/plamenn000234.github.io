<script lang="ts">
  import { t as tx } from "../core/i18n.svelte";
  // "Shop together": a link to the week's shopping list for a second phone.
  import Sheet from "./Sheet.svelte";
  import Button from "./Button.svelte";
  import { copyText, shareText, toast } from "../core/ui.svelte";
  import { errText } from "../core/cloud.svelte";
  import { wk } from "../core/weekState.svelte";
  import { listUrl, shareWeek, stopShare } from "../core/slist.svelte";
  let { onclose }: { onclose: () => void } = $props();
  let busy = $state(false), arm = $state(false);
  const url = $derived(wk.v.sh ? listUrl(wk.v.sh.id) : "");
  const send = (u: string) => shareText(tx("Shopping list"), tx("Our shopping list. Tick what you put in the basket:") + "\n" + u);
  async function make() { busy = true; try { const u = await shareWeek(); if (u) send(u); else toast.show(tx("The recipes are still loading. Try again in a moment.")); } catch (e) { toast.show(tx(errText(e))); } busy = false; }
  async function stop() { if (!arm) { arm = true; setTimeout(() => (arm = false), 3000); return; } busy = true; const ok = await stopShare(); busy = false; if (ok) { toast.show(tx("The link no longer works. The list stays on this phone.")); onclose(); } else toast.show(tx("No connection. Try again when you are online")); }
</script>
<Sheet title={tx("Shop together")} {onclose}>
  <ul><li>{tx("The other person opens the link in any browser. They need no account and no app.")}</li><li>{tx("Both of you can tick products and add your own lines.")}</li><li>{tx("Anyone with the link sees the products and amounts, not your dishes or your name.")}</li><li>{tx("The link stays the same next week. It is deleted after 60 days without a change.")}</li></ul>
  {#if url}<p class="u"><span>{url.replace(/^https?:\/\//, "")}</span></p><div class="ac"><Button kind="pri" icon="share" onclick={() => send(url)}>{tx("Send the link")}</Button><Button icon="copy" onclick={() => copyText(url)}>{tx("Copy")}</Button><Button kind="ghost" disabled={busy} onclick={stop}>{tx(arm ? "Tap again to stop" : "Stop sharing")}</Button></div>
  {:else}<div class="ac"><Button kind="pri" icon="share" disabled={busy} onclick={make}>{tx("Create the link")}</Button></div>{/if}
</Sheet>
<style>
  ul { margin: 12px 0 0; padding: 0 0 0 20px; display: grid; gap: 8px; font-size: 16px; line-height: 1.45; } .u { margin: 18px 0 0; padding: 12px 14px; border-radius: var(--r-s); background: var(--sunk); font-size: 14.5px; overflow-wrap: anywhere; user-select: all; } .ac { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 18px; }
</style>
