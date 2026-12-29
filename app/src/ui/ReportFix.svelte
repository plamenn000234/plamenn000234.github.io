<script lang="ts">
  import { t as tx } from "../core/i18n.svelte";
  // "Report a mistake" under a library recipe: goes straight to the Toquebook team, no account. Email when offline.
  import Button from "./Button.svelte";
  import { sendFix, errText } from "../core/cloud.svelte";
  import { toast } from "../core/ui.svelte";
  let { rid, name, mail }: { rid: string; name: string; mail: string } = $props();
  const KINDS: [string, string][] = [["qty", "Quantity"], ["step", "Method"], ["allergen", "Allergen"], ["name", "Name"], ["other", "Other"]];
  let open = $state(false), kind = $state("qty"), text = $state(""), busy = $state(false), sent = $state(false), offline = $state(false);
  async function send() {
    if (text.trim().length < 3) { toast.show(tx("Say what is wrong")); return; }
    busy = true;
    try { await sendFix({ rid, name, kind, text: text.trim() }); sent = true; open = false; text = ""; toast.show(tx("Thank you. We will check it")); }
    catch (e: any) { if (e?.code === "offline") offline = true; toast.show(errText(e)); }
    busy = false;
  }
</script>
{#if sent}<span class="ok">{tx("Thank you, your report was sent.")}</span>
{:else if !open}<button class="lnk" onclick={() => (open = true)}>{tx("Report a mistake in this recipe")}</button>
{:else}
  <div class="rfx card">
    <b>{tx("What is wrong?")}</b>
    <div class="ch">{#each KINDS as [k, l]}<button aria-pressed={kind === k} onclick={() => (kind = k)}>{l}</button>{/each}</div>
    <textarea bind:value={text} rows="3" maxlength="500" placeholder={tx("e.g. 10 kg of salt for 10 portions, should be 100 g")}></textarea>
    <div class="ac"><Button kind="pri" disabled={busy} onclick={send}>{tx("Send")}</Button><Button onclick={() => (open = false)}>{tx("Cancel")}</Button></div>
    {#if offline}<a class="lnk" href={mail + encodeURIComponent(text)}>{tx("No connection: send by email instead")}</a>{/if}
  </div>
{/if}
<style>
  .lnk { background: none; border: 0; padding: 12px 0; min-height: 44px; font: inherit; color: inherit; text-decoration: underline; cursor: pointer; }
  .ok { color: var(--ok); font-weight: 600; }
  .rfx { display: grid; gap: 10px; padding: 14px; margin-top: 10px; color: var(--ink); font-size: 14px; max-width: 560px; }
  .ch { display: flex; flex-wrap: wrap; gap: 6px; }
  .ch button { border: 0; padding: 7px 12px; border-radius: var(--r-c); background: var(--sunk); color: var(--ink-2); font-size: 13px; font-weight: 600; }
  .ch button[aria-pressed="true"] { background: var(--ink); color: var(--bg); }
  textarea { width: 100%; padding: 10px 12px; border-radius: var(--r-s); border: 1px solid var(--line); background: var(--surface); font: inherit; font-size: 15px; resize: vertical; box-sizing: border-box; }
  .ac { display: flex; gap: 8px; }
</style>
