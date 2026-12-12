<script lang="ts">
  import { t as tx } from "../core/i18n.svelte";
  // Classes block in Learn (teacher mode): my classes, join with a code, start a class. Folded when there are none.
  import Icon from "./Icon.svelte";
  import Button from "./Button.svelte";
  import { cloud, api, tryApi } from "../core/cloud.svelte";
  import { cachedClasses, loadClasses, pushProgress, joinAsGuest, type ClassRef } from "../core/classes";
  import { errText } from "../core/cloud.svelte";
  import { toast } from "../core/ui.svelte";
  import { router } from "../core/router.svelte";
  let list = $state<ClassRef[]>(cloud.signed ? cachedClasses() : []), open = $state(false), code = $state(""), name = $state(""), me = $state("");
  $effect(() => { if (cloud.signed) loadClasses().then((l) => { list = l; pushProgress(l); }).catch(() => {}); });
  async function join() {
    const c = code.trim(); if (!c) { toast.show(tx("Type the code from your teacher")); return; }
    let j: any; try { j = await api("POST", "/classes/join", { code: c }); } catch (e: any) { toast.show(e?.code === "bad_code" ? tx("No class with this code") : errText(e)); return; }
    code = ""; list = await loadClasses(); pushProgress(list); toast.show(tx("You joined") + " " + j.class.name); router.go("#class-" + j.class.id);
  }
  // no account yet: join with the code and a name only (no Google)
  async function joinGuest() {
    const c = code.trim(), n = me.trim(); if (!c) { toast.show(tx("Type the code from your teacher")); return; } if (!n) { toast.show(tx("Type your name")); return; }
    try { const k = await joinAsGuest(c, n); code = ""; list = await loadClasses(); pushProgress(list); toast.show(tx("You joined") + " " + k.name); router.go("#class-" + k.id); }
    catch (e: any) { toast.show(e?.code === "bad_code" ? tx("No class with this code") : errText(e)); }
  }
  async function create() {
    const n = name.trim(); if (!n) { toast.show(tx("Type the class name")); return; }
    const j = await tryApi(() => api("POST", "/classes", { name: n })); if (!j) return;
    name = ""; list = await loadClasses(); router.go("#class-" + j.class.id);
  }
</script>
<section class="sec cls">
  {#if list.length}<div class="sec-h"><h2>{tx("Classes")}</h2></div>
    <div class="group">{#each list as c (c.id)}<a class="row press" href="#class-{c.id}"><Icon name="cap" size={20} /><span><b>{c.name}</b><small>{c.role === "teacher" ? tx("You teach") : c.assign.length + " " + tx("modules to do")}</small></span><Icon name="fwd" size={16} /></a>{/each}</div>{/if}
  {#if !open}<button class="more" onclick={() => (open = true)}><Icon name="plus" size={16} />{list.length ? tx("Join or start another class") : tx("Classes: join with a code from your teacher, or start one")}</button>
  {:else if !cloud.signed}<div class="card pad f">
    <b>{tx("Join a class")}</b>
    <div class="g2"><label class="tf"><span>{tx("Code from your teacher")}</span><input bind:value={code} placeholder={tx("6 letters")} maxlength="12" autocapitalize="characters" /></label>
      <label class="tf"><span>{tx("Your name")}</span><input bind:value={me} placeholder={tx("First and last name")} maxlength="60" autocomplete="name" onkeydown={(e) => e.key === "Enter" && joinGuest()} /></label></div>
    <div><Button kind="pri" onclick={joinGuest}>{tx("Join")}</Button></div>
    <p class="note">{tx("No Google account needed. Your teacher sees your name, lessons, test and exam scores, nothing else from your app.")}</p>
    <p class="note">{tx("Teacher? Sign in to start a class.")} <a href="#account">{tx("Sign in")}</a></p>
  </div>
  {:else}<div class="card pad f">
    <div class="add"><label class="tf"><span>{tx("Join a class")}</span><input bind:value={code} placeholder={tx("6 letters")} maxlength="12" onkeydown={(e) => e.key === "Enter" && join()} /></label><Button kind="pri" onclick={join}>{tx("Join")}</Button></div>
    <div class="add"><label class="tf"><span>{tx("Teacher? Start a class")}</span><input bind:value={name} placeholder={tx("e.g. Culinary school · group 2B")} maxlength="60" onkeydown={(e) => e.key === "Enter" && create()} /></label><Button onclick={create}>{tx("Create")}</Button></div>
  </div>{/if}
</section>
<style>
  .group { display: grid; gap: 8px; }
  .row { display: flex; align-items: center; gap: 12px; padding: 14px 16px; border-radius: var(--r-m); background: var(--surface); box-shadow: var(--sh-1); color: var(--ink); }
  .row span { flex: 1; display: grid; min-width: 0; } .row b { font-weight: 600; font-size: 15px; } .row small { font-size: 12.5px; color: var(--muted); }
  .more { width: 100%; display: flex; align-items: center; gap: 10px; border: 0; border-radius: var(--r-m); background: var(--surface); box-shadow: var(--sh-1); color: var(--ink); font: inherit; font-size: 14.5px; font-weight: 500; text-align: left; min-height: 52px; padding: 10px 16px; }
  .more :global(svg) { flex: none; color: var(--accent); }
  .f { display: grid; gap: 12px; }
  .add { display: flex; gap: 8px; align-items: end; } .add .tf { flex: 1; }
  .g2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 10px; }
</style>
