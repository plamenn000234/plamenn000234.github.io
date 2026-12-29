<script lang="ts">
  import { t as tx } from "../core/i18n.svelte";
  // Settings → Help → "Report a problem": goes straight to the Toquebook team (Sentry user feedback), no account.
  // The email is optional and only there so the chef can answer. Email app when offline.
  // card: the "Write to the chef" card at the foot of Today (PR plan item 21), the same form one tap from the first screen.
  import Button from "./Button.svelte";
  import Icon from "./Icon.svelte";
  import { sendProblem } from "../core/observe";
  import { toast } from "../core/ui.svelte";
  import { REPORT_TO } from "../core/constants";
  let { mail = "mailto:" + REPORT_TO + "?subject=" + encodeURIComponent("Toquebook: message to the chef") + "&body=", from = "settings", card = false }: { mail?: string; from?: string; card?: boolean } = $props();
  const KINDS: [string, string][] = [["bug", "Something broke"], ["idea", "Idea"], ["recipe", "Missing dish"], ["other", "Other"]];
  let open = $state(false), kind = $state("bug"), text = $state(""), email = $state(""), busy = $state(false), sent = $state(false), offline = $state(false);
  async function send() {
    if (text.trim().length < 5) { toast.show(tx("Say what happened")); return; }
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { toast.show(tx("Check the email address")); return; }
    busy = true;
    try { await sendProblem({ text: text.trim(), email, kind, screen: from }); sent = true; open = false; text = ""; toast.show(tx("Thank you. The chef reads every message")); }
    catch (e: any) { offline = true; toast.show(e?.code === "offline" ? tx("No connection") : tx("Could not send")); }
    busy = false;
  }
</script>
{#if sent}<p class="ok" role="status">{tx("Thank you, your message was sent.")}</p>
{:else if !open && card}<button class="wc card press" onclick={() => { kind = "idea"; open = true; }}>
    <span class="wi"><Icon name="edit" size={20} /></span>
    <span class="wt"><b>{tx("Write to the chef")}</b><small>{tx("Missing a dish or a tool, or found a mistake? The chef who made Toquebook reads every message.")}</small></span>
    <Icon name="fwd" size={16} /></button>
{:else if !open}<button class="row" onclick={() => (open = true)}><Icon name="edit" size={18} /><span>{tx("Report a problem or send an idea")}</span><Icon name="fwd" size={16} /></button>
{:else}
  <div class="rp card" role="group" aria-label={tx("Report a problem")}>
    <b>{tx("What do you want to tell us?")}</b>
    <div class="ch">{#each KINDS as [k, l]}<button aria-pressed={kind === k} onclick={() => (kind = k)}>{tx(l)}</button>{/each}</div>
    <label class="f"><span class="sr">{tx("Message")}</span>
      <textarea bind:value={text} rows="4" maxlength="2000" placeholder={tx("What happened, on which screen, what you expected")}></textarea></label>
    <label class="f"><span>{tx("Your email, if you want an answer (optional)")}</span>
      <input type="email" bind:value={email} autocomplete="email" inputmode="email" maxlength="120" /></label>
    <small class="nt">{tx("Sent with the app version and screen. No account or device id.")}</small>
    <div class="ac"><Button kind="pri" disabled={busy} onclick={send}>{busy ? tx("Sending…") : tx("Send")}</Button><Button onclick={() => (open = false)}>{tx("Cancel")}</Button></div>
    {#if offline}<a class="lnk" href={mail + encodeURIComponent(text)}>{tx("No connection: send by email instead")}</a>{/if}
  </div>
{/if}
<style>
  .row { display: flex; align-items: center; gap: 12px; width: 100%; padding: 13px 2px; border: 0; background: none; color: var(--ink); font: inherit; font-size: 15px; text-align: left; cursor: pointer; box-shadow: inset 0 -1px 0 var(--hair); }
  .row span { flex: 1; } .row :global(svg) { color: var(--muted); flex: none; }
  .wc { display: flex; align-items: center; gap: 12px; width: 100%; padding: 14px 16px; border: 0; text-align: left; font: inherit; color: var(--ink); cursor: pointer; }
  .wt { flex: 1; display: grid; gap: 2px; min-width: 0; }
  .wt small { color: var(--ink-2); font-size: 13px; line-height: 1.35; }
  .wi { display: grid; place-items: center; width: 40px; height: 40px; border-radius: var(--r); background: var(--sunk); flex: none; }
  .wc > :global(svg) { color: var(--muted); flex: none; }
  .ok { color: var(--ok); font-weight: 600; margin: 12px 0; }
  .rp { display: grid; gap: 10px; padding: 14px; margin: 8px 0; color: var(--ink); font-size: 14px; }
  .ch { display: flex; flex-wrap: wrap; gap: 6px; }
  .ch button { border: 0; padding: 0 14px; min-height: 36px; border-radius: var(--r-c); background: var(--sunk); color: var(--ink-2); font: inherit; font-size: 13px; font-weight: 600; cursor: pointer; }
  .ch button[aria-pressed="true"] { background: var(--ink); color: var(--bg); }
  .f { display: grid; gap: 4px; font-size: 13px; color: var(--ink-2); }
  textarea, input { width: 100%; padding: 10px 12px; min-height: 44px; border-radius: var(--r-s); border: 1px solid var(--line); background: var(--surface); color: var(--ink); font: inherit; font-size: 15px; box-sizing: border-box; }
  textarea { resize: vertical; }
  .nt { color: var(--muted); font-size: 12px; }
  .ac { display: flex; gap: 8px; }
  .lnk { color: inherit; text-decoration: underline; min-height: 44px; display: inline-flex; align-items: center; }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
</style>
