<script lang="ts">
  import { t as tx, tf } from "../core/i18n.svelte";
  // The optional account: sign in with Google (and Apple on iPhone), cloud copy, kitchens, sign out, delete.
  import Icon from "../ui/Icon.svelte";
  import Button from "../ui/Button.svelte";
  import { cloud, teamOn, signInButtons, signOut, deleteAccount, refresh, pushCopy, pullCopy, tryApi, api, errText, syncNow } from "../core/cloud.svelte";
  import { toast } from "../core/ui.svelte";
  import { fmtD } from "../core/files";
  import { router } from "../core/router.svelte";
  let gEl = $state<HTMLElement>(), gState = $state<"wait" | "ok" | "no">("wait");
  $effect(() => { if (!cloud.signed && gEl) signInButtons(gEl, (u) => toast.show(tx("Signed in as") + " " + u.name)).then((ok) => (gState = ok ? "ok" : "no")); });
  $effect(() => { if (cloud.signed) refresh().catch(() => {}); });
  let kName = $state(""), kCode = $state(""), arm = $state("");
  const isNative = document.documentElement.classList.contains("native");
  const isIOSApp = document.documentElement.classList.contains("ios-app");
  function confirm(k: string, f: () => void) { if (arm !== k) { arm = k; setTimeout(() => { if (arm === k) arm = ""; }, 3500); return; } arm = ""; f(); }
  async function create() {
    const n = kName.trim(); if (!n) { toast.show(tx("Type the kitchen name")); return; }
    const j = await tryApi(() => api("POST", "/kitchens", { name: n })); if (!j) return;
    kName = ""; await refresh(); router.go("#team-" + j.kitchen.id);
  }
  async function join() {
    const c = kCode.trim(); if (!c) { toast.show(tx("Type the code from your chef")); return; }
    const j = await tryApi(() => api("POST", "/kitchens/join", { code: c })); if (!j) return;
    kCode = ""; await refresh(); toast.show(tf("You joined {0}", j.kitchen.name)); router.go("#team-" + j.kitchen.id);
  }
  async function save() { cloud.busy = true; const at = await tryApi(pushCopy); cloud.busy = false; if (at) toast.show(tx("Saved to the cloud")); }
  function restoreCloud() {
    confirm("pull", async () => {
      cloud.busy = true; const n = await tryApi(pullCopy); cloud.busy = false;
      if (n == null) return; if (n < 0) { toast.show(tx("No cloud copy yet. Save one first")); return; }
      toast.show(n + " " + tx("parts restored. Reloading…")); setTimeout(() => location.reload(), 900);
    });
  }
  const ROLE: Record<string, string> = { owner: "Head chef", chef: "Chef", cook: "Line cook" };
</script>
<div class="page">
  <a class="back" href="#settings"><Icon name="back" size={16} />{tx("Settings")}</a>
  <div class="head"><h1>{tx("Account")}</h1></div>
  {#if !cloud.signed}
    <section class="card pad st">
      <h2>{tx("Sign in to keep your kitchen in the cloud")}</h2>
      <ul class="ben">
        <li><Icon name="check" size={16} /><span><b>{tx("Cloud copy")}</b> {tx("of everything you saved: open it on a new phone or tablet.")}</span></li>
        {#if teamOn()}<li><Icon name="kitchen" size={16} /><span><b>{tx("Shared kitchen")}</b>{tx(": invite your team with a code, give roles, share recipes.")}</span></li>
        <li><Icon name="tool-prep" size={16} /><span><b>{tx("Live prep board")}</b>{tx(": tasks for the shift, cooks tick them off, everyone sees it at once.")}</span></li>{/if}
        <li><Icon name="learn-cert" size={16} /><span><b>{tx("Certificates with a QR")}</b> {tx("that an employer can check.")}</span></li>
      </ul>
      <div class="g" bind:this={gEl}></div>
      {#if gState === "no"}<p class="note">{tx(isNative && !isIOSApp ? "Sign-in in the Android app comes with the next app update. For now, sign in on app.toquebook.app in a browser." : cloud.online ? "Sign-in is being set up. Try again later." : "No connection. Sign in when you are online.")}</p>{/if}
      <p class="note">{tx(isIOSApp ? "Without an account everything works as now and stays on this device. We only keep your name and email from Apple or Google." : "Without an account everything works as now and stays on this device. We only keep your name and email from Google.")} <a href="../privacy.html">{tx("Privacy policy")}</a></p>
    </section>
  {:else}
    {@const u = cloud.a.user!}
    <section class="card pad st who"><span class="av">{u.name.slice(0, 1).toUpperCase()}</span><span><b>{u.name}</b><small>{u.email || tx("Student account: joined a class with a code")}</small></span></section>
    <section class="card pad st">
      <h2>{tx("Cloud copy")}</h2>
      <p class="note">{cloud.a.syncAt ? tx("Last synced") + " " + fmtD(cloud.a.syncAt, true) : tx("Not saved yet.")} {tx("The cloud copy holds the same as “Back up everything”.")}</p>
      {#if cloud.tooBig}<p class="note big" role="status">{tx("Your data is larger than the cloud copy may be (2 MB), so new changes stay on this device. Save a backup file in Settings → Your data, and delete old orders, logs or recipes you no longer need.")}</p>{/if}
      <label class="sw"><input type="checkbox" bind:checked={cloud.a.auto} onchange={() => { cloud.save(); if (cloud.a.auto) syncNow(); }} /><span><b>{tx("Sync between my devices")}</b><small>{tx("Sign in on your phone and tablet: favourites, own recipes, orders, notes and Learn progress follow you. The newest change wins.")}</small></span></label>
      <div class="acts"><Button kind="pri" icon="share" disabled={cloud.busy} onclick={save}>{tx("Save now")}</Button><Button icon="back" disabled={cloud.busy} onclick={restoreCloud}>{tx(arm === "pull" ? "Tap again: replace this device" : "Restore from the cloud")}</Button></div>
    </section>
    <a class="card pad row" href="#chefpage"><Icon name="share" size={18} /><span><b>{tx("Your chef page")}</b><small>{tx("A public link with your tech cards and certificates, for a CV or Instagram")}</small></span><Icon name="fwd" size={16} /></a>
    {#if cloud.a.admin}<a class="card pad row adm" href="#admin"><Icon name="check" size={18} /><span><b>{tx("Admin")}</b><small>{tx("Recipe reports, app errors, usage")}</small></span><Icon name="fwd" size={16} /></a>{/if}
    {#if !teamOn()}<a class="card pad row" href="#settings-sections"><Icon name="kitchen" size={18} /><span><b>{tx("Shared kitchen for your team")}</b><small>{tx("Turn on in Settings → Extra sections → Shared kitchen")}</small></span><Icon name="fwd" size={16} /></a>
    {:else}<section class="card pad st">
      <h2>{tx("Kitchens")}</h2>
      {#if cloud.a.kitchens.length}<div class="ks">{#each cloud.a.kitchens as k (k.id)}<a class="row" href="#team-{k.id}"><Icon name="kitchen" size={18} /><span><b>{k.name}</b><small>{ROLE[k.role]}</small></span><Icon name="fwd" size={16} /></a>{/each}</div>
      {:else}<p class="note">{tx("Make a kitchen for your team, or join one with the code from your chef.")}</p>{/if}
      <div class="two">
        <div class="add"><label class="tf"><span>{tx("New kitchen")}</span><input bind:value={kName} placeholder={tx("e.g. Hotel main kitchen")} maxlength="60" onkeydown={(e) => e.key === "Enter" && create()} /></label><Button icon="plus" onclick={create}>{tx("Create")}</Button></div>
        <div class="add"><label class="tf"><span>{tx("Join with a code")}</span><input bind:value={kCode} placeholder={tx("6 letters")} maxlength="12" autocapitalize="characters" onkeydown={(e) => e.key === "Enter" && join()} /></label><Button onclick={join}>{tx("Join")}</Button></div>
      </div>
    </section>{/if}
    <section class="card pad st">
      <div class="acts"><Button icon="back" onclick={() => signOut().then(() => toast.show("Signed out. Your data stays on this device"))}>{tx("Sign out")}</Button>
        <Button icon="trash" onclick={() => confirm("del", () => deleteAccount().then(() => toast.show("Account and cloud data deleted")).catch((e) => toast.show(errText(e))))}>{tx(arm === "del" ? "Tap again: delete forever" : "Delete account")}</Button></div>
      <p class="note">{tx("Deleting removes your account, the cloud copy, kitchens you made, your certificates and shared recipes from the server. What is on this device stays.")}</p>
    </section>
  {/if}
</div>
<style>
  .head { margin: 14px 0 14px; display: grid; gap: 6px; }
  .big { color: var(--warn); }
  .st { display: grid; gap: 14px; margin-top: 14px; max-width: 760px; } .st h2 { font-size: 19px; }
  .ben { list-style: none; margin: 0; padding: 0; display: grid; gap: 10px; font-size: 14.5px; color: var(--ink-2); }
  .ben li { display: flex; gap: 10px; align-items: flex-start; } .ben :global(svg) { color: var(--accent); flex: none; margin-top: 3px; } .ben b { color: var(--ink); }
  .g { min-height: 44px; display: flex; flex-wrap: wrap; gap: 10px; } .g :global(.gbtn) { display: inline-flex; align-items: center; justify-content: center; gap: 8px; height: 44px; padding: 0 20px; border-radius: var(--r-c); border: 1px solid var(--line); background: var(--surface); color: var(--ink); font-size: 15px; font-weight: 600; }
  :global(.ios-app) .g :global(.gbtn) { width: 100%; max-width: 340px; } .g :global(.gbtn.apple) { background: #000; color: #fff; border-color: #000; } .g :global(.gbtn:disabled) { opacity: .6; }
  :global([data-theme="dark"]) .g :global(.gbtn.apple), :global([data-theme="night"]) .g :global(.gbtn.apple) { background: #fff; color: #000; border-color: #fff; }
  @media (prefers-color-scheme: dark) { :global(:root:not([data-theme="light"])) .g :global(.gbtn.apple) { background: #fff; color: #000; border-color: #fff; } }
  .who { display: flex; align-items: center; gap: 14px; } .who span:last-child { display: grid; } .who b { font: 600 17px var(--f-display); } .who small { color: var(--muted); font-size: 13px; }
  .av { width: 46px; height: 46px; border-radius: 50%; display: grid; place-items: center; background: var(--accent); color: #fff; font: 700 20px var(--f-display); flex: none; }
  .acts { display: flex; flex-wrap: wrap; gap: 8px; }
  .sw { display: flex; gap: 12px; align-items: flex-start; } .sw input { width: 22px; height: 22px; margin-top: 2px; accent-color: var(--accent); flex: none; }
  .sw span { display: grid; gap: 2px; } .sw b { font-weight: 600; font-size: 15px; } .sw small { font-size: 13px; color: var(--muted); }
  .adm { margin-top: 18px; padding: 14px 16px; max-width: 760px; box-shadow: var(--sh-1); }
  .ks { display: grid; } .row { display: flex; align-items: center; gap: 12px; padding: 12px 2px; color: var(--ink); box-shadow: inset 0 -1px 0 var(--hair); }
  .row span { flex: 1; display: grid; } .row b { font-weight: 600; } .row small { font-size: 12.5px; color: var(--muted); } .row :global(svg) { color: var(--muted); flex: none; }
  .two { display: grid; gap: 14px; } @media (min-width: 700px) { .two { grid-template-columns: 1fr 1fr; } }
  .add { display: flex; gap: 8px; align-items: end; } .add .tf { flex: 1; }
</style>
